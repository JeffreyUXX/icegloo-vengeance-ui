-- Tablero de tareas
CREATE TABLE public.team_tasks (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    title text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
    assignee uuid REFERENCES public.mcp_clients (id) ON DELETE SET NULL,
    status text NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'en_proceso', 'terminada')),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX team_tasks_user ON public.team_tasks (user_id, id);
CREATE INDEX team_tasks_assignee ON public.team_tasks (assignee);
ALTER TABLE public.team_tasks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.team_tasks FROM anon, authenticated;
GRANT SELECT, DELETE ON public.team_tasks TO authenticated;
GRANT INSERT (title, assignee, status) ON public.team_tasks TO authenticated;
GRANT UPDATE (title, assignee, status, updated_at) ON public.team_tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_tasks TO service_role;
CREATE POLICY team_tasks_own ON public.team_tasks TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- IA por API. La clave se guarda cifrada y el navegador no puede leerla.
CREATE TABLE public.team_agents (
    client_id uuid PRIMARY KEY REFERENCES public.mcp_clients (id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    provider text NOT NULL,
    model text NOT NULL CHECK (length(model) BETWEEN 1 AND 120),
    key_cipher text NOT NULL,
    can_write boolean NOT NULL DEFAULT false,
    last_seen bigint NOT NULL DEFAULT 0,
    busy_until timestamptz,
    turns_day date,
    turns integer NOT NULL DEFAULT 0,
    last_error text
);
CREATE INDEX team_agents_user ON public.team_agents (user_id);
ALTER TABLE public.team_agents ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.team_agents FROM anon, authenticated;
GRANT SELECT (client_id, user_id, provider, model, can_write, last_error) ON public.team_agents TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_agents TO service_role;
CREATE POLICY team_agents_read ON public.team_agents FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- Historial: se guarda cómo estaba cada archivo antes de cambiarlo o borrarlo.
CREATE TABLE public.ice_file_versions (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    project_id uuid NOT NULL REFERENCES public.ice_code_projects (id) ON DELETE CASCADE,
    path text NOT NULL,
    content text NOT NULL,
    saved_by uuid,
    by_ai boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ice_file_versions_path ON public.ice_file_versions (project_id, path, id DESC);
ALTER TABLE public.ice_file_versions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ice_file_versions FROM anon, authenticated;
GRANT SELECT ON public.ice_file_versions TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.ice_file_versions TO service_role;
CREATE POLICY ice_file_versions_read ON public.ice_file_versions FOR SELECT TO authenticated
    USING (private.owns_project(project_id) OR private.in_team(project_id));

CREATE FUNCTION private.keep_file_versions() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    item record;
    latest record;
    ai boolean := coalesce(auth.role(), '') = 'service_role';
    forced boolean := coalesce(current_setting('ice.keep_version', true), '') = '1';
BEGIN
    FOR item IN SELECT key, value FROM jsonb_each_text(OLD.files) LOOP
        CONTINUE WHEN (NEW.files ->> item.key) IS NOT DISTINCT FROM item.value;
        SELECT saved_by, by_ai, created_at INTO latest FROM public.ice_file_versions
            WHERE project_id = OLD.id AND path = item.key ORDER BY id DESC LIMIT 1;
        -- El autoguardado escribe cada segundo: una sola copia cada 5 minutos por persona.
        CONTINUE WHEN NOT ai AND NOT forced AND (NEW.files ? item.key) AND latest.by_ai IS FALSE
            AND latest.saved_by IS NOT DISTINCT FROM auth.uid() AND latest.created_at > now() - interval '5 minutes';
        INSERT INTO public.ice_file_versions (project_id, path, content, saved_by, by_ai)
            VALUES (OLD.id, item.key, item.value, auth.uid(), ai);
        DELETE FROM public.ice_file_versions WHERE project_id = OLD.id AND path = item.key AND id NOT IN (
            SELECT id FROM public.ice_file_versions WHERE project_id = OLD.id AND path = item.key ORDER BY id DESC LIMIT 20);
    END LOOP;
    RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION private.keep_file_versions() FROM public;
CREATE TRIGGER keep_file_versions BEFORE UPDATE OF files ON public.ice_code_projects
    FOR EACH ROW EXECUTE FUNCTION private.keep_file_versions();

CREATE FUNCTION public.restore_file_version(p_id bigint) RETURNS SETOF public.ice_code_projects
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v public.ice_file_versions;
BEGIN
    SELECT * INTO v FROM public.ice_file_versions WHERE id = p_id;
    IF NOT FOUND THEN RETURN; END IF;
    PERFORM set_config('ice.keep_version', '1', true);
    RETURN QUERY UPDATE public.ice_code_projects SET files = files || jsonb_build_object(v.path, v.content), updated_at = now()
        WHERE id = v.project_id RETURNING *;
    PERFORM set_config('ice.keep_version', '', true);
END $$;
REVOKE EXECUTE ON FUNCTION public.restore_file_version(bigint) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.restore_file_version(bigint) TO authenticated;

-- Tiempo real para el chat (respeta las políticas RLS).
ALTER PUBLICATION supabase_realtime ADD TABLE public.team_messages, public.team_tasks, public.team_memory, public.team_members;
