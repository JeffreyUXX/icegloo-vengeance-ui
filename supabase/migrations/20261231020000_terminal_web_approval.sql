-- Aprobar o rechazar desde la web un comando pendiente de la terminal.
ALTER TABLE public.terminal_commands ADD COLUMN decision text CHECK (decision IN ('aprobado', 'rechazado'));

CREATE FUNCTION public.terminal_decide(p_id bigint, p_ok boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    -- Un token entregado a una app (IA conectada) lleva client_id: no puede aprobar.
    IF auth.uid() IS NULL OR (auth.jwt() ->> 'client_id') IS NOT NULL THEN
        RAISE EXCEPTION 'No permitido';
    END IF;
    UPDATE public.terminal_commands
       SET decision = CASE WHEN p_ok THEN 'aprobado' ELSE 'rechazado' END
     WHERE id = p_id AND user_id = auth.uid() AND status = 'pendiente' AND decision IS NULL
       AND created_at > now() - interval '10 minutes';
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Ese comando ya no está pendiente';
    END IF;
END $$;
REVOKE ALL ON FUNCTION public.terminal_decide(bigint, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.terminal_decide(bigint, boolean) TO authenticated;
