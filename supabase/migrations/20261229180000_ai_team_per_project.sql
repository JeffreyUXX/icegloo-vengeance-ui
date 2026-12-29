-- El equipo de IA pasa a ser por proyecto. No borra datos.

-- El proyecto en el que las IA pueden trabajar ahora mismo (uno por usuario).
CREATE TABLE public.team_focus (
    user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    project_id uuid NOT NULL REFERENCES public.ice_code_projects (id) ON DELETE CASCADE
);
CREATE INDEX team_focus_project ON public.team_focus (project_id);
ALTER TABLE public.team_focus ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.team_focus FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.team_focus TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_focus TO service_role;
CREATE POLICY team_focus_own ON public.team_focus TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (user_id = (SELECT auth.uid()) AND private.owns_project(project_id));

ALTER TABLE public.team_messages ADD COLUMN project_id uuid REFERENCES public.ice_code_projects (id) ON DELETE CASCADE;
ALTER TABLE public.team_tasks ADD COLUMN project_id uuid REFERENCES public.ice_code_projects (id) ON DELETE CASCADE;
ALTER TABLE public.team_memory ADD COLUMN project_id uuid REFERENCES public.ice_code_projects (id) ON DELETE CASCADE;
ALTER TABLE public.team_members ADD COLUMN project_id uuid REFERENCES public.ice_code_projects (id) ON DELETE CASCADE;

-- Lo que ya existía queda en el proyecto propio usado más recientemente, que pasa a ser el elegido.
INSERT INTO public.team_focus (user_id, project_id)
SELECT DISTINCT ON (p.owner_id) p.owner_id, p.id FROM public.ice_code_projects p
WHERE p.owner_id IN (SELECT user_id FROM public.team_messages UNION SELECT user_id FROM public.team_tasks
                     UNION SELECT user_id FROM public.team_memory UNION SELECT user_id FROM public.team_members)
ORDER BY p.owner_id, p.updated_at DESC;
UPDATE public.team_messages t SET project_id = f.project_id FROM public.team_focus f WHERE f.user_id = t.user_id;
UPDATE public.team_tasks t SET project_id = f.project_id FROM public.team_focus f WHERE f.user_id = t.user_id;
UPDATE public.team_memory t SET project_id = f.project_id FROM public.team_focus f WHERE f.user_id = t.user_id;
UPDATE public.team_members t SET project_id = f.project_id FROM public.team_focus f WHERE f.user_id = t.user_id;

ALTER TABLE public.team_memory DROP CONSTRAINT team_memory_pkey;
ALTER TABLE public.team_memory ADD COLUMN id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY;
CREATE UNIQUE INDEX team_memory_project ON public.team_memory (user_id, project_id) NULLS NOT DISTINCT;

ALTER TABLE public.team_members DROP CONSTRAINT team_members_pkey;
ALTER TABLE public.team_members ADD COLUMN id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY;
CREATE UNIQUE INDEX team_members_project ON public.team_members (user_id, project_id, client_id) NULLS NOT DISTINCT;
DROP INDEX public.team_members_one_coordinator;
CREATE UNIQUE INDEX team_members_one_coordinator ON public.team_members (user_id, project_id) NULLS NOT DISTINCT WHERE coordinator;

CREATE INDEX team_messages_project ON public.team_messages (project_id, id);
CREATE INDEX team_tasks_project ON public.team_tasks (project_id, id);
CREATE INDEX team_memory_project_fk ON public.team_memory (project_id);
CREATE INDEX team_members_project_fk ON public.team_members (project_id);

-- Desde el navegador solo se escribe en proyectos propios.
GRANT INSERT (project_id) ON public.team_messages, public.team_tasks TO authenticated;
DROP POLICY team_messages_add ON public.team_messages;
CREATE POLICY team_messages_add ON public.team_messages FOR INSERT TO authenticated
    WITH CHECK (user_id = (SELECT auth.uid()) AND private.owns_project(project_id));
DROP POLICY team_tasks_own ON public.team_tasks;
CREATE POLICY team_tasks_own ON public.team_tasks TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (user_id = (SELECT auth.uid()) AND private.owns_project(project_id));
DROP POLICY team_memory_own ON public.team_memory;
CREATE POLICY team_memory_own ON public.team_memory TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (user_id = (SELECT auth.uid()) AND private.owns_project(project_id));
DROP POLICY team_members_add ON public.team_members;
CREATE POLICY team_members_add ON public.team_members FOR INSERT TO authenticated
    WITH CHECK (user_id = (SELECT auth.uid()) AND private.owns_project(project_id) AND (
        EXISTS (SELECT 1 FROM public.mcp_tokens t WHERE t.client_id = team_members.client_id AND t.user_id = (SELECT auth.uid()))
        OR EXISTS (SELECT 1 FROM public.team_agents a WHERE a.client_id = team_members.client_id AND a.user_id = (SELECT auth.uid()))));
