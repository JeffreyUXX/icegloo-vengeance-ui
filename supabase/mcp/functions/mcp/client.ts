// Cliente MCP mínimo (transporte Streamable HTTP): handshake y lista de herramientas.
export class McpError extends Error {}

const VERSION = "2025-06-18";
const MAX_BYTES = 1_000_000;

export function privateAddress(ip: string): boolean {
  if (ip.includes(":")) return !/^[23]/.test(ip); // solo IPv6 global
  const [a, b] = ip.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0)) ||
    (a === 198 && (b === 18 || b === 19));
}

export function checkUrl(value: unknown): URL {
  let url: URL;
  try { url = new URL(String(value)); } catch { throw new McpError("La dirección no es una URL válida."); }
  if (url.protocol !== "https:") throw new McpError("La dirección debe empezar por https://");
  if (url.href.length > 500) throw new McpError("La dirección es demasiado larga.");
  if (url.username || url.password || [...url.searchParams.keys()].some((key) => /key|token|secret|auth|pass/i.test(key))) {
    throw new McpError("No pongas claves ni tokens en la dirección. La autenticación aún no está disponible.");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  const literal = host.includes(":") || /^\d+(\.\d+){3}$/.test(host);
  if (literal ? privateAddress(host) : !host.includes(".") || /\.(local|localhost|internal|home|lan)$/i.test(host)) {
    throw new McpError("No se permiten direcciones locales ni privadas.");
  }
  return url;
}

// Lee JSON o un flujo SSE hasta encontrar la respuesta con el id pedido.
async function readReply(response: Response, id: number): Promise<any> {
  const stream = response.headers.get("content-type")?.includes("text/event-stream");
  const reader = response.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (value) {
        size += value.length;
        if (size > MAX_BYTES) throw new McpError("La respuesta del servidor es demasiado grande.");
        text += decoder.decode(value, { stream: true });
      }
      if (stream) {
        const events = text.split(/\r?\n\r?\n/);
        text = done ? "" : events.pop()!;
        for (const event of events) {
          const data = event.split(/\r?\n/).filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("\n");
          try { const message = JSON.parse(data); if (message.id === id) return message; } catch { /* evento sin JSON */ }
        }
      }
      if (done) break;
    }
    return stream ? null : JSON.parse(text);
  } finally {
    reader.cancel().catch(() => {});
  }
}

export async function inspect(url: URL, request: typeof fetch = fetch) {
  const signal = AbortSignal.timeout(12_000);
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };
  let counter = 0;

  async function send(method: string, params?: unknown, notification = false) {
    const id = notification ? undefined : ++counter;
    const response = await request(url, {
      method: "POST", headers, signal, redirect: "manual",
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
    });
    if (response.status === 401 || response.status === 403) throw new McpError("El servidor exige autenticación, que aún no está disponible.");
    if (response.status >= 300) throw new McpError(`El servidor respondió con error ${response.status}. Revisa que sea la URL del MCP.`);
    const session = response.headers.get("mcp-session-id");
    if (session) headers["Mcp-Session-Id"] = session;
    if (notification) { await response.body?.cancel(); return null; }
    const reply = await readReply(response, id!);
    if (!reply?.result) throw new McpError("El servidor no respondió como un servidor MCP.");
    return reply.result;
  }

  try {
    const init = await send("initialize", { protocolVersion: VERSION, capabilities: {}, clientInfo: { name: "IceGloo", version: "1.0" } });
    headers["MCP-Protocol-Version"] = String(init.protocolVersion || VERSION);
    await send("notifications/initialized", undefined, true);
    const tools: { name: string; description: string }[] = [];
    let cursor: string | undefined;
    for (let page = 0; init.capabilities?.tools && page < 5; page++) {
      const result = await send("tools/list", cursor ? { cursor } : {});
      for (const tool of result.tools ?? []) {
        if (tools.length < 100) tools.push({ name: String(tool.name).slice(0, 100), description: String(tool.description ?? "").slice(0, 400) });
      }
      cursor = result.nextCursor;
      if (!cursor) break;
    }
    return {
      server_name: String(init.serverInfo?.name ?? "Servidor MCP").slice(0, 100),
      server_version: String(init.serverInfo?.version ?? "").slice(0, 40),
      tools,
    };
  } catch (error) {
    if (error instanceof McpError) throw error;
    if (signal.aborted) throw new McpError("El servidor tardó demasiado en responder.");
    throw new McpError("No se pudo conectar. Revisa la dirección y que use Streamable HTTP.");
  }
}
