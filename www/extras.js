/* Conectores: encabezado y tarjetas de proveedor, sacadas del selector real. */
(() => {
  "use strict";
  const view = document.getElementById("mcpView");
  const select = document.getElementById("agentProvider");
  const link = document.getElementById("linkBox");
  if (!view || !select || !link) return;
  const make = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text || "" });
  const head = make("header", "con-head con-wide");
  head.append(make("h2", "", "Conectores & IA"), make("p", "muted", "Conecta Model Context Protocol (MCP) y proveedores de Inteligencia Artificial a tu entorno de desarrollo."));
  const grid = make("div", "providers con-wide");
  for (const option of select.options) {
    const card = make("button", "provider");
    card.type = "button";
    card.append(make("strong", "", option.textContent), make("span", "", "Configurar API Key"));
    card.addEventListener("click", () => {
      select.value = option.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      for (let node = select.closest("details"); node; node = node.parentElement.closest("details")) node.open = true;
      document.getElementById("agentBox").scrollIntoView({ behavior: "smooth" });
      document.getElementById("agentKey").focus({ preventScroll: true });
    });
    grid.append(card);
  }
  link.append(make("div", "glow-conic"));
  view.prepend(head, link, grid);
})();

/* Encabezados de las pantallas nuevas y terminal dentro de Novedades. */
(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const make = (tag, text, className) => Object.assign(document.createElement(tag), { textContent: text || "", className: className || "" });
  const HEADS = {
    newsView: ["Novedades & Termux Terminal", "Las últimas actualizaciones de IceGloo y la conexión con tu terminal."],
    accountView: ["Cuenta & Seguridad", "Gestiona tu perfil, tu correo y tu clave."],
    adminView: ["Consola de Administración v2.5", "Moderación de la Store, cuentas y registro de auditoría."],
    groupsView: ["Espacios Compartidos", "Grupos con proyectos, miembros y chat."]
  };
  for (const [id, [title, text]] of Object.entries(HEADS)) {
    const head = make("header", "", "page-head");
    head.append(make("h2", title), make("p", text, "muted"));
    byId(id)?.prepend(head);
  }
  const news = byId("newsView"), term = byId("termBox"), home = byId("mcpView");
  if (!news || !term || !home) return;
  const place = () => {
    if (!news.hidden) news.append(term);
    else if (!home.hidden && term.parentElement !== home) home.insertBefore(term, byId("agentBox"));
  };
  for (const view of [news, home]) new MutationObserver(place).observe(view, { attributes: true, attributeFilter: ["hidden"] });
  place();
})();
