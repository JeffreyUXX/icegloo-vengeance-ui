/* Vista previa en vivo del Studio: usa el mismo iframe aislado que "Ejecutar". */
window.IceLive = (() => {
  "use strict";
  let app = null, last = "", timer = null;
  const byId = (id) => document.getElementById(id);
  const wide = window.matchMedia("(min-width: 1100px)");
  function render(force) {
    const box = byId("liveBox");
    if (!app || !box || !wide.matches || byId("studioView").hidden) return;
    const next = JSON.stringify([app.id, app.entry, app.files]);
    if (!force && next === last) return;
    last = next;
    window.IceSandbox.run(box, { ...app, files: { ...app.files } });
  }
  async function terminal(client, projectId) {
    const { data } = await client.from("terminal_commands").select("command, output, status").eq("project_id", projectId).order("id", { ascending: false }).limit(4);
    byId("stTerm").textContent = data?.length ? data.reverse().map((r) => "$ " + r.command + "\n" + (r.status === "terminado" ? (r.output || "").slice(-300) : r.status)).join("\n") : "Sin actividad.";
  }
  byId("stTermOpen")?.addEventListener("click", () => document.querySelector('.nav [data-view="termux"]').click());
  function update(value) {
    if (value) app = value;
    clearTimeout(timer);
    timer = setTimeout(render, 900);
  }
  byId("liveReload")?.addEventListener("click", () => render(true));
  wide.addEventListener("change", () => update());
  function reset() { clearTimeout(timer); app = null; last = ""; if (byId("stTerm")) byId("stTerm").textContent = "Sin actividad."; if (byId("liveBox")) window.IceSandbox.stop(byId("liveBox")); }
  return { update, reset, terminal };
})();
