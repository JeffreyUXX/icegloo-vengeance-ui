/* Ajustes de perfil como en la referencia, y tareas/memoria visibles en Studio. */
(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const make = (tag, className, html) => Object.assign(document.createElement(tag), { className, innerHTML: html || "" });
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

  const actions = document.querySelector("#app .apptop-actions");
  if (actions) {
    const menu = make("button", "", "☰ Menú");
    menu.id = "menuTop";
    menu.type = "button";
    menu.onclick = (event) => { event.stopPropagation(); byId("menuButton").click(); };
    actions.prepend(menu);
  }

  const settings = byId("settingsView");
  if (settings) {
    const profile = make("section", "pf", '<span class="pf-face"></span><div><strong></strong><small></small><span class="tag">Sesión de Supabase Auth</span></div><button type="button" class="btn">Cambiar foto</button>');
    profile.querySelector("button").onclick = () => document.querySelector('.nav [data-view="account"]').click();
    const roles = make("div", "roles");
    [["Creador / Solo", "Proyectos personales, Studio y Store"], ["Equipo / Agencia", "Colaboración y proyectos compartidos"], ["Dev / IA Power User", "API keys, MCP y editor avanzado"]].forEach(([name, text], i) => {
      const b = make("button", "role", `<strong>${name}</strong><small>${text}</small>`);
      b.type = "button";
      b.onclick = () => { store.set("icegloo-rol", i); paint(); };
      roles.append(b);
    });
    const glow = make("label", "pf-glow", '<input type="checkbox"> Vengeance UI Micro-glow');
    const check = glow.firstChild;
    check.checked = store.get("icegloo-glow") !== "off";
    check.onchange = () => { store.set("icegloo-glow", check.checked ? "on" : "off"); document.body.classList.toggle("no-glow", !check.checked); };
    document.body.classList.toggle("no-glow", !check.checked);
    const paint = () => {
      const chosen = Number(store.get("icegloo-rol") ?? 1);
      [...roles.children].forEach((b, i) => b.classList.toggle("on", i === chosen));
      const name = byId("userName")?.textContent || "";
      profile.querySelector(".pf-face").textContent = byId("userAvatar")?.textContent || name[0] || "";
      profile.querySelector("strong").textContent = name;
      profile.querySelector("small").textContent = byId("settingsEmail")?.textContent || "";
    };
    settings.querySelector(".pg-head")?.after(profile, roles);
    settings.append(glow);
    new MutationObserver(paint).observe(settings, { attributes: true, attributeFilter: ["hidden"] });
  }

  const studio = byId("studioView"), dock = byId("studioDock"), task = byId("taskBox"), memory = byId("memoryBox");
  if (studio && dock && task && memory) {
    const home = task.parentElement, extra = make("div", "dock-extra");
    dock.after(extra);
    const column = make("div", "dock-column");
    dock.before(column);
    column.append(dock, extra);
    const wide = matchMedia("(min-width: 1100px)");
    const place = () => {
      if (!studio.hidden && wide.matches) { extra.append(task, memory); task.open = true; }
      else if (task.parentElement === extra) home.append(task, memory);
    };
    new MutationObserver(place).observe(studio, { attributes: true, attributeFilter: ["hidden"] });
    wide.addEventListener("change", place);
    place();
  }
})();
