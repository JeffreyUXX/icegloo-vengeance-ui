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

  // ---- Chat del equipo ----
  const note = (text, tone) => { byId("chatStatus").textContent = text; byId("chatStatus").classList.toggle("error", tone === "error"); };
  const MEMORY = { summary: "memorySummary", done: "memoryDone", pending: "memoryPending" };
  const dirty = new Set();
  let timer = 0;
  let seen = "";
  let teamSeen = "";
  let loading = false;

  function bubble(message) {
    const mine = !message.author_client && message.author_name === "Tú";
    const element = node("div", "bubble bubble--" + (mine ? "user" : "assistant"));
    if (!mine) element.append(node("strong", "bubble-author", message.author_name));
    element.append(node("span", "", message.content));
    return element;
  }

  async function loadMessages(current) {
    const { data, error } = await window.iceClient.from("team_messages")
      .select("id, author_client, author_name, content").order("id", { ascending: false }).limit(100);
    if (current !== generation) return;
    if (error) throw error;
    const key = data.map((row) => row.id).join();
    if (key === seen) return;
    seen = key;
    byId("chatList").replaceChildren(...data.reverse().map(bubble));
    byId("chatList").scrollTop = byId("chatList").scrollHeight;
    note(data.length ? "" : "Aún no hay mensajes.");
  }

  async function loadMemory(current) {
    const { data, error } = await window.iceClient.from("team_memory").select("summary, done, pending").maybeSingle();
    if (current !== generation) return;
    if (error) throw error;
    // No pisa lo que el usuario está escribiendo.
    for (const [key, id] of Object.entries(MEMORY)) if (!dirty.has(key) && document.activeElement !== byId(id)) byId(id).value = data?.[key] ?? "";
  }

  async function loadTeam(current) {
    const tokens = await window.iceClient.from("mcp_tokens").select("client_id, client_name").gt("expires_at", new Date().toISOString());
    const saved = await window.iceClient.from("team_members").select("client_id, alias, role, coordinator");
    if (current !== generation) return;
    if (tokens.error || saved.error) throw tokens.error || saved.error;
    const members = [...new Map(tokens.data.map((token) => [token.client_id,
      saved.data.find((row) => row.client_id === token.client_id) ?? { client_id: token.client_id, alias: (token.client_name || "IA").slice(0, 40), role: "", coordinator: false }])).values()];
    const key = JSON.stringify(members);
    if (key === teamSeen || byId("teamList").contains(document.activeElement) && document.activeElement.type === "text") return;
    teamSeen = key;
    byId("teamStatus").textContent = members.length ? "" : "Todavía no hay ninguna IA conectada.";
    byId("teamList").replaceChildren(...members.map(memberCard));
  }

  function memberCard(member) {
    const card = node("div", "member");
    const name = node("input", "input");
    name.type = "text";
    name.maxLength = 40;
    name.value = member.alias;
    name.setAttribute("aria-label", "Nombre de la IA");
    name.addEventListener("change", () => saveMember(member, { alias: name.value.trim() || member.alias }));
    const pick = node("input");
    pick.type = "radio";
    pick.name = "coordinator";
    pick.checked = member.coordinator;
    pick.addEventListener("change", () => choose(member));
    const label = node("label", "check");
    label.append(pick, " Coordinadora");
    card.append(name, label, node("small", "muted", member.role ? "Rol: " + member.role : "Sin rol todavía"));
    return card;
  }

  // Guarda sin tocar el rol, que lo reparte la coordinadora.
  async function writeMember(member, change) {
    const table = () => window.iceClient.from("team_members");
    const updated = await table().update(change).eq("client_id", member.client_id).select("client_id");
    if (updated.error) throw updated.error;
    if (updated.data.length) return;
    const added = await table().insert({ client_id: member.client_id, alias: member.alias, ...change });
    if (added.error) throw added.error;
  }

  async function saveMember(member, change) {
    try { await writeMember(member, change); byId("teamStatus").textContent = "Guardado."; }
    catch { byId("teamStatus").textContent = "No se pudo guardar."; }
    teamSeen = "";
    refresh();
  }

  async function choose(member) {
    const cleared = await window.iceClient.from("team_members").update({ coordinator: false }).eq("coordinator", true);
    if (cleared.error) { byId("teamStatus").textContent = "No se pudo guardar."; return; }
    saveMember(member, { coordinator: true });
  }

  async function refresh() {
    if (loading) return;
    loading = true;
    const current = generation;
    try {
      await loadMessages(current);
      await loadMemory(current);
      await loadTeam(current);
    } catch { if (current === generation) note("No se pudo actualizar el chat.", "error"); }
    finally { loading = false; }
  }

  function openChat(open) {
    clearInterval(timer);
    if (!open) return;
    refresh();
    timer = setInterval(() => { if (!document.hidden) refresh(); }, 5000);
  }

  async function send(event) {
    event.preventDefault();
    const content = byId("chatInput").value.trim();
    if (!content || byId("chatSend").disabled) return;
    byId("chatSend").disabled = true;
    const { error } = await window.iceClient.from("team_messages").insert({ content });
    byId("chatSend").disabled = false;
    if (error) { note("No se pudo enviar.", "error"); return; }
    byId("chatInput").value = "";
    refresh();
  }

  async function clearChat() {
    if (!confirm("¿Borrar todos los mensajes del chat del equipo?")) return;
    const { error } = await window.iceClient.from("team_messages").delete().gt("id", 0);
    if (error) { note("No se pudo borrar.", "error"); return; }
    seen = "-";
    refresh();
  }

  async function saveMemory(event) {
    event.preventDefault();
    if (!dirty.size) return;
    const change = { updated_at: new Date().toISOString() };
    for (const key of dirty) change[key] = byId(MEMORY[key]).value;
    const table = () => window.iceClient.from("team_memory");
    let result = await table().update(change).gt("updated_at", "1970-01-01").select("user_id");
    if (!result.error && !result.data.length) result = await table().insert(change);
    byId("memoryStatus").textContent = result.error ? "No se pudo guardar." : "Memoria guardada.";
    if (!result.error) dirty.clear();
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

  // ---- Apps de IA que iniciaron sesión con tu cuenta ----
  async function loadLinks() {
    const current = generation;
    const { data, error } = await window.iceClient.from("mcp_tokens")
      .select("id, client_name, can_write, can_publish, created_at, last_used_at")
      .gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false });
    if (current !== generation) return;
    if (error) { byId("linkStatus").textContent = "No se pudieron cargar las apps."; return; }
    byId("linkStatus").textContent = data.length ? "" : "Ninguna app tiene acceso.";
    byId("linkList").replaceChildren(...data.map((link) => {
      const item = node("li");
      const can = ["leer", link.can_write && "escribir", link.can_publish && "publicar"].filter(Boolean).join(", ");
      const revoke = node("button", "btn btn--danger", "Revocar");
      revoke.type = "button";
      revoke.addEventListener("click", async () => {
        if (!confirm(`¿Quitar el acceso a "${link.client_name}"?`)) return;
        const result = await window.iceClient.from("mcp_tokens").delete().eq("id", link.id);
        if (result.error) { byId("linkStatus").textContent = "No se pudo revocar."; return; }
        loadLinks();
      });
      item.append(node("strong", "", link.client_name), node("small", "", "Permisos: " + can),
        node("small", "", "Conectada " + new Date(link.created_at).toLocaleDateString("es") + (link.last_used_at ? " · usada " + new Date(link.last_used_at).toLocaleString("es") : " · sin usar")), revoke);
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
    openChat(false);
    byId("memoryForm").reset();
    byId("teamList").replaceChildren();
    byId("teamStatus").textContent = "";
    byId("memoryStatus").textContent = "";
    dirty.clear();
    seen = teamSeen = "";
    byId("mcpForm").reset();
    invalidate();
    note("");
    byId("linkList").replaceChildren();
    byId("linkStatus").textContent = "";
  }

  byId("chatForm").addEventListener("submit", send);
  byId("chatClear").addEventListener("click", clearChat);
  byId("memoryForm").addEventListener("submit", saveMemory);
  for (const [key, id] of Object.entries(MEMORY)) byId(id).addEventListener("input", () => { dirty.add(key); byId("memoryStatus").textContent = ""; });
  byId("linkCopy").addEventListener("click", copyLink);
  byId("mcpForm").addEventListener("submit", test);
  byId("mcpSave").addEventListener("click", save);
  byId("mcpUrl").addEventListener("input", invalidate);

  window.IceMcp = { show(view) { openChat(view === "chat"); if (view === "mcp") { loadConnections(); loadLinks(); } }, reset };
})();
