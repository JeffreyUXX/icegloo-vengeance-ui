(() => {
  const access = document.getElementById("accessDialog");
  const search = document.getElementById("searchDialog");
  const query = document.getElementById("globalSearch");
  const results = document.getElementById("searchResults");
  const icons = {
    store: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    studio: '<path d="m8 6-5 6 5 6m8-12 5 6-5 6m-3-15-2 18"/>',
    chat: '<path d="M20 11a8 8 0 0 1-8 8H5l1.5-3.5A8 8 0 1 1 20 11Z"/>',
    mcp: '<path d="m8 3 0 5m8-5v5M6 8h12v3a6 6 0 0 1-12 0V8Zm6 9v4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m10 3-.7 2.4-2 .9-2.3-1-2 3.4 1.8 1.7v2.9L3 15l2 3.5 2.3-1 2 .9L10 21h4l.7-2.6 2-.9 2.3 1 2-3.5-1.8-1.6v-2.9L21 8.8l-2-3.5-2.3 1-2-.9L14 3Z"/>'
  };

  document.querySelectorAll(".nav [data-view]").forEach((button) => {
    const icon = icons[button.dataset.view];
    if (!icon) return;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.7");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = icon;
    button.prepend(svg);
  });
  const viewTitle = document.getElementById("viewTitle");
  const workspaceDescription = document.getElementById("workspaceDescription");
  const descriptions = {
    Store: "Explora páginas, juegos y aplicaciones de la comunidad.",
    Studio: "Crea y organiza tus proyectos con Ice Code.",
    Chat: "Conversa con tu equipo y organiza las tareas del proyecto.",
    Conectores: "Administra las herramientas de IA conectadas a tu espacio.",
    Ajustes: "Personaliza tu espacio de trabajo y tu editor."
  };
  new MutationObserver(() => {
    workspaceDescription.textContent = descriptions[viewTitle.textContent] || "";
  }).observe(viewTitle, { childList: true, characterData: true, subtree: true });

  function openAccess(mode) {
    if (!access.open) access.showModal();
    document.querySelector('.auth-tab[data-mode="' + mode + '"]')?.click();
  }
  document.querySelectorAll("[data-open-auth]").forEach((button) => {
    button.addEventListener("click", () => openAccess(button.dataset.openAuth));
  });
  document.querySelector("[data-close-access]").addEventListener("click", () => access.close());
  document.querySelector("[data-close-search]").addEventListener("click", () => search.close());
  for (const dialog of [access, search]) {
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  }

  const previews = {
    store: ["EXPLORAR", "Store", [["▤", "Landing page", "Web · Ejemplo"], ["◈", "Portfolio", "Web · Ejemplo"], ["✳", "Mini juego", "Juego · Ejemplo"]]],
    studio: ["CREAR", "Studio", [["⌘", "index.html", "Archivo HTML"], ["▤", "styles.css", "Hoja de estilos"], ["◈", "Vista previa", "Proyecto de ejemplo"]]],
    chat: ["COLABORAR", "Chat", [["◉", "Equipo", "Conversación de ejemplo"], ["✓", "Tareas", "Pendientes del proyecto"], ["▤", "Memoria", "Resumen del equipo"]]]
  };
  document.querySelectorAll("[data-preview]").forEach((button) => {
    button.addEventListener("click", () => {
      const [label, title, cards] = previews[button.dataset.preview];
      document.querySelectorAll("[data-preview]").forEach((item) => {
        const selected = item === button;
        item.classList.toggle("selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      document.getElementById("previewCrumb").textContent = title;
      document.getElementById("previewTitle").textContent = title;
      document.querySelector(".preview-heading small").textContent = label;
      const container = document.getElementById("previewCards");
      container.replaceChildren(...cards.map(([symbol, name, description], index) => {
        const card = document.createElement("div");
        card.className = "demo-card";
        const art = document.createElement("div");
        art.className = "demo-art " + ["art-one", "art-two", "art-three"][index];
        const mark = document.createElement("span");
        mark.textContent = symbol;
        art.append(mark);
        const heading = document.createElement("strong");
        heading.textContent = name;
        const detail = document.createElement("small");
        detail.textContent = description;
        card.append(art, heading, detail);
        return card;
      }));
    });
  });

  const carouselCards = [...document.querySelectorAll(".carousel-card")];
  let carouselIndex = 0;
  function renderCarousel() {
    carouselCards.forEach((card, index) => {
      const offset = (index - carouselIndex + carouselCards.length) % carouselCards.length;
      const position = ["center", "right", "back", "left"][offset];
      card.dataset.position = position;
      card.setAttribute("aria-hidden", String(position !== "center"));
    });
    document.getElementById("carouselCount").textContent = String(carouselIndex + 1).padStart(2, "0") + " / 04";
  }
  document.querySelectorAll("[data-carousel-step]").forEach((button) => {
    button.addEventListener("click", () => {
      carouselIndex = (carouselIndex + Number(button.dataset.carouselStep) + carouselCards.length) % carouselCards.length;
      renderCarousel();
    });
  });
  renderCarousel();

  const examples = [
    ["Creador", "Creo una página en Studio, reviso la vista previa y anoto los cambios pendientes en el chat del equipo."],
    ["Equipo", "Organizamos los archivos del proyecto y usamos las tareas del chat para repartir el trabajo."],
    ["Desarrollador", "Abro Ice Code, edito los estilos y ejecuto el proyecto para revisar el resultado."]
  ];
  const play = document.getElementById("playExample");
  const voiceStatus = document.getElementById("voiceStatus");
  let exampleIndex = 0;
  let speaking = false;
  function resetVoice() {
    speaking = false;
    play.textContent = "▷ Escuchar";
  }
  document.getElementById("nextExample").addEventListener("click", () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    resetVoice();
    voiceStatus.textContent = "";
    exampleIndex = (exampleIndex + 1) % examples.length;
    document.getElementById("workflowQuote").textContent = "“" + examples[exampleIndex][1] + "”";
    document.getElementById("workflowCredit").textContent = "Escenario ilustrativo · " + examples[exampleIndex][0];
  });
  play.addEventListener("click", () => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      voiceStatus.textContent = "La lectura en voz alta no está disponible en este navegador.";
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      resetVoice();
      return;
    }
    const speech = new SpeechSynthesisUtterance(examples[exampleIndex][1]);
    speech.lang = "es";
    speech.onend = resetVoice;
    speech.onerror = () => {
      resetVoice();
      voiceStatus.textContent = "No se pudo reproducir la voz del sistema.";
    };
    voiceStatus.textContent = "Lectura con voz del sistema.";
    speaking = true;
    play.textContent = "■ Detener";
    window.speechSynthesis.speak(speech);
  });

  const publicItems = [
    ["Cómo funciona", "#como-funciona"], ["Por qué IceGloo", "#por-que"], ["Planes", "#planes"]
  ];
  const workspaceItems = [
    ["Store", "store"], ["Studio", "studio"], ["Chat", "chat"], ["Conectores", "mcp"], ["Ajustes", "settings"]
  ];
  function renderSearch() {
    const workspace = document.body.classList.contains("workspace-active");
    const term = query.value.trim().toLocaleLowerCase("es");
    const items = (workspace ? workspaceItems : publicItems).filter(([label]) => label.toLocaleLowerCase("es").includes(term));
    results.replaceChildren();
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "No hay secciones que coincidan.";
      results.append(empty);
    }
    items.forEach(([label, target]) => {
      const item = document.createElement("button");
      item.type = "button";
      item.textContent = label;
      item.addEventListener("click", () => {
        search.close();
        if (workspace) document.querySelector('.nav [data-view="' + target + '"]')?.click();
        else window.location.hash = target;
      });
      results.append(item);
    });
  }
  function openSearch() {
    if (access.open || search.open) return;
    query.value = "";
    renderSearch();
    search.showModal();
    query.focus();
  }
  document.querySelectorAll("[data-search-open]").forEach((button) => button.addEventListener("click", openSearch));
  query.addEventListener("input", renderSearch);
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openSearch();
    }
  });
  new MutationObserver(() => {
    if (document.body.classList.contains("workspace-active")) {
      if (access.open) access.close();
      if (search.open) search.close();
    }
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  const recoveryParams = new URLSearchParams(location.search);
  const recoveryHash = new URLSearchParams(location.hash.slice(1));
  if (recoveryParams.get("type") === "recovery" || recoveryHash.get("type") === "recovery") {
    access.showModal();
  }
})();
