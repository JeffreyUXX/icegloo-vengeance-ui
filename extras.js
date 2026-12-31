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
