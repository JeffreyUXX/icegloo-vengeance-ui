ALTER TABLE public.ice_code_projects ADD COLUMN IF NOT EXISTS main_file text;

ALTER TABLE public.store_items ADD COLUMN IF NOT EXISTS main_file text;
ALTER TABLE public.store_items ADD COLUMN IF NOT EXISTS project_id uuid REFERENCES public.ice_code_projects (id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS store_items_project_idx ON public.store_items (project_id);

CREATE POLICY items_upd ON public.store_items FOR UPDATE TO authenticated
    USING (owner_id = (SELECT auth.uid()))
    WITH CHECK (owner_id = (SELECT auth.uid()));

-- El dueño puede actualizar su publicación, pero no el contador de descargas.
REVOKE UPDATE ON public.store_items FROM anon, authenticated;
GRANT UPDATE (title, description, category, files, main_file, project_id) ON public.store_items TO authenticated;
