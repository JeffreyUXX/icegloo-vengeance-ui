import { createClient } from "npm:@supabase/supabase-js@2";
import { Refused, run } from "./bridge.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Sin CORS: solo lo llama el servidor MCP, nunca un navegador.
Deno.serve(async (req) => {
  try {
    if (req.method !== "POST") return Response.json({ error: "Método no permitido." }, { status: 405 });
    const token = req.headers.get("x-mcp-token") ?? "";
    if (!/^[0-9a-f]{64}$/.test(token)) return Response.json({ error: "Inicia sesión de nuevo." }, { status: 401 });
    const found = await db.rpc("mcp_use_token", { p_hash: await sha256(token) });
    if (found.error) throw found.error;
    const grant = found.data?.[0];
    if (!grant) return Response.json({ error: "Acceso caducado o revocado. Inicia sesión de nuevo." }, { status: 401 });
    if (grant.calls > 60) return Response.json({ error: "Demasiadas llamadas. Espera un minuto." }, { status: 429 });
    const body = await req.text();
    if (body.length > 1_200_000) return Response.json({ error: "Petición demasiado grande." }, { status: 413 });
    const { tool, args } = JSON.parse(body);
    if (tool === "permissions") return Response.json({ result: { can_write: grant.can_write, can_publish: grant.can_publish } });
    return Response.json({ result: await run(db, grant, String(tool), args ?? {}) });
  } catch (error) {
    if (error instanceof Refused) return Response.json({ error: error.message }, { status: 422 });
    console.error(error);
    return Response.json({ error: "No se pudo completar (revisa que el proyecto no pase de 2 MB)." }, { status: 500 });
  }
});
