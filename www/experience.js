(() => {
  const byId = (id) => document.getElementById(id);
  const tools = [
    { name: "Studio", icon: "⌘", label: "CREAR", description: "Edita archivos, organiza proyectos y revisa una vista previa desde Ice Code.", steps: ["Abre Studio y elige un proyecto.", "Edita los archivos desde el explorador.", "Pulsa Ejecutar para revisar la vista previa."], sample: ["index.html", "styles.css", "app.js"] },
    { name: "Store", icon: "▦", label: "EXPLORAR", description: "Descubre páginas, juegos y aplicaciones de la comunidad y consulta tus publicaciones.", steps: ["Abre Store desde el menú lateral.", "Elige una categoría o busca un proyecto.", "Abre una publicación para conocerla."], sample: ["Página web", "Juego", "Aplicación"] },
    { name: "Chat", icon: "◉", label: "COLABORAR", description: "Reúne conversaciones, tareas y memoria de trabajo de cada proyecto.", steps: ["Abre Chat y elige un proyecto.", "Escribe al equipo desde el campo de mensaje.", "Consulta tareas y memoria en las opciones del chat."], sample: ["Mensaje del equipo", "Tareas", "Memoria"] },
    { name: "Conectores", icon: "⌁", label: "CONECTAR", description: "Consulta las conexiones y las herramientas de IA disponibles en tu espacio.", steps: ["Abre Conectores en el menú lateral.", "Consulta las conexiones disponibles.", "Revisa las opciones de IA por proyecto."], sample: ["Herramientas", "Agentes", "Conexiones"] }
  ];
  let selected = 0;
  const tabs = document.querySelector(".tool-tabs");
  function renderTool(index) {
    selected = index;
    const tool = tools[index];
    [...tabs.children].forEach((button, i) => {
      button.classList.toggle("selected", i === index);
      button.setAttribute("aria-pressed", String(i === index));
    });
    byId("toolLabel").textContent = tool.label + " / 0" + (index + 1);
    byId("toolTitle").textContent = tool.name;
    byId("toolDescription").textContent = tool.description;
    const visual = document.querySelector(".tool-window-body");
    const rows = tool.sample.map((name, i) => {
      const row = document.createElement("div");
      row.className = "tool-sample";
      row.textContent = ["◈", "▤", "●"][i] + "  " + name;
      return row;
    });
    visual.replaceChildren(...rows);
    visual.dataset.tool = tool.name.toLowerCase();
  }
  tools.forEach((tool, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = tool.icon + "  " + tool.name;
    button.addEventListener("click", () => renderTool(index));
    tabs.append(button);
  });
  renderTool(0);

  const guide = document.createElement("dialog");
  guide.className = "experience-dialog";
  guide.innerHTML = '<button type="button" class="dialog-close" aria-label="Cerrar guía">×</button><span class="section-label">GUÍA DE USO</span><h2></h2><p></p><ol></ol>';
  document.body.append(guide);
  guide.querySelector("button").addEventListener("click", () => guide.close());
  byId("toolGuide").addEventListener("click", () => {
    const tool = tools[selected];
    guide.querySelector("h2").textContent = tool.name;
    guide.querySelector("p").textContent = tool.description;
    guide.querySelector("ol").replaceChildren(...tool.steps.map((step) => {
      const li = document.createElement("li");
      li.textContent = step;
      return li;
    }));
    guide.showModal();
  });

  const docs = [
    { title: "Primeros pasos", category: "Introducción", intro: "Conoce las áreas principales de tu espacio de trabajo.", sections: [["Tu espacio", "El menú lateral reúne Store, Studio, Chat y Conectores."], ["Empezar", "Abre Studio para trabajar en un proyecto o visita Store para explorar publicaciones."]] },
    ...tools.map((tool) => ({ title: tool.name, category: "Herramientas", intro: tool.description, sections: [["Cómo empezar", tool.steps.join(" ")], ["Consejo", "Usa la búsqueda del menú superior para encontrar otras secciones del espacio."]] })),
    { title: "Archivos en Studio", category: "Studio", intro: "Organiza los archivos de cada proyecto desde el explorador.", sections: [["Explorador", "Abre un archivo para editarlo en una pestaña. Usa los controles del explorador para añadir, importar o renombrar archivos."], ["Vista previa", "Selecciona el archivo principal del proyecto y pulsa Ejecutar para revisar el resultado."]] },
    { title: "Historial de proyectos", category: "Studio", intro: "Consulta las versiones guardadas de un proyecto.", sections: [["Abrir el historial", "En Studio, abre Historial desde el panel inferior del editor."], ["Revisar cambios", "Consulta las entradas disponibles para identificar versiones anteriores del proyecto."]] },
    { title: "Equipo y tareas", category: "Colaboración", intro: "Organiza el trabajo compartido alrededor de un proyecto.", sections: [["Proyecto de equipo", "Desde Studio, usa las opciones del proyecto para crear una copia de equipo o abrir la colaboración."], ["Tareas y memoria", "En el panel de Chat encontrarás las tareas y los campos de memoria del equipo."]] },
    { title: "Publicar en Store", category: "Store", intro: "Prepara una publicación desde Studio.", sections: [["Preparar", "Abre el proyecto que quieres compartir y pulsa Publicar."], ["Datos de publicación", "Completa el nombre, la descripción, el tipo y la versión. Las publicaciones aparecen en Store."]] },
    { title: "Planes de demostración", category: "Cuenta", intro: "Compara los precios mensuales y anuales de ejemplo.", sections: [["Precios", "Inicio es gratuito. Creator cuesta $12 al mes y Team $29 al mes en esta demostración."], ["Anual", "La opción anual aplica un 20% de descuento. Las elecciones de ejemplo no generan cobros."]] }
  ];
  const browser = byId("docsBrowser");
  browser.innerHTML = '<aside class="docs-sidebar"><strong>Biblioteca</strong><input type="search" placeholder="Buscar artículos…" aria-label="Buscar artículos"><div class="docs-list"></div></aside><article class="docs-article"></article><nav class="docs-outline" aria-label="En este artículo"></nav>';
  const docsSearch = browser.querySelector("input");
  const docsList = browser.querySelector(".docs-list");
  const article = browser.querySelector(".docs-article");
  const outline = browser.querySelector(".docs-outline");
  let currentDoc = 0;
  function renderDocs() {
    const term = docsSearch.value.toLocaleLowerCase("es").trim();
    docsList.replaceChildren();
    docs.forEach((doc, index) => {
      if (!(doc.title + " " + doc.category + " " + doc.intro).toLocaleLowerCase("es").includes(term)) return;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = doc.title;
      button.classList.toggle("selected", index === currentDoc);
      button.setAttribute("aria-current", index === currentDoc ? "page" : "false");
      button.addEventListener("click", () => { currentDoc = index; renderDocs(); });
      docsList.append(button);
    });
    if (!docsList.children.length) docsList.textContent = "No hay artículos que coincidan.";
    const doc = docs[currentDoc];
    article.replaceChildren();
    const label = document.createElement("span");
    label.className = "section-label";
    label.textContent = doc.category;
    const heading = document.createElement("h2");
    heading.textContent = doc.title;
    const intro = document.createElement("p");
    intro.textContent = doc.intro;
    article.append(label, heading, intro);
    outline.replaceChildren();
    const caption = document.createElement("small");
    caption.textContent = "EN ESTA PÁGINA";
    outline.append(caption);
    doc.sections.forEach(([title, body], index) => {
      const section = document.createElement("section");
      section.id = "doc-section-" + index;
      const h = document.createElement("h3");
      h.textContent = title;
      const p = document.createElement("p");
      p.textContent = body;
      section.append(h, p);
      article.append(section);
      const link = document.createElement("a");
      link.href = "#" + section.id;
      link.textContent = title;
      outline.append(link);
    });
  }
  docsSearch.addEventListener("input", renderDocs);
  renderDocs();

  const welcome = byId("welcomeDialog");
  byId("welcomePlans").addEventListener("click", () => {
    welcome.close();
    document.querySelector('.nav [data-view="plans"]').click();
  });
  byId("welcomeStart").addEventListener("click", () => welcome.close());
  new MutationObserver(() => {
    if (!document.body.classList.contains("workspace-active")) return;
    const identity = byId("settingsEmail").textContent.trim();
    if (!identity) return;
    const key = "icegloo-welcome-seen:" + identity;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch { return; }
    requestAnimationFrame(() => {
      if (document.body.classList.contains("workspace-active") && !welcome.open) welcome.showModal();
    });
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  const userButton = byId("userButton");
  const profile = document.createElement("div");
  profile.className = "profile-menu";
  profile.hidden = true;
  profile.innerHTML = '<div class="profile-heading"><strong>Tu cuenta</strong><span class="profile-email"></span></div><button type="button" data-profile="settings">⚙ &nbsp; Ajustes</button><button type="button" disabled>◇ &nbsp; Seguridad <small>No disponible</small></button><div class="profile-themes" role="group" aria-label="Tema"><button type="button" data-theme-choice="light">☼ Claro</button><button type="button" data-theme-choice="auto">◐ Auto</button><button type="button" data-theme-choice="dark">☾ Oscuro</button></div><button type="button" data-profile="signout">↪ &nbsp; Cerrar sesión</button>';
  userButton.parentElement.append(profile);
  userButton.setAttribute("aria-expanded", "false");
  function closeProfile() {
    profile.hidden = true;
    userButton.setAttribute("aria-expanded", "false");
  }
  function syncThemes() {
    const choice = byId("themeSelect").value;
    profile.querySelectorAll("[data-theme-choice]").forEach((button) => {
      const active = button.dataset.themeChoice === choice;
      button.classList.toggle("selected", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }
  userButton.addEventListener("click", (event) => {
    event.stopImmediatePropagation();
    if (!profile.hidden) { closeProfile(); return; }
    profile.querySelector(".profile-email").textContent = byId("settingsEmail").textContent;
    syncThemes();
    profile.hidden = false;
    userButton.setAttribute("aria-expanded", "true");
  }, true);
  profile.querySelector('[data-profile="settings"]').addEventListener("click", () => {
    closeProfile();
    document.querySelector('.nav [data-view="settings"]').click();
  });
  profile.querySelector('[data-profile="signout"]').addEventListener("click", () => {
    closeProfile();
    byId("signOutButton").click();
  });
  profile.querySelectorAll("[data-theme-choice]").forEach((button) => button.addEventListener("click", () => {
    byId("themeSelect").value = button.dataset.themeChoice;
    byId("themeSelect").dispatchEvent(new Event("change"));
    syncThemes();
  }));
  byId("themeSelect").addEventListener("change", syncThemes);
  document.addEventListener("click", (event) => {
    if (!profile.contains(event.target) && !userButton.contains(event.target)) closeProfile();
  });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeProfile(); });

  const icon = (name) => {
    const span = document.createElement("span");
    span.className = "vui-icon";
    span.dataset.vuiIcon = name;
    span.setAttribute("aria-hidden", "true");
    return span;
  };
  const nav = document.querySelector(".nav");
  nav.querySelectorAll("[data-view]").forEach((button) => {
    button.querySelector("svg")?.remove();
    const label = document.createElement("span");
    label.className = "nav-label";
    label.textContent = button.textContent.trim();
    button.replaceChildren(icon(button.dataset.view), label);
    button.setAttribute("aria-label", label.textContent);
    button.title = label.textContent;
  });
  const collab = byId("collabButton");
  const collabLabel = document.createElement("span");
  collabLabel.className = "nav-label";
  collabLabel.textContent = "Colaborar";
  collab.replaceChildren(icon("chat"), collabLabel);
  collab.setAttribute("aria-label", "Colaborar");
  collab.title = "Colaborar";
  const collapse = document.createElement("button");
  collapse.type = "button";
  collapse.className = "sidebar-toggle";
  collapse.append(icon("sidebar"));
  document.querySelector(".apptop-brand").prepend(collapse);
  function setCollapsed(value) {
    document.body.classList.toggle("sidebar-collapsed", value);
    collapse.setAttribute("aria-label", value ? "Expandir barra lateral" : "Plegar barra lateral");
    collapse.setAttribute("aria-expanded", String(!value));
    collapse.title = value ? "Expandir barra lateral" : "Plegar barra lateral";
    try { localStorage.setItem("icegloo-sidebar-collapsed", value ? "1" : "0"); } catch {}
  }
  let collapsed = false;
  try { collapsed = localStorage.getItem("icegloo-sidebar-collapsed") === "1"; } catch {}
  setCollapsed(collapsed);
  collapse.addEventListener("click", () => setCollapsed(!document.body.classList.contains("sidebar-collapsed")));
  [...tabs.children].forEach((button, index) => {
    const label = document.createElement("span");
    label.textContent = tools[index].name;
    button.replaceChildren(icon(["studio", "store", "chat", "mcp"][index]), label);
  });
  profile.querySelectorAll("[data-theme-choice]").forEach((button) => {
    const choice = button.dataset.themeChoice;
    button.textContent = choice === "light" ? "Claro" : choice === "auto" ? "Auto" : "Oscuro";
    button.prepend(icon(choice));
  });
  profile.querySelector('[data-profile="settings"]').prepend(icon("settings"));
  profile.querySelector('[data-profile="signout"]').prepend(icon("signout"));
  const footerSocial = document.querySelector(".footer-social");
  footerSocial.replaceChildren(icon("github"), document.createTextNode("GitHub"));
  window.dispatchEvent(new Event("icegloo:icons"));


  const mobileSearch = document.createElement("button");
  mobileSearch.type = "button";
  mobileSearch.className = "mobile-workspace-search";
  mobileSearch.dataset.searchOpen = "";
  mobileSearch.setAttribute("aria-label", "Buscar en IceGloo");
  mobileSearch.append(icon("search"));
  userButton.before(mobileSearch);
  const send = byId("chatSend");
  send.replaceChildren(icon("send"));
  send.setAttribute("aria-label", "Enviar mensaje");
  send.title = "Enviar mensaje";
  byId("mentionButton").replaceChildren(icon("mention"));
  window.dispatchEvent(new Event("icegloo:icons"));
  const composer = byId("chatInput");
  function sizeComposer() {
    composer.style.height = "auto";
    composer.style.height = Math.min(composer.scrollHeight, 180) + "px";
  }
  composer.addEventListener("input", sizeComposer);
  byId("chatForm").addEventListener("submit", () => requestAnimationFrame(sizeComposer));
})();
