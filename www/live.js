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
  function update(value) {
    if (value) app = value;
    clearTimeout(timer);
    timer = setTimeout(render, 900);
  }
  byId("liveReload")?.addEventListener("click", () => render(true));
  wide.addEventListener("change", () => update());
  function reset() { clearTimeout(timer); app = null; last = ""; if (byId("liveBox")) window.IceSandbox.stop(byId("liveBox")); }
  return { update, reset };
})();
