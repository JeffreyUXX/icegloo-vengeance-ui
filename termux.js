/* Terminal Termux: comandos reales, con aprobación desde la web. */
window.IceTermux = (() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const node = (tag, className, text) => Object.assign(document.createElement(tag), { className: className || "", textContent: text || "" });
  let client = null, projects = [], timer = null, turn = 0, note = "";

  async function load() {
    const view = byId("termuxView"), mine = ++turn;
    clearTimeout(timer);
    if (!client || view.hidden) return;
    const [s, c] = await Promise.all([
      client.from("terminal_sessions").select("project_id, seen_at").order("seen_at", { ascending: false }).limit(1),
      client.from("terminal_commands").select("*").order("id", { ascending: false }).limit(25)
    ]).catch(() => [{ error: true }, { error: true }]);
    if (mine !== turn) return;
    const session = s.data?.[0], rows = c.data || [];
    const live = session && Date.now() - Date.parse(session.seen_at) < 30000;
    const name = projects.find((p) => p.id === session?.project_id)?.name;
    const head = node("header", "tx-head");
    head.append(node("h2", "", "Termux Terminal Bridge"), node("p", live ? "tx-on" : "tx-off", live ? `● Conectado${name ? " · " + name : ""}` : "○ Sin terminal abierta"));
    const parts = [head];
    if (s.error || c.error) parts.push(node("p", "tx-off", "No se pudo consultar la terminal."));
    if (note) parts.push(node("p", "tx-off", note));
    const waiting = rows.filter((r) => r.status === "pendiente" && Date.now() - Date.parse(r.created_at) < 600000);
    for (const row of waiting) {
      const card = node("article", "tx-ask");
      card.append(node("strong", "tx-warn", "⚠ SOLICITUD DE IA (aprobación requerida)"), node("p", "", `${row.author_name} solicita ejecutar:`), node("pre", "tx-cmd", "$ " + row.command));
      if (row.decision) card.append(node("p", "muted", row.decision === "aprobado" ? "Aprobado. La terminal lo ejecuta si se abrió con --web." : "Rechazado."));
      else {
        const actions = node("div", "tx-row");
        for (const [label, ok, style] of [["✓ Aprobar y Ejecutar", true, "btn btn--main"], ["✕ Rechazar", false, "btn"]]) {
          const button = node("button", style, label);
          button.type = "button";
          button.onclick = async () => {
            actions.querySelectorAll("button").forEach((b) => (b.disabled = true));
            const { error } = await client.rpc("terminal_decide", { p_id: row.id, p_ok: ok });
            note = error ? "No se pudo enviar la decisión. Puede faltar aplicar la migración en Supabase, o el comando ya caducó." : "";
            load();
          };
          actions.append(button);
        }
        card.append(actions);
      }
      parts.push(card);
    }
    const log = rows.filter((r) => r.status !== "pendiente").slice(0, 10).reverse()
      .map((r) => `$ ${r.command}\n${r.status === "rechazado" ? "✕ rechazado" : r.status === "caducado" ? "⌛ caducado" : (r.output || r.status)}`).join("\n\n");
    parts.push(node("pre", "tx-screen", log || "$ icegloo terminal --web\n_"));
    const chips = node("div", "tx-row");
    for (const command of ["pkg install nodejs-lts", "icegloo login", "icegloo terminal --web", "termux-setup-storage"]) {
      const chip = node("button", "tx-chip", command);
      chip.type = "button";
      chip.title = "Copiar";
      chip.onclick = () => navigator.clipboard?.writeText(command).then(() => { chip.textContent = "Copiado"; });
      chips.append(chip);
    }
    parts.push(chips, node("p", "muted", "Con --web puedes aprobar desde esta pantalla. Sin --web, solo desde el teclado de Termux."));
    view.replaceChildren(...parts);
    timer = setTimeout(load, 4000);
  }

  function show(view, context) {
    client = context.client;
    projects = context.projects;
    turn++;
    clearTimeout(timer);
    if (view === "termux") load();
  }
  function reset() { turn++; clearTimeout(timer); client = null; note = ""; byId("termuxView")?.replaceChildren(); }
  return { show, reset };
})();
