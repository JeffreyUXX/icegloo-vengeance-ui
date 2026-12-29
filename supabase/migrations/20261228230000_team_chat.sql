-- Sala de equipo: el usuario y sus IA conectadas comparten mensajes, memoria y roles.
CREATE TABLE public.team_messages (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    author_client uuid REFERENCES public.mcp_clients (id) ON DELETE SET NULL,
    author_name text NOT NULL DEFAULT 'Tú' CHECK (length(author_name) BETWEEN 1 AND 80),
    content text NOT NULL CHECK (length(content) BETWEEN 1 AND 4000),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX team_messages_user ON public.team_messages (user_id, id);
CREATE INDEX team_messages_client ON public.team_messages (author_client);

CREATE TABLE public.team_memory (
    user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    summary text NOT NULL DEFAULT '' CHECK (length(summary) <= 4000),
    done text NOT NULL DEFAULT '' CHECK (length(done) <= 4000),
    pending text NOT NULL DEFAULT '' CHECK (length(pending) <= 4000),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.team_members (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    client_id uuid NOT NULL REFERENCES public.mcp_clients (id) ON DELETE CASCADE,
    alias text NOT NULL CHECK (length(alias) BETWEEN 1 AND 40),
    role text NOT NULL DEFAULT '' CHECK (length(role) <= 500),
    coordinator boolean NOT NULL DEFAULT false,
    PRIMARY KEY (user_id, client_id)
);
CREATE UNIQUE INDEX team_members_one_coordinator ON public.team_members (user_id) WHERE coordinator;
CREATE INDEX team_members_client ON public.team_members (client_id);

ALTER TABLE public.team_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_memory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.team_messages, public.team_memory, public.team_members FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_messages, public.team_memory, public.team_members TO service_role;

-- Desde el navegador solo se escribe como uno mismo: el autor de una IA lo pone el puente.
GRANT SELECT, DELETE ON public.team_messages TO authenticated;
GRANT INSERT (content) ON public.team_messages TO authenticated;
CREATE POLICY team_messages_read ON public.team_messages FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY team_messages_add ON public.team_messages FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY team_messages_remove ON public.team_messages FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

GRANT SELECT, INSERT, UPDATE ON public.team_memory TO authenticated;
CREATE POLICY team_memory_own ON public.team_memory TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- Solo se pueden añadir IA que tengan acceso a la propia cuenta.
GRANT SELECT, INSERT ON public.team_members TO authenticated;
GRANT UPDATE (alias, role, coordinator) ON public.team_members TO authenticated;
CREATE POLICY team_members_read ON public.team_members FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY team_members_change ON public.team_members FOR UPDATE TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY team_members_add ON public.team_members FOR INSERT TO authenticated
    WITH CHECK (user_id = (SELECT auth.uid()) AND EXISTS (
        SELECT 1 FROM public.mcp_tokens t WHERE t.client_id = team_members.client_id AND t.user_id = (SELECT auth.uid())));
