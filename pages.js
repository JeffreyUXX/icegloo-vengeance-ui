/* Analíticas, Historial, Colaborar y Planes. Datos reales donde existen; lo demás va marcado Demo. */
window.IcePages = (() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const demo = '<em class="demo">Demo</em>';
  const head = (t, s, extra = "") => `<header class="pg-head"><div><h2>${t}</h2><p class="muted">${s}</p></div>${extra}</header>`;
  const card = (t, body, cls = "") => `<section class="pg-card ${cls}"><h3>${t}</h3>${body}</section>`;
  const stat = (t, v, n) => `<div class="pg-card pg-stat"><small>${t}</small><strong>${v}</strong><span>${n}</span></div>`;
  const table = (cols, rows, empty) => rows.length ? `<div class="pg-scroll"><table><thead><tr>${cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : `<p class="muted">${empty}</p>`;
  const face = (v) => `<span class="face">${esc(String(v)[0].toUpperCase())}</span>`;
  const spark = '<svg class="pg-spark" viewBox="0 0 100 30" preserveAspectRatio="none"><polyline points="0,26 14,18 28,22 42,12 56,19 70,7 84,13 100,2"/></svg>';
  const bar = (label, pct) => `<div class="pg-bar"><span>${label}</span><b>${pct}%</b><i style="--w:${pct}%"></i></div>`;
  let token = 0;

  function analytics({ projects }) {
    const line = "0,110 40,92 80,102 120,80 160,100 200,70 240,95 280,60 320,75 360,28 400,8";
    return head("Analíticas &amp; Rendimiento", "Visitas, descargas, uso de IA y actividad de tus proyectos.") +
      `<div class="pg-stats">${stat("Proyectos", projects.length, "En tu cuenta")}${stat("Visitas Store " + demo, "48,290", "+18.4%" + spark)}${stat("Descargas APK " + demo, "3,842", "+12.1%" + spark)}${stat("Consumo IA " + demo, "245K", "tokens" + spark)}</div>
      <div class="pg-cols">${card("Tráfico y descargas " + demo, `<svg class="pg-chart" viewBox="0 0 400 120" preserveAspectRatio="none" role="img" aria-label="Gráfico de ejemplo"><polygon points="0,120 ${line} 400,120"/><polyline points="${line}"/></svg>`)}
      ${card("Uso por proyecto " + demo, '<div class="pg-donut" aria-hidden="true"></div>' + [42, 28, 18, 12].map((n, i) => bar(esc(projects[i]?.name || "Proyecto " + (i + 1)), n)).join("") + "<h3>IA por agente</h3>" + [["Gemini", 54], ["Claude", 32], ["MCP Local", 14]].map((a) => bar(...a)).join(""))}</div>` +
      card("Top proyectos en Store " + demo, table(["Proyecto", "Tipo", "Visitas", "Descargas", "Calificación"], [["IceGloo Landing Page v2.4", "WebApp", "14,200", "—", "★ 4.9"], ["IceGloo Mobile Client v1.2.0", "APK Android", "8,940", "3,120", "★ 4.8"], ["Retro Glacio Arcade", "Juego WebGL", "7,120", "—", "★ 4.7"], ["Cyber Ice Runner", "Juego WebGL", "4,890", "—", "★ 4.6"]], ""), "pg-gap") +
      '<button class="btn pg-gap" type="button" data-export>Exportar reporte (datos demo)</button>';
  }

  async function history({ client, projects }) {
    const names = new Map(projects.map((p) => [p.id, p.name]));
    const { data, error } = await client.from("ice_file_versions").select("id, project_id, path, by_ai, created_at").order("id", { ascending: false }).limit(30);
    const rows = (error ? [] : data || []).filter((r) => r.path);
    const log = rows.slice(0, 10).map((r) => `[icegloo] guardado ${r.path} (${names.get(r.project_id) || "proyecto"})`).join("\n");
    return head("Historial &amp; Despliegues", "Versiones guardadas de tus archivos y estado de publicación.") +
      `<div class="pg-cols even">${card("Historial de versiones", error ? '<p class="muted">No se pudo cargar el historial.</p>' : rows.length ? `<ul class="pg-line">${rows.map((r) => `<li><b>${esc(r.path)}</b> <span class="tag">${r.by_ai ? "IA" : "Manual"}</span><small>${esc(names.get(r.project_id) || "Proyecto")} · ${new Date(r.created_at).toLocaleString("es")}</small></li>`).join("")}</ul>` : '<p class="muted">Todavía no hay versiones guardadas.</p>')}
      ${card("Terminal de despliegue", `<pre class="pg-term">${esc(log || "Sin actividad.")}</pre><div class="pg-actions"><button class="btn" type="button" data-nav="studio">Ver vista previa</button><button class="btn" type="button" data-logs>Descargar logs</button></div><p class="muted">Registro de compilación ${demo}</p><pre class="pg-term">✓ Compiled client successfully\n✓ Verifying Supabase Auth (OK)\n✓ Deploy successful</pre>`)}</div>`;
  }

  async function team({ client, projects, user }) {
    const { data, error } = await client.from("ice_code_members").select("project_id, email");
    const people = new Map([[user.email, []]]);
    for (const row of data || []) (people.get(row.email) || people.set(row.email, []).get(row.email)).push(projects.find((p) => p.id === row.project_id)?.name || "Proyecto");
    const rows = [...people].map(([email, list]) => [`${face(email)} ${esc(email)}`, `<span class="tag">${email === user.email ? "Tú" : "Colaborador"}</span>`, esc(list.join(", ") || "—"), '<button class="pg-link" type="button" data-collab>Editar permisos</button>']);
    return head("Colaborar &amp; Equipo", "Miembros y proyectos compartidos.", '<button class="btn btn--main" data-collab type="button">+ Invitar miembro</button>') +
      card("Miembros del equipo", (error ? '<p class="muted">No se pudieron cargar los miembros.</p>' : "") + table(["Miembro", "Rol / Permiso", "Proyectos", "Acciones"], rows, "")) +
      `<div class="pg-cols even">${card("Sesiones de colaboración", '<p class="muted">Abre una sesión para editar en vivo con tu equipo.</p><button class="btn" data-collab type="button">Unirse a sesión</button>')}
      ${card("Proyectos de equipo", table(["Proyecto", "Tipo"], projects.filter((p) => p.is_team).map((p) => [esc(p.name), '<span class="tag">Team</span>']), "No hay proyectos de equipo."))}</div>`;
  }

  function plans() {
    const list = [["Creador / Solo", "$0", ["1 Workspace personal", "Studio y Store", "IA básica (Gemini)", "5GB de almacenamiento", "Soporte comunitario"]],
      ["Equipo / Agencia", "$39", ["Hasta 10 miembros", "Studio colaborativo", "Chat IA con MCP avanzado", "50GB en la nube", "Soporte prioritario 24/7"]],
      ["Dev / IA Power User", "$89", ["Miembros ilimitados", "Servidores MCP dedicados", "API y SDK de IceGloo", "200GB + CDN", "Soporte dedicado"]]];
    return head("Planes y Facturación", "Precios de ejemplo: los cobros todavía no están activos.", '<div class="pg-seg"><button type="button" data-bill="m">Mensual</button><button type="button" class="on" data-bill="a">Anual (ahorra 20%)</button></div>') +
      `<div class="pg-plans">${list.map(([name, price, items], i) => card(`${name} ${demo}`, `${i === 1 ? '<span class="pg-badge">RECOMENDADO · POPULAR</span>' : ""}<p class="pg-price"><span data-price="${price.slice(1)}">${price}</span><small> / mes</small></p><ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul><button class="btn ${i === 1 ? "btn--main" : ""}" type="button" disabled>Próximamente</button>`, i === 1 ? "best" : "")).join("")}</div>`;
  }

  const PAGES = { analytics, history, team, plans };
  async function show(view, context) {
    const box = byId(view + "View");
    const mine = ++token;
    if (!box || !PAGES[view]) return;
    let html;
    try { html = await PAGES[view](context); } catch { html = '<p class="muted">No se pudo cargar esta pantalla.</p>'; }
    if (mine !== token) return;
    box.innerHTML = html;
    const save = (name, text) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    box.querySelector("[data-export]")?.addEventListener("click", () => save("reporte-demo.csv", [...box.querySelectorAll("table tr")].map((tr) => [...tr.cells].map((c) => '"' + c.textContent + '"').join(",")).join("\n")));
    box.querySelector("[data-logs]")?.addEventListener("click", () => save("historial.log", box.querySelector(".pg-term").textContent));
    for (const b of box.querySelectorAll("[data-nav]")) b.addEventListener("click", () => document.querySelector(`.nav [data-view="${b.dataset.nav}"]`).click());
    for (const b of box.querySelectorAll("[data-bill]")) b.addEventListener("click", () => {
      for (const o of box.querySelectorAll("[data-bill]")) o.classList.toggle("on", o === b);
      for (const p of box.querySelectorAll("[data-price]")) p.textContent = "$" + (b.dataset.bill === "m" ? Math.round(p.dataset.price * 1.25) : p.dataset.price);
    });
    for (const b of box.querySelectorAll("[data-collab]")) b.addEventListener("click", () => byId("collabButton").click());
  }
  function reset() { token++; for (const view of Object.keys(PAGES)) byId(view + "View")?.replaceChildren(); }

  // Encabezado de Biblioteca y Ajustes, con componentes de muestra en Biblioteca.
  byId("settingsView")?.insertAdjacentHTML("afterbegin", head("Ajustes de Perfil", "Configura tu espacio, tus integraciones y tu seguridad."));
  byId("libraryView")?.insertAdjacentHTML("afterbegin", head("Biblioteca de Recursos", "Componentes Vengeance UI, colores y recursos compartidos.") +
    `<h3>Componentes Vengeance UI</h3><div class="pg-lib">${["Liquid Button", "Glow Border Card", "Gooey Text Reveal", "Animated Number"].map((n, i) => `<figure class="pg-card"><div class="pg-demo d${i}">${["Button", "Card", "Texto", "14,820"][i]}</div><figcaption>${n}<small>React</small></figcaption></figure>`).join("")}</div>
     <div class="pg-swatches">${["#0B0D10", "#14171C", "#38BDF8", "#00D2FF", "#1E293B"].map((c) => `<button type="button" style="--c:${c}" data-hex="${c}">${c}</button>`).join("")}</div>`);
  byId("settingsView")?.insertAdjacentHTML("beforeend",
    card("Conectores MCP &amp; IA", '<p class="muted">Agentes, API keys y servidores MCP.</p><button class="btn" type="button" data-go="mcp">Abrir Conectores</button>') +
    card("Seguridad &amp; Supabase Auth", '<p class="muted">Foto, nombre de usuario, correo y clave.</p><button class="btn" type="button" data-go="account">Abrir Cuenta</button>'));
  for (const b of document.querySelectorAll("[data-go]:is(#settingsView *)")) b.addEventListener("click", () => document.querySelector(`.nav [data-view="${b.dataset.go}"]`).click());
  for (const b of document.querySelectorAll("[data-hex]")) b.addEventListener("click", () => navigator.clipboard?.writeText(b.dataset.hex));
  return { show, reset };
})();
