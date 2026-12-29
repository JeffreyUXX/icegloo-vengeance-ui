-- Enlaces MCP: solo se guarda el hash del token.
CREATE TABLE public.mcp_tokens (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
    can_write boolean NOT NULL DEFAULT false,
    can_publish boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    last_used_at timestamptz,
    window_start timestamptz NOT NULL DEFAULT now(),
    calls integer NOT NULL DEFAULT 0
);
ALTER TABLE public.mcp_tokens ENABLE ROW LEVEL SECURITY;
CREATE POLICY mcp_tokens_read ON public.mcp_tokens FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY mcp_tokens_add ON public.mcp_tokens FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY mcp_tokens_remove ON public.mcp_tokens FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
REVOKE ALL ON public.mcp_tokens FROM anon, authenticated;
GRANT SELECT, DELETE ON public.mcp_tokens TO authenticated;
GRANT INSERT (token_hash, can_write, can_publish) ON public.mcp_tokens TO authenticated;

-- Valida el enlace y limita a 60 llamadas por minuto. Solo la usa el puente.
CREATE FUNCTION public.mcp_use_token(p_hash text) RETURNS SETOF public.mcp_tokens
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS
$$ UPDATE public.mcp_tokens
      SET last_used_at = now(),
          calls = CASE WHEN window_start < now() - interval '1 minute' THEN 1 ELSE calls + 1 END,
          window_start = CASE WHEN window_start < now() - interval '1 minute' THEN now() ELSE window_start END
    WHERE token_hash = p_hash RETURNING * $$;
REVOKE EXECUTE ON FUNCTION public.mcp_use_token(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mcp_use_token(text) TO service_role;
