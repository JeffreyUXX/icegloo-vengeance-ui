-- Proyecto "IceGloo mcp". Los usuarios viven en el proyecto IceGloo, por eso
-- solo la función "mcp" (service_role) accede a estas tablas: RLS sin políticas.
CREATE TABLE public.mcp_connections (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
    url text NOT NULL CHECK (url LIKE 'https://%' AND char_length(url) <= 500),
    server_name text NOT NULL DEFAULT '',
    server_version text NOT NULL DEFAULT '',
    tools jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(tools) = 'array'),
    tested_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, url)
);
CREATE TABLE public.chat_messages (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id uuid NOT NULL,
    role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'assistant')),
    content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 4000),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX chat_messages_user_idx ON public.chat_messages (user_id, id DESC);
ALTER TABLE public.mcp_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mcp_connections, public.chat_messages FROM anon, authenticated;
