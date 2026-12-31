-- APK compilados desde Studio: 2 por usuario cada 3 días.
CREATE TABLE public.ice_apk_builds (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    project_id uuid REFERENCES public.ice_code_projects (id) ON DELETE SET NULL,
    title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 30),
    status text NOT NULL DEFAULT 'compilando' CHECK (status IN ('compilando', 'listo', 'error')),
    job jsonb,
    token_hash text,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ice_apk_builds_user_idx ON public.ice_apk_builds (user_id, created_at DESC);
CREATE INDEX ice_apk_builds_project_idx ON public.ice_apk_builds (project_id);
-- Solo el servidor (service_role) la toca.
ALTER TABLE public.ice_apk_builds ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ice_apk_builds FROM anon, authenticated;

-- Reserva atómica del cupo. Los que fallan no cuentan, pero hay un tope de 6 intentos.
CREATE FUNCTION public.apk_reserve(p_user uuid, p_project uuid, p_title text, p_token_hash text, p_job jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE made uuid;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended('apk:' || p_user::text, 0));
    UPDATE public.ice_apk_builds SET status = 'error', job = NULL, token_hash = NULL
        WHERE user_id = p_user AND status = 'compilando' AND created_at < now() - interval '30 minutes';
    IF EXISTS (SELECT 1 FROM public.ice_apk_builds WHERE user_id = p_user AND status = 'compilando') THEN
        RAISE EXCEPTION 'apk_en_curso';
    END IF;
    IF (SELECT count(*) FILTER (WHERE status <> 'error') >= 2 OR count(*) >= 6
        FROM public.ice_apk_builds WHERE user_id = p_user AND created_at > now() - interval '3 days') THEN
        RAISE EXCEPTION 'apk_cupo';
    END IF;
    INSERT INTO public.ice_apk_builds (user_id, project_id, title, token_hash, job)
        VALUES (p_user, p_project, p_title, p_token_hash, p_job) RETURNING id INTO made;
    RETURN made;
END $$;
REVOKE EXECUTE ON FUNCTION public.apk_reserve(uuid, uuid, text, text, jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apk_reserve(uuid, uuid, text, text, jsonb) TO service_role;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES ('apk-builds', 'apk-builds', false, 52428800, ARRAY['application/vnd.android.package-archive', 'image/png']);
