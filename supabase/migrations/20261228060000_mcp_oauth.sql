-- Conectores con inicio de sesión (OAuth). Los enlaces secretos antiguos dejan de valer.
CREATE TABLE public.mcp_clients (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
    redirect_uris text[] NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
-- Solicitud de acceso: nace sin usuario; al aprobarla recibe usuario y código.
CREATE TABLE public.mcp_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id uuid NOT NULL REFERENCES public.mcp_clients (id) ON DELETE CASCADE,
    redirect_uri text NOT NULL,
    state text,
    code_challenge text NOT NULL,
    expires_at timestamptz NOT NULL,
    user_id uuid REFERENCES auth.users (id) ON DELETE CASCADE,
    code_hash text UNIQUE,
    can_write boolean NOT NULL DEFAULT false,
    can_publish boolean NOT NULL DEFAULT false
);
CREATE INDEX mcp_requests_client ON public.mcp_requests (client_id);
CREATE INDEX mcp_requests_user ON public.mcp_requests (user_id);
-- Sin políticas: solo la función mcp-oauth (service_role) toca estas tablas.
ALTER TABLE public.mcp_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mcp_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mcp_clients, public.mcp_requests FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mcp_clients, public.mcp_requests TO service_role;

ALTER TABLE public.mcp_tokens
    ADD COLUMN client_id uuid REFERENCES public.mcp_clients (id) ON DELETE CASCADE,
    ADD COLUMN client_name text,
    ADD COLUMN expires_at timestamptz;
CREATE INDEX mcp_tokens_client ON public.mcp_tokens (client_id);
CREATE INDEX mcp_tokens_user ON public.mcp_tokens (user_id);

-- Nadie puede fabricar un acceso desde el navegador.
DROP POLICY mcp_tokens_add ON public.mcp_tokens;
REVOKE INSERT ON public.mcp_tokens FROM authenticated;
REVOKE INSERT (token_hash, can_write, can_publish) ON public.mcp_tokens FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mcp_tokens TO service_role;

CREATE OR REPLACE FUNCTION public.mcp_use_token(p_hash text) RETURNS SETOF public.mcp_tokens
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS
$$ UPDATE public.mcp_tokens
      SET last_used_at = now(),
          calls = CASE WHEN window_start < now() - interval '1 minute' THEN 1 ELSE calls + 1 END,
          window_start = CASE WHEN window_start < now() - interval '1 minute' THEN now() ELSE window_start END
    WHERE token_hash = p_hash AND client_id IS NOT NULL AND expires_at > now() RETURNING * $$;
