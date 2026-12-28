// Servidor MCP "IceGloo" (Streamable HTTP, sin estado).
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
const str = (description: string) => ({ type: "string", description });
const schema = (properties: Record<string, unknown>, required: string[] = []) => ({ type: "object", properties, required, additionalProperties: false });
const projectId = str("ID del proyecto (ver list_projects)");

export const TOOLS = [
  { need: "read", name: "list_projects", description: "Lista tus proyectos de IceGloo.", inputSchema: schema({}) },
  { need: "read", name: "read_project", description: "Muestra los archivos de un proyecto.", inputSchema: schema({ project_id: projectId }, ["project_id"]) },
  { need: "read", name: "read_file", description: "Lee el contenido de un archivo.", inputSchema: schema({ project_id: projectId, path: str("Nombre del archivo") }, ["project_id", "path"]) },
  { need: "read", name: "list_publications", description: "Lista tus publicaciones en la Store.", inputSchema: schema({}) },
  { need: "write", name: "create_project", description: "Crea un proyecto vacío.", inputSchema: schema({ name: str("Nombre") }, ["name"]) },
  { need: "write", name: "write_file", description: "Crea o reemplaza por completo un archivo de un proyecto.", inputSchema: schema({ project_id: projectId, path: str("Nombre, por ejemplo index.html"), content: str("Contenido completo") }, ["project_id", "path", "content"]) },
  { need: "publish", name: "publish_project", description: "Publica o actualiza un proyecto en la Store. Queda visible para CUALQUIERA: confirma con el usuario antes.", inputSchema: schema({ project_id: projectId, title: str("Título (máximo 60)"), description: str("Descripción"), category: { type: "string", enum: ["web", "juego"] } }, ["project_id", "title"]) },
];

const RESOURCE = "https://ptwlwzbhjwdrreeyiisu.supabase.co/functions/v1/icegloo";
const AUTH_SERVER = "https://uwqmmnlxapcxejtnnhzs.supabase.co/functions/v1/mcp-oauth";
const CHALLENGE = `Bearer resource_metadata="${RESOURCE}/.well-known/oauth-protected-resource"`;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, mcp-protocol-version, mcp-session-id",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Expose-Headers": "www-authenticate",
};

export type Bridge = (token: string, tool: string, args: unknown) => Promise<{ status: number; result?: any; error?: string }>;

export async function handle(req: Request, bridge: Bridge): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => Response.json(body, { status, headers: { ...CORS, ...headers } });
  if (req.method === "GET" && new URL(req.url).pathname.endsWith("/.well-known/oauth-protected-resource")) {
    return json({ resource: RESOURCE, authorization_servers: [AUTH_SERVER], bearer_methods_supported: ["header"], resource_name: "IceGloo" });
  }
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { ...CORS, Allow: "POST, OPTIONS" } });
  // Inicio de sesión obligatorio: el acceso solo llega como "Authorization: Bearer".
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer /i, "");
  const grant = /^[0-9a-f]{64}$/.test(token) ? await bridge(token, "permissions", {}) : { status: 401, error: "Inicia sesión en IceGloo." };
  if (grant.status !== 200) {
    return json({ error: grant.error }, grant.status, grant.status === 401 ? { "WWW-Authenticate": CHALLENGE + (token ? ', error="invalid_token"' : "") } : {});
  }

  let message: any;
  try {
    const raw = await req.text();
    if (raw.length > 1_100_000) return json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Petición demasiado grande" } }, 413);
    message = JSON.parse(raw);
  } catch { return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON no válido" } }, 400); }
  if (!message || typeof message.method !== "string") return json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Petición no válida" } }, 400);

  if (message.id === undefined) return new Response(null, { status: 202, headers: CORS });

  const ok = (result: unknown) => json({ jsonrpc: "2.0", id: message.id, result });
  const allowed = TOOLS.filter((tool) => tool.need === "read" || (tool.need === "write" ? grant.result.can_write : grant.result.can_publish));
  switch (message.method) {
    case "initialize": {
      const asked = message.params?.protocolVersion;
      return ok({ protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0], capabilities: { tools: {} }, serverInfo: { name: "IceGloo", version: "1.0.0" }, instructions: "Lee antes de escribir. Publicar hace público el proyecto: pide confirmación al usuario." });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: allowed.map(({ need, ...tool }) => ({ ...tool, annotations: { readOnlyHint: need === "read", destructiveHint: need !== "read", openWorldHint: need === "publish" } })) });
    case "tools/call": {
      const name = message.params?.name;
      if (!allowed.some((tool) => tool.name === name)) return json({ jsonrpc: "2.0", id: message.id, error: { code: -32602, message: "Herramienta desconocida o sin permiso" } });
      const answer = await bridge(token, name, message.params?.arguments ?? {});
      return ok(answer.status === 200
        ? { content: [{ type: "text", text: JSON.stringify(answer.result) }] }
        : { content: [{ type: "text", text: answer.error ?? "Error" }], isError: true });
    }
    default:
      return json({ jsonrpc: "2.0", id: message.id, error: { code: -32601, message: "Método no disponible" } });
  }
}
