/* Store: publicar, despublicar, descargar APK y abrir páginas publicadas. */
(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const LABELS = { web: "Página", juego: "Juego", apk: "APK" };
  let items = [];
  let draft = null;

  const client = () => window.iceClient;
  const fileUrl = (path) => client().storage.from("store").getPublicUrl(path).data.publicUrl;
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const button = (text, className, action) => {
    const node = element("button", className, text);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  };

  async function load() {
    if (!client()) return;
    byId("storeStatus").textContent = "Cargando…";
    const { data, error } = await client().from("store_list").select("*").order("created_at", { ascending: false }).limit(200);
    if (error) { byId("storeStatus").textContent = "No se pudo cargar la Store."; return; }
    items = data;
    render();
  }

  function render() {
    const query = byId("storeSearch").value.trim().toLowerCase();
    const filter = byId("storeFilter").value;
    const me = window.IceCode?.user?.id;
    const shown = items.filter((item) =>
      (filter === "all" || (filter === "mine" ? item.owner_id === me : item.category === filter)) &&
      (item.title + " " + item.description).toLowerCase().includes(query));
    byId("storeStatus").textContent = shown.length ? "" : "Aún no hay publicaciones aquí.";
    byId("storeList").replaceChildren(...shown.map((item) => {
      const card = element("article", "store-card");
      card.append(element("span", "tag", LABELS[item.category] || item.category), element("h3", "", item.title));
      if (item.description) card.append(element("p", "", item.description));
      card.append(element("small", "", `★ ${item.rating} (${item.votes}) · ${item.downloads} usos`));
      const actions = element("div", "row");
      actions.append(button(item.category === "apk" ? "Descargar" : "Abrir", "btn btn--main", () => use(item)));
      if (item.category !== "apk") actions.append(button("Compartir", "btn", () => share(item)));
      const stars = element("select", "input");
      stars.setAttribute("aria-label", "Calificar " + item.title);
      stars.add(new Option("Calificar", ""));
      for (let n = 5; n >= 1; n -= 1) stars.add(new Option("★".repeat(n), n));
      stars.addEventListener("change", () => rate(item, Number(stars.value)));
      actions.append(stars);
      if (item.owner_id === me) actions.append(button("Despublicar", "btn btn--danger", () => unpublish(item)));
      card.append(actions);
      return card;
    }));
  }

  async function rate(item, stars) {
    if (!stars) return;
    const { error } = await client().from("store_ratings").upsert({ item_id: item.id, user_id: window.IceCode.user.id, stars });
    if (error) byId("storeStatus").textContent = "No se pudo calificar."; else load();
  }

  async function share(item) {
    const url = new URL(location.href);
    url.search = "";
    url.hash = "app=" + item.id;
    try {
      await navigator.clipboard.writeText(url.href);
      byId("storeStatus").textContent = "Enlace copiado.";
    } catch { prompt("Copia el enlace", url.href); }
  }

  function use(item) {
    client().rpc("store_download", { p_id: item.id }).then(() => {});
    if (item.category === "apk") {
      const link = element("a");
      link.href = fileUrl(item.files[0].path) + "?download=" + encodeURIComponent(item.files[0].name);
      link.click();
      return;
    }
    play(item);
  }

  async function play(item) {
    byId("player").hidden = false;
    byId("playerTitle").textContent = item.title;
    byId("playerStatus").textContent = "Abriendo…";
    try {
      const files = Object.fromEntries(await Promise.all(item.files.map(async ({ name, path }) => {
        const response = await fetch(fileUrl(path));
        if (!response.ok) throw new Error(name);
        return [name, await response.text()];
      })));
      if (byId("player").hidden) return;
      byId("playerStatus").textContent = "";
      window.IceSandbox.run(byId("playerHost"), {
        id: item.id, files, entry: item.main_file || item.files[0].name,
        onError: (message) => { byId("playerStatus").textContent = message; }
      });
    } catch {
      byId("playerStatus").textContent = "No se pudieron descargar los archivos.";
    }
  }

  async function openFromHash() {
    const id = /^#app=([0-9a-f-]{36})$/i.exec(location.hash)?.[1];
    if (!id || !client()) return;
    const { data } = await client().from("store_items").select("*").eq("id", id).maybeSingle();
    if (data && data.category !== "apk") use(data);
  }

  function closePlayer() {
    window.IceSandbox.stop(byId("playerHost"));
    byId("player").hidden = true;
    if (location.hash.startsWith("#app=")) history.replaceState(null, "", location.pathname + location.search);
  }

  // Con proyecto publica una página; sin proyecto publica un archivo .apk.
  async function publishDialog({ project = null, entry = null } = {}) {
    draft = { project, entry, existing: null };
    byId("publishForm").reset();
    byId("publishError").textContent = "";
    byId("publishTitle").textContent = project ? "Publicar página" : "Publicar APK";
    byId("apkField").hidden = Boolean(project);
    byId("publishCategory").closest("label").hidden = !project;
    byId("publishName").value = project ? project.name.slice(0, 60) : "";
    byId("unpublishButton").hidden = true;
    byId("publishDialog").hidden = false;
    if (!project) return;
    const current = draft;
    const { data } = await client().from("store_items").select("*").eq("project_id", project.id).maybeSingle();
    if (!data || current !== draft) return;
    draft.existing = data;
    byId("publishTitle").textContent = "Actualizar publicación";
    byId("publishName").value = data.title;
    byId("publishDescription").value = data.description;
    byId("publishCategory").value = data.category;
    byId("unpublishButton").hidden = false;
  }

  async function submit(event) {
    event.preventDefault();
    const { project, entry, existing } = draft;
    const title = byId("publishName").value.trim();
    const apk = byId("apkInput").files[0];
    const fail = (text) => { byId("publishError").textContent = text; };
    if (!title) return fail("Escribe un nombre.");
    if (!project && !/\.apk$/i.test(apk?.name || "")) return fail("Elige un archivo .apk.");
    if (apk && apk.size > 50 * 1024 * 1024) return fail("El APK pasa de 50 MB.");

    byId("publishSubmit").disabled = true;
    fail("Subiendo…");
    const folder = `${window.IceCode.user.id}/${crypto.randomUUID()}`;
    const uploaded = [];
    try {
      // La ruta usa un número para admitir cualquier nombre; el nombre real queda en la base.
      const sources = project
        ? [[entry, project.files[entry]], ...Object.entries(project.files).filter(([name]) => name !== entry)]
        : [[apk.name, apk]];
      for (const [index, [name, content]] of sources.entries()) {
        const path = `${folder}/${index}${project ? "" : ".apk"}`;
        const body = project ? new Blob([content], { type: "text/plain;charset=utf-8" }) : content;
        const options = project ? {} : { contentType: "application/vnd.android.package-archive" };
        const { error } = await client().storage.from("store").upload(path, body, options);
        if (error) throw error;
        uploaded.push({ name, path });
      }
      const row = {
        title, description: byId("publishDescription").value.trim(),
        category: project ? byId("publishCategory").value : "apk",
        files: uploaded, main_file: project ? entry : null, project_id: project?.id ?? null
      };
      const query = existing
        ? client().from("store_items").update(row).eq("id", existing.id)
        : client().from("store_items").insert(row);
      const { error } = await query.select("id").single();
      if (error) throw error;
      if (existing) await client().storage.from("store").remove(existing.files.map((file) => file.path));
      byId("publishDialog").hidden = true;
      document.querySelector('[data-view="store"]').click();
    } catch (error) {
      if (uploaded.length) await client().storage.from("store").remove(uploaded.map((file) => file.path));
      fail("No se pudo publicar: " + (error.message || "revisa la conexión"));
    } finally {
      byId("publishSubmit").disabled = false;
    }
  }

  async function unpublish(item) {
    if (!confirm(`¿Quitar "${item.title}" de la Store?`)) return;
    const { error } = await client().from("store_items").delete().eq("id", item.id);
    if (error) { byId("storeStatus").textContent = "No se pudo despublicar."; return; }
    await client().storage.from("store").remove(item.files.map((file) => file.path));
    byId("publishDialog").hidden = true;
    load();
  }

  byId("storeSearch").addEventListener("input", render);
  byId("storeFilter").addEventListener("change", render);
  byId("uploadApkButton").addEventListener("click", () => publishDialog());
  byId("publishForm").addEventListener("submit", submit);
  byId("cancelPublishButton").addEventListener("click", () => { byId("publishDialog").hidden = true; });
  byId("unpublishButton").addEventListener("click", () => unpublish(draft.existing));
  byId("closePlayerButton").addEventListener("click", closePlayer);
  window.addEventListener("hashchange", openFromHash);

  window.IceStore = { load, publishDialog, openFromHash };
})();
