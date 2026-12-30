-- Cuentas de administración: admin1 a admin8. Solo se crean desde la base de datos.
CREATE TABLE public.ice_admins (
    user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
    slot smallint NOT NULL UNIQUE CHECK (slot BETWEEN 1 AND 8),
    created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ice_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ice_admins FROM anon, authenticated;
GRANT SELECT ON public.ice_admins TO authenticated;
GRANT SELECT ON public.ice_admins TO service_role;
CREATE POLICY ice_admins_own ON public.ice_admins FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- Registro de lo que hace cada administrador. Solo lo escribe y lee el servidor.
CREATE TABLE public.ice_admin_log (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    admin_id uuid NOT NULL,
    slot smallint NOT NULL,
    action text NOT NULL,
    target text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ice_admin_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ice_admin_log FROM anon, authenticated;
GRANT SELECT, INSERT ON public.ice_admin_log TO service_role;

-- La clave y el correo interno de una cuenta de administración no se pueden cambiar.
CREATE FUNCTION private.protect_admin() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.ice_admins WHERE user_id = OLD.id)
       AND coalesce(current_setting('ice.rotate_admin', true), '') <> '1' THEN
        IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'Cuenta de administración protegida'; END IF;
        IF NEW.encrypted_password IS DISTINCT FROM OLD.encrypted_password
           OR NEW.email IS DISTINCT FROM OLD.email
           OR NEW.phone IS DISTINCT FROM OLD.phone
           OR coalesce(NEW.email_change, '') <> coalesce(OLD.email_change, '') THEN
            RAISE EXCEPTION 'La clave de una cuenta de administración no se puede cambiar';
        END IF;
    END IF;
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION private.protect_admin() FROM public;
CREATE TRIGGER ice_protect_admin BEFORE UPDATE OR DELETE ON auth.users FOR EACH ROW EXECUTE FUNCTION private.protect_admin();

-- Nadie más puede hacerse pasar por administración con el nombre.
CREATE FUNCTION private.reserved_username() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF NEW.username ~ '^(admin|icegloo|soporte)' AND NOT EXISTS (SELECT 1 FROM public.ice_admins WHERE user_id = NEW.user_id) THEN
        RAISE EXCEPTION 'Nombre reservado';
    END IF;
    RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION private.reserved_username() FROM public;
CREATE TRIGGER ice_reserved_username BEFORE INSERT OR UPDATE OF username ON public.ice_profiles
    FOR EACH ROW EXECUTE FUNCTION private.reserved_username();
CREATE OR REPLACE FUNCTION public.username_available(p_username text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS
$$ SELECT lower(btrim(p_username)) !~ '^(admin|icegloo|soporte)'
      AND NOT EXISTS (SELECT 1 FROM public.ice_profiles WHERE username = lower(btrim(p_username))) $$;

-- Publicaciones retiradas por administración: solo las ve su dueño.
ALTER TABLE public.store_items ADD COLUMN hidden boolean NOT NULL DEFAULT false;
REVOKE INSERT ON public.store_items FROM anon;
CREATE POLICY items_not_hidden ON public.store_items AS RESTRICTIVE FOR SELECT TO public
    USING (NOT hidden OR owner_id = (SELECT auth.uid()));
GRANT SELECT, UPDATE, DELETE ON public.store_items TO service_role;
GRANT SELECT, UPDATE ON public.ice_profiles TO service_role;
GRANT SELECT, DELETE ON public.mcp_tokens TO service_role;
