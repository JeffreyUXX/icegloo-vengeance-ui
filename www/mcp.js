/* Chat básico y conexiones MCP. Todo pasa por la función "mcp" del proyecto IceGloo mcp. */
(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const URL_API = "https://ptwlwzbhjwdrreeyiisu.supabase.co/functions/v1/mcp";
  let tested = "";
  let generation = 0;

  async function api(body) {
    const { data } = await window.iceClient.auth.getSession();
    let response;
    try {
      response = await fetch(URL_API, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + data.session?.access_token },
        body: JSON.stringify(body)
      });
    } catch { throw new Error("No hay conexión con el servidor."); }
    const result = await response.json().catch(() => null);
    if (!response.ok || result === null) throw new Error(result?.error || "El servidor no respondió.");
    return result;
  }

  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  // ---- Chat ----
  const note = (text, tone) => { byId("chatStatus").textContent = text; byId("chatStatus").classList.toggle("error", tone === "error"); };
  const bubble = (message) => node("div", "bubble bubble--" + message.role, message.content);
  function scrollChat() { byId("chatList").scrollTop = byId("chatList").scrollHeight; }

  async function loadChat() {
    const current = generation;
    note("Cargando…");
    try {
      const messages = await api({ action: "messages" });
      if (current !== generation) return;
      byId("chatList").replaceChildren(...messages.map(bubble));
      note(messages.length ? "" : "Aún no hay mensajes.");
      scrollChat();
    } catch (error) { note(error.message, "error"); }
  }

  async function send(event) {
    event.preventDefault();
    const content = byId("chatInput").value.trim();
    if (!content) return;
    const current = generation;
    byId("chatSend").disabled = true;
    note("Enviando…");
    try {
      const message = await api({ action: "send", content });
      if (current !== generation) return;
      byId("chatList").append(bubble(message));
      byId("chatInput").value = "";
      note("Enviado");
      scrollChat();
    } catch (error) { note(error.message, "error"); }
    finally { byId("chatSend").disabled = false; }
  }

  // ---- MCP ----
  function state(label, detail = "") {
    byId("mcpState").textContent = label;
    byId("mcpState").dataset.state = label;
    byId("mcpDetail").textContent = detail;
  }

  function toolList(tools) {
    if (!tools.length) return node("p", "muted", "El servidor no ofrece herramientas.");
    const list = node("ul", "tool-list");
    list.append(...tools.map((tool) => {
      const item = node("li");
      item.append(node("strong", "", tool.name), node("small", "", tool.description));
      return item;
    }));
    return list;
  }

  function invalidate() {
    tested = "";
    byId("mcpSave").disabled = true;
    byId("mcpResult").replaceChildren();
    state("Sin configurar");
  }

  async function test(event) {
    event.preventDefault();
    const url = byId("mcpUrl").value.trim();
    invalidate();
    state("Probando");
    byId("mcpTest").disabled = true;
    try {
      const info = await api({ action: "test", url });
      if (url !== byId("mcpUrl").value.trim()) return;
      tested = url;
      byId("mcpSave").disabled = false;
      state("Conectado", `${info.server_name} ${info.server_version} · ${info.tools.length} herramientas (solo lectura)`);
      byId("mcpResult").replaceChildren(toolList(info.tools));
    } catch (error) { state("Error", error.message); }
    finally { byId("mcpTest").disabled = false; }
  }

  async function save() {
    const name = byId("mcpName").value.trim();
    if (!name) { byId("mcpDetail").textContent = "Escribe un nombre para la conexión."; return; }
    byId("mcpSave").disabled = true;
    try {
      await api({ action: "save", name, url: tested });
      byId("mcpForm").reset();
      invalidate();
      loadConnections();
    } catch (error) { state("Error", error.message); }
  }

  async function loadConnections() {
    const current = generation;
    const status = byId("mcpListStatus");
    status.textContent = "Cargando…";
    try {
      const rows = await api({ action: "list" });
      if (current !== generation) return;
      status.textContent = rows.length ? "" : "No hay conexiones guardadas.";
      byId("mcpList").replaceChildren(...rows.map((row) => {
        const card = node("article", "store-card");
        const tools = node("details");
        tools.append(node("summary", "", `${row.tools.length} herramientas`), toolList(row.tools));
        const remove = node("button", "btn btn--danger", "Eliminar");
        remove.type = "button";
        remove.addEventListener("click", async () => {
          if (!confirm(`¿Eliminar la conexión "${row.name}"?`)) return;
          try { await api({ action: "delete", id: row.id }); loadConnections(); }
          catch (error) { status.textContent = error.message; }
        });
        const retest = node("button", "btn", "Probar");
        retest.type = "button";
        retest.addEventListener("click", () => {
          byId("mcpName").value = row.name;
          byId("mcpUrl").value = row.url;
          byId("mcpForm").requestSubmit();
          byId("mcpForm").scrollIntoView({ behavior: "smooth" });
        });
        const actions = node("div", "row");
        actions.append(retest, remove);
        card.append(node("h3", "", row.name), node("p", "", row.url),
          node("small", "", "Última prueba correcta: " + new Date(row.tested_at).toLocaleString("es")), tools, actions);
        return card;
      }));
    } catch (error) { status.textContent = error.message; }
  }

  // ---- Enlaces para que una IA use tus proyectos ----
  const LINK_URL = "https://ptwlwzbhjwdrreeyiisu.supabase.co/functions/v1/icegloo/";
  const hex = (bytes) => [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");

  async function createLink() {
    const current = generation;
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    // En la base solo queda el hash: el enlace completo no se guarda en ningún sitio.
    const token_hash = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
    const { error } = await window.iceClient.from("mcp_tokens").insert({ token_hash, can_write: byId("linkWrite").checked, can_publish: byId("linkPublish").checked });
    if (current !== generation) return;
    byId("linkStatus").textContent = error ? "No se pudo crear el enlace." : "Enlace creado.";
    if (error) return;
    byId("linkUrl").value = LINK_URL + token;
    byId("linkNew").hidden = false;
    loadLinks();
  }

  async function loadLinks() {
    const current = generation;
    const { data, error } = await window.iceClient.from("mcp_tokens").select("id, can_write, can_publish, created_at, last_used_at").order("created_at", { ascending: false });
    if (current !== generation) return;
    if (error) { byId("linkStatus").textContent = "No se pudieron cargar tus enlaces."; return; }
    byId("linkList").replaceChildren(...data.map((link) => {
      const item = node("li");
      const can = ["leer", link.can_write && "escribir", link.can_publish && "publicar"].filter(Boolean).join(", ");
      const revoke = node("button", "btn btn--danger", "Revocar");
      revoke.type = "button";
      revoke.addEventListener("click", async () => {
        if (!confirm("¿Revocar este enlace? La IA que lo use perderá el acceso.")) return;
        const result = await window.iceClient.from("mcp_tokens").delete().eq("id", link.id);
        byId("linkStatus").textContent = result.error ? "No se pudo revocar." : "Enlace revocado.";
        byId("linkNew").hidden = true;
        loadLinks();
      });
      item.append(node("strong", "", "Permisos: " + can),
        node("small", "", "Creado " + new Date(link.created_at).toLocaleDateString("es") + (link.last_used_at ? " · usado " + new Date(link.last_used_at).toLocaleString("es") : " · sin usar")), revoke);
      return item;
    }));
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(byId("linkUrl").value); byId("linkStatus").textContent = "Copiado."; }
    catch { byId("linkUrl").select(); byId("linkStatus").textContent = "Mantén pulsado para copiar."; }
  }

  // Al cerrar sesión no debe quedar nada de la cuenta anterior en pantalla.
  function reset() {
    generation += 1;
    byId("chatList").replaceChildren();
    byId("mcpList").replaceChildren();
    byId("chatForm").reset();
    byId("mcpForm").reset();
    invalidate();
    note("");
    byId("linkList").replaceChildren();
    byId("linkUrl").value = "";
    byId("linkNew").hidden = true;
    byId("linkStatus").textContent = "";
  }

  byId("chatForm").addEventListener("submit", send);
  byId("linkCreate").addEventListener("click", createLink);
  byId("linkCopy").addEventListener("click", copyLink);
  byId("mcpForm").addEventListener("submit", test);
  byId("mcpSave").addEventListener("click", save);
  byId("mcpUrl").addEventListener("input", invalidate);

  window.IceMcp = { show(view) { if (view === "chat") loadChat(); if (view === "mcp") { loadConnections(); loadLinks(); } }, reset };
})();
