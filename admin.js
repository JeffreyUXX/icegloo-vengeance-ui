/* Panel de administración. Los permisos los comprueba el servidor; esto solo los muestra. */
(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const button = (text, className, action) => {
    const element = node("button", className, text);
    element.type = "button";
    element.addEventListener("click", action);
    return element;
  };
  let client = null;
  let tab = "store";
  let run = 0;

  const say = (text, error = false) => {
    byId("adminStatus").textContent = text;
    byId("adminStatus").classList.toggle("error", error);
  };

  async function api(body) {
    const { data } = await client.auth.getSession();
    let response;
    try {
      response = await fetch(window.ICEGLOO_CONFIG.supabaseUrl + "/functions/v1/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + data.session?.access_token },
        body: JSON.stringify(body)
      });
    } catch { throw new Error("No hay conexión con el servidor."); }
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) throw new Error(result?.error || "El servidor no respondió.");
    return result.result;
  }

  async function act(body, question, done) {
    if (question && !confirm(question)) return;
    say("Un momento…");
    try { await api(body); await load(); overview(); say(done); }
    catch (error) { say(error.message, true); }
  }

  function card(title, detail, ...actions) {
    const element = node("article", "store-card");
    const row = node("div", "row");
    row.append(...actions);
    element.append(node("h3", "", title), node("p", "", detail), row);
    return element;
  }

  const views = {
    store: (rows) => rows.map((item) => card(item.title, `${item.category} · de ${item.owner || "?"}${item.hidden ? " · RETIRADA" : ""}`,
      button(item.hidden ? "Restaurar" : "Retirar", "btn", () => act({ action: "hide", id: item.id, hidden: !item.hidden }, `¿${item.hidden ? "Restaurar" : "Retirar de la Store"} «${item.title}»?`, "Hecho.")),
      button("Borrar", "btn btn--danger", () => act({ action: "delete_item", id: item.id }, `¿Borrar «${item.title}» y sus archivos? No se puede deshacer.`, "Borrada.")))),
    users: (rows) => rows.map((user) => card(user.username || "(sin nombre)", `${user.email}${user.suspended ? " · SUSPENDIDA" : ""}`,
      button("Enviar recuperación", "btn", () => act({ action: "recover", user_id: user.id }, `¿Enviar a ${user.email} un correo para cambiar su clave?`, "Correo enviado.")),
      button("Cambiar correo", "btn", () => {
        const email = prompt(`Correo nuevo para ${user.email}. Comprueba antes que es la misma persona.`)?.trim();
        if (email) act({ action: "change_email", user_id: user.id, email }, `¿Cambiar ${user.email} por ${email}? Quien controle el correo nuevo tendrá la cuenta.`, "Correo cambiado y recuperación enviada.");
      }),
      button("Restablecer perfil", "btn", () => act({ action: "reset_profile", user_id: user.id }, "¿Quitar su nombre y su foto?", "Perfil restablecido.")),
      button(user.suspended ? "Reactivar" : "Suspender", "btn btn--danger", () => act({ action: "suspend", user_id: user.id, suspended: !user.suspended }, `¿${user.suspended ? "Reactivar" : "Suspender"} ${user.email}?`, "Hecho.")))),
    log: (rows) => rows.map((row) => card(`admin${row.slot} · ${row.action}`, `${row.target} · ${new Date(row.created_at).toLocaleString("es")}`)),
  };

  async function load() {
    const current = ++run;
    const shown = tab;
    for (const chip of byId("adminTabs").children) chip.classList.toggle("is-active", chip.dataset.tab === shown);
    byId("adminSearch").hidden = shown === "log";
    byId("adminList").replaceChildren();
    say("Cargando…");
    try {
      const rows = await api({ action: shown, query: byId("adminSearchInput").value });
      if (current !== run) return;
      byId("adminList").replaceChildren(...views[shown](rows));
      say(rows.length ? "" : "Sin resultados.");
    } catch (error) { if (current === run) say(error.message, true); }
  }

  // Contadores y últimos movimientos, con las mismas consultas del panel.
  async function overview() {
    const owner = client;
    const [store, users, log, terminal] = await Promise.all(["store", "users", "log", "terminal"].map((action) => api({ action, query: "" }).catch(() => null)));
    if (client !== owner) return;
    const count = (rows, limit) => !rows ? "—" : rows.length >= limit ? limit + "+" : String(rows.length);
    byId("adminStats").replaceChildren(...[["APKs publicadas", store ? count(store.filter((item) => item.category === "apk"), 100) : "—"], ["Cuentas", count(users, 50)], ["Retiradas", store ? String(store.filter((item) => item.hidden).length) : "—"], ["Comandos Termux", terminal?.rows ? String(terminal.total) : "—"]].map(([label, value]) => {
      const box = node("div", "admin-stat");
      box.append(node("small", "", label), node("strong", "", value));
      return box;
    }));
    byId("adminTermux").replaceChildren(node("h3", "", "Auditoría de comandos Termux"),
      ...(terminal?.rows?.length ? terminal.rows.map((row) => node("p", "", `${new Date(row.created_at).toLocaleString("es")} · ${row.author_name} · ${row.status === "rechazado" ? "✕ rechazado" : row.status}${row.decision ? " · decidido en la web" : ""}`))
        : [node("p", "muted", terminal?.rows ? "Sin comandos todavía." : "Falta desplegar la función admin nueva.")]));
    byId("adminAudit").querySelector("ul").replaceChildren(...(log || []).slice(0, 8).map((row) => {
      const item = node("li", "", `admin${row.slot} · ${row.action} · ${row.target}`);
      item.append(node("small", "", new Date(row.created_at).toLocaleString("es")));
      return item;
    }));
  }

  byId("adminExport").addEventListener("click", async () => {
    const rows = await api({ action: "log", query: "" }).catch(() => null);
    if (!rows) return say("No se pudo descargar el registro.");
    const safe = (value) => '"' + String(value ?? "").replace(/^[=+\-@]/, "'$&").replaceAll('"', '""') + '"';
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([rows.map((r) => [r.created_at, "admin" + r.slot, r.action, r.target].map(safe).join(",")).join("\n")], { type: "text/csv" }));
    link.download = "auditoria.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });

  for (const chip of byId("adminTabs").children) chip.addEventListener("click", () => { tab = chip.dataset.tab; byId("adminSearchInput").value = ""; load(); });
  byId("adminSearch").addEventListener("submit", (event) => { event.preventDefault(); load(); });

  window.IceAdmin = {
    async mount(nextClient, user) {
      client = nextClient;
      const { data } = await client.from("ice_admins").select("slot").eq("user_id", user.id).maybeSingle();
      if (client !== nextClient || !data) return;
      byId("adminNav").hidden = false;
      // Su clave y su correo son fijos.
      byId("emailForm").hidden = byId("passwordForm").hidden = true;
    },
    show(view) { if (view === "admin" && client) { load(); overview(); } },
    reset() {
      run += 1;
      client = null;
      tab = "store";
      byId("adminNav").hidden = true;
      byId("emailForm").hidden = byId("passwordForm").hidden = false;
      byId("adminList").replaceChildren();
      byId("adminStats").replaceChildren();
      byId("adminAudit").querySelector("ul").replaceChildren();
      byId("adminSearch").reset();
      say("");
    }
  };
})();
