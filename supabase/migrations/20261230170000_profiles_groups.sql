-- Perfiles (nombre de usuario y foto) y grupos con proyectos compartidos.
CREATE TABLE public.ice_profiles (
    user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
    username text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9_.]{3,20}$'),
    avatar text CHECK (avatar IS NULL OR avatar ~ ('^' || user_id::text || '/[a-z0-9-]+\.(jpg|png|webp)$')),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ice_groups (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
    description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
    owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.ice_group_members (
    group_id uuid NOT NULL REFERENCES public.ice_groups (id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES public.ice_profiles (user_id) ON DELETE CASCADE,
    role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
    status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'active')),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (group_id, user_id)
);
CREATE INDEX ice_group_members_user ON public.ice_group_members (user_id);
CREATE TABLE public.ice_group_projects (
    group_id uuid NOT NULL REFERENCES public.ice_groups (id) ON DELETE CASCADE,
    project_id uuid NOT NULL REFERENCES public.ice_code_projects (id) ON DELETE CASCADE,
    added_by uuid NOT NULL DEFAULT auth.uid(),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (group_id, project_id)
);
CREATE INDEX ice_group_projects_project ON public.ice_group_projects (project_id);
CREATE TABLE public.ice_group_messages (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    group_id uuid NOT NULL REFERENCES public.ice_groups (id) ON DELETE CASCADE,
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.ice_profiles (user_id) ON DELETE CASCADE,
    content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 1 AND 2000),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ice_group_messages_group ON public.ice_group_messages (group_id, id DESC);

-- Funciones auxiliares fuera del esquema público (evitan políticas recursivas).
CREATE FUNCTION private.owns_group(g uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS
$$ SELECT EXISTS (SELECT 1 FROM public.ice_groups WHERE id = g AND owner_id = auth.uid()) $$;
CREATE FUNCTION private.in_group(g uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS
$$ SELECT EXISTS (SELECT 1 FROM public.ice_group_members WHERE group_id = g AND user_id = auth.uid() AND status = 'active') $$;
CREATE FUNCTION private.in_or_invited(g uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS
$$ SELECT EXISTS (SELECT 1 FROM public.ice_group_members WHERE group_id = g AND user_id = auth.uid()) $$;
CREATE FUNCTION private.shares_group(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS
$$ SELECT EXISTS (SELECT 1 FROM public.ice_group_members a JOIN public.ice_group_members b ON a.group_id = b.group_id
                  WHERE a.user_id = auth.uid() AND b.user_id = u) $$;
CREATE FUNCTION private.in_group_project(p uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS
$$ SELECT EXISTS (SELECT 1 FROM public.ice_group_projects gp JOIN public.ice_group_members m ON m.group_id = gp.group_id
                  WHERE gp.project_id = p AND m.user_id = auth.uid() AND m.status = 'active') $$;

-- El creador queda como dueño; límites para evitar abusos.
CREATE FUNCTION private.group_created() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF (SELECT count(*) FROM public.ice_groups WHERE owner_id = NEW.owner_id) > 20 THEN RAISE EXCEPTION 'Máximo 20 grupos'; END IF;
    INSERT INTO public.ice_group_members (group_id, user_id, role, status) VALUES (NEW.id, NEW.owner_id, 'owner', 'active');
    RETURN NEW;
END $$;
CREATE TRIGGER group_created AFTER INSERT ON public.ice_groups FOR EACH ROW EXECUTE FUNCTION private.group_created();
CREATE FUNCTION private.group_member_limit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF (SELECT count(*) FROM public.ice_group_members WHERE group_id = NEW.group_id) >= 50 THEN RAISE EXCEPTION 'Máximo 50 personas'; END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER group_member_limit BEFORE INSERT ON public.ice_group_members FOR EACH ROW EXECUTE FUNCTION private.group_member_limit();
-- Quien sale del grupo se lleva sus proyectos.
CREATE FUNCTION private.group_member_left() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    DELETE FROM public.ice_group_projects WHERE group_id = OLD.group_id
        AND project_id IN (SELECT id FROM public.ice_code_projects WHERE owner_id = OLD.user_id);
    RETURN OLD;
END $$;
CREATE TRIGGER group_member_left AFTER DELETE ON public.ice_group_members FOR EACH ROW EXECUTE FUNCTION private.group_member_left();

ALTER TABLE public.ice_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ice_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ice_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ice_group_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ice_group_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ice_profiles, public.ice_groups, public.ice_group_members, public.ice_group_projects, public.ice_group_messages FROM anon, authenticated;
GRANT SELECT, UPDATE (username, avatar) ON public.ice_profiles TO authenticated;
GRANT SELECT, INSERT, DELETE, UPDATE (name, description) ON public.ice_groups TO authenticated;
GRANT SELECT, INSERT, DELETE, UPDATE (status) ON public.ice_group_members TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.ice_group_projects, public.ice_group_messages TO authenticated;

CREATE POLICY profiles_read ON public.ice_profiles FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()) OR private.shares_group(user_id));
CREATE POLICY profiles_change ON public.ice_profiles FOR UPDATE TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY groups_read ON public.ice_groups FOR SELECT TO authenticated
    USING (owner_id = (SELECT auth.uid()) OR private.in_or_invited(id));
CREATE POLICY groups_add ON public.ice_groups FOR INSERT TO authenticated WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY groups_change ON public.ice_groups FOR UPDATE TO authenticated
    USING (owner_id = (SELECT auth.uid())) WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY groups_remove ON public.ice_groups FOR DELETE TO authenticated USING (owner_id = (SELECT auth.uid()));
CREATE POLICY group_members_read ON public.ice_group_members FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()) OR private.in_or_invited(group_id));
CREATE POLICY group_members_invite ON public.ice_group_members FOR INSERT TO authenticated
    WITH CHECK (private.owns_group(group_id) AND role = 'member' AND status = 'invited');
CREATE POLICY group_members_accept ON public.ice_group_members FOR UPDATE TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()) AND status = 'active');
CREATE POLICY group_members_remove ON public.ice_group_members FOR DELETE TO authenticated
    USING (role <> 'owner' AND (user_id = (SELECT auth.uid()) OR private.owns_group(group_id)));
CREATE POLICY group_projects_read ON public.ice_group_projects FOR SELECT TO authenticated USING (private.in_group(group_id));
CREATE POLICY group_projects_add ON public.ice_group_projects FOR INSERT TO authenticated
    WITH CHECK (private.in_group(group_id) AND private.owns_project(project_id) AND added_by = (SELECT auth.uid()));
CREATE POLICY group_projects_remove ON public.ice_group_projects FOR DELETE TO authenticated
    USING (private.owns_project(project_id) OR private.owns_group(group_id));
CREATE POLICY group_messages_read ON public.ice_group_messages FOR SELECT TO authenticated USING (private.in_group(group_id));
CREATE POLICY group_messages_add ON public.ice_group_messages FOR INSERT TO authenticated
    WITH CHECK (private.in_group(group_id) AND user_id = (SELECT auth.uid()));
CREATE POLICY group_messages_remove ON public.ice_group_messages FOR DELETE TO authenticated
    USING (private.in_group(group_id) AND (user_id = (SELECT auth.uid()) OR private.owns_group(group_id)));

-- Los miembros activos ven y editan los proyectos añadidos al grupo.
CREATE POLICY ice_code_projects_select_group ON public.ice_code_projects FOR SELECT TO authenticated
    USING (private.in_group_project(id));
CREATE POLICY ice_code_projects_update_group ON public.ice_code_projects FOR UPDATE TO authenticated
    USING (private.in_group_project(id)) WITH CHECK (private.in_group_project(id));
CREATE POLICY ice_file_versions_read_group ON public.ice_file_versions FOR SELECT TO authenticated
    USING (private.in_group_project(project_id));

-- Búsqueda exacta por nombre (para invitar) y disponibilidad (para registrarse).
CREATE FUNCTION public.find_user(p_username text) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS
$$ SELECT user_id FROM public.ice_profiles WHERE username = lower(btrim(p_username)) $$;
CREATE FUNCTION public.username_available(p_username text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS
$$ SELECT NOT EXISTS (SELECT 1 FROM public.ice_profiles WHERE username = lower(btrim(p_username))) $$;
REVOKE EXECUTE ON FUNCTION public.find_user(text), public.username_available(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.find_user(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.username_available(text) TO anon, authenticated;

-- Perfil automático al registrarse. Nunca debe impedir el registro.
CREATE FUNCTION private.new_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    BEGIN
        INSERT INTO public.ice_profiles (user_id, username) VALUES (NEW.id, lower(btrim(NEW.raw_user_meta_data ->> 'username')));
    EXCEPTION WHEN OTHERS THEN
        BEGIN
            INSERT INTO public.ice_profiles (user_id, username) VALUES (NEW.id, 'user_' || substr(replace(NEW.id::text, '-', ''), 1, 12));
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END;
    RETURN NEW;
END $$;
CREATE TRIGGER ice_new_profile AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION private.new_profile();
INSERT INTO public.ice_profiles (user_id, username)
    SELECT id, 'user_' || substr(replace(id::text, '-', ''), 1, 12) FROM auth.users ON CONFLICT DO NOTHING;

-- Al confirmar un correo nuevo, las invitaciones Team siguen a la cuenta.
CREATE FUNCTION private.email_changed() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    BEGIN
        DELETE FROM public.ice_code_members o WHERE o.email = lower(OLD.email) AND EXISTS
            (SELECT 1 FROM public.ice_code_members n WHERE n.project_id = o.project_id AND n.email = lower(NEW.email));
        UPDATE public.ice_code_members SET email = lower(NEW.email) WHERE email = lower(OLD.email);
    EXCEPTION WHEN OTHERS THEN RAISE WARNING 'email_changed: %', SQLERRM;
    END;
    RETURN NEW;
END $$;
CREATE TRIGGER ice_email_changed AFTER UPDATE OF email ON auth.users FOR EACH ROW
    WHEN (OLD.email IS DISTINCT FROM NEW.email AND OLD.email_confirmed_at IS NOT NULL) EXECUTE FUNCTION private.email_changed();
REVOKE EXECUTE ON FUNCTION private.group_created(), private.group_member_limit(), private.group_member_left(), private.new_profile(), private.email_changed() FROM public;

-- Fotos de perfil: cada usuario solo escribe en su carpeta.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES ('avatars', 'avatars', true, 524288, ARRAY['image/jpeg', 'image/png', 'image/webp']);
CREATE POLICY avatars_up ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY avatars_see ON storage.objects FOR SELECT TO authenticated
    USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY avatars_rm ON storage.objects FOR DELETE TO authenticated
    USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);

ALTER PUBLICATION supabase_realtime ADD TABLE public.ice_group_messages;
