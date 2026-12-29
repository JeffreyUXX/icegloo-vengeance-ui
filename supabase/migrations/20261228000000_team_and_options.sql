CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated;

ALTER TABLE public.ice_code_projects ADD COLUMN IF NOT EXISTS is_team boolean NOT NULL DEFAULT false;

CREATE TABLE public.ice_code_members (
    project_id uuid NOT NULL REFERENCES public.ice_code_projects (id) ON DELETE CASCADE,
    email text NOT NULL CHECK (email = lower(email) AND char_length(email) <= 254),
    PRIMARY KEY (project_id, email)
);
ALTER TABLE public.ice_code_members ENABLE ROW LEVEL SECURITY;

-- Funciones SECURITY DEFINER fuera del esquema público: evitan políticas recursivas.
CREATE FUNCTION private.my_email() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS
$$ SELECT lower(email) FROM auth.users WHERE id = auth.uid() AND email_confirmed_at IS NOT NULL $$;
CREATE FUNCTION private.owns_project(p uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS
$$ SELECT EXISTS (SELECT 1 FROM public.ice_code_projects WHERE id = p AND owner_id = auth.uid()) $$;
CREATE FUNCTION private.in_team(p uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS
$$ SELECT EXISTS (SELECT 1 FROM public.ice_code_members m JOIN public.ice_code_projects j ON j.id = m.project_id
                  WHERE m.project_id = p AND j.is_team AND m.email = private.my_email()) $$;

CREATE POLICY members_read ON public.ice_code_members FOR SELECT TO authenticated
    USING (private.owns_project(project_id) OR private.in_team(project_id));
CREATE POLICY members_add ON public.ice_code_members FOR INSERT TO authenticated
    WITH CHECK (private.owns_project(project_id));
CREATE POLICY members_remove ON public.ice_code_members FOR DELETE TO authenticated
    USING (private.owns_project(project_id) OR email = private.my_email());
REVOKE ALL ON public.ice_code_members FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.ice_code_members TO authenticated;

CREATE POLICY ice_code_projects_select_team ON public.ice_code_projects FOR SELECT TO authenticated
    USING (private.in_team(id));
CREATE POLICY ice_code_projects_update_team ON public.ice_code_projects FOR UPDATE TO authenticated
    USING (private.in_team(id)) WITH CHECK (private.in_team(id));
-- Nadie puede cambiar el dueño ni convertir el proyecto.
REVOKE UPDATE ON public.ice_code_projects FROM anon, authenticated;
GRANT UPDATE (name, files, main_file, updated_at) ON public.ice_code_projects TO authenticated;

-- Guarda solo los archivos modificados. SECURITY INVOKER: se aplican las políticas anteriores.
CREATE FUNCTION public.save_ice_project(p_id uuid, p_set jsonb, p_delete text[], p_name text, p_main text)
RETURNS SETOF public.ice_code_projects LANGUAGE sql SECURITY INVOKER SET search_path = '' AS
$$ UPDATE public.ice_code_projects
      SET files = (files - p_delete) || p_set, name = coalesce(p_name, name),
          main_file = coalesce(p_main, main_file), updated_at = now()
    WHERE id = p_id RETURNING * $$;
REVOKE EXECUTE ON FUNCTION public.save_ice_project(uuid, jsonb, text[], text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_ice_project(uuid, jsonb, text[], text, text) TO authenticated;

ALTER TABLE public.store_items ADD COLUMN IF NOT EXISTS version text NOT NULL DEFAULT '' CHECK (char_length(version) <= 20);
ALTER TABLE public.store_items ADD COLUMN IF NOT EXISTS orientation text NOT NULL DEFAULT 'any' CHECK (orientation IN ('any', 'portrait', 'landscape'));
ALTER TABLE public.store_items ADD COLUMN IF NOT EXISTS fullscreen boolean NOT NULL DEFAULT false;
GRANT UPDATE (images, version, orientation, fullscreen) ON public.store_items TO authenticated;

-- Solo el dueño de un proyecto puede ligarle una publicación.
CREATE POLICY items_own_project_insert ON public.store_items AS RESTRICTIVE FOR INSERT TO authenticated
    WITH CHECK (project_id IS NULL OR private.owns_project(project_id));
CREATE POLICY items_own_project_update ON public.store_items AS RESTRICTIVE FOR UPDATE TO authenticated
    USING (true) WITH CHECK (project_id IS NULL OR private.owns_project(project_id));

CREATE OR REPLACE VIEW public.store_list WITH (security_invoker = true) AS
 SELECT i.id, i.owner_id, i.title, i.description, i.category, i.images, i.files, i.downloads, i.created_at,
        coalesce(round(avg(r.stars), 1), 0::numeric) AS rating, count(r.stars) AS votes,
        i.main_file, i.version, i.orientation, i.fullscreen
   FROM public.store_items i LEFT JOIN public.store_ratings r ON r.item_id = i.id
  GROUP BY i.id;
