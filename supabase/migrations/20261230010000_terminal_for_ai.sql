-- Las IA piden comandos; la terminal del usuario los aprueba y ejecuta. Solo el servidor escribe.
CREATE TABLE public.terminal_sessions (
    user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    project_id uuid NOT NULL REFERENCES public.ice_code_projects (id) ON DELETE CASCADE,
    isolated boolean NOT NULL,
    seen_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, project_id)
);
CREATE TABLE public.terminal_commands (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    project_id uuid NOT NULL REFERENCES public.ice_code_projects (id) ON DELETE CASCADE,
    author_name text NOT NULL,
    command text NOT NULL CHECK (char_length(command) BETWEEN 1 AND 2000),
    status text NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'ejecutando', 'terminado', 'rechazado', 'caducado')),
    output text CHECK (char_length(output) <= 20000),
    exit_code integer,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX terminal_commands_queue ON public.terminal_commands (user_id, project_id, status, id);
CREATE INDEX terminal_commands_project ON public.terminal_commands (project_id);
CREATE INDEX terminal_sessions_project ON public.terminal_sessions (project_id);
ALTER TABLE public.terminal_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.terminal_commands ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.terminal_sessions, public.terminal_commands FROM anon, authenticated;
GRANT SELECT ON public.terminal_sessions, public.terminal_commands TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.terminal_sessions, public.terminal_commands TO service_role;
CREATE POLICY terminal_sessions_own ON public.terminal_sessions FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY terminal_commands_own ON public.terminal_commands FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
