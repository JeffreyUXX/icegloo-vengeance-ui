import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { AnimatedNumber } from "./components/animated-number";
import { GlowBorderCard } from "./components/glow-border-card";

const ago = (d: string) => {
  const m = Math.max(1, Math.round((Date.now() - Date.parse(d)) / 60000));
  return m < 60 ? `Hace ${m}m` : m < 1440 ? `Hace ${Math.round(m / 60)}h` : `Hace ${Math.round(m / 1440)}d`;
};
const go = (v: string) => document.querySelector<HTMLButtonElement>(`.nav [data-view="${v}"]`)?.click();
const click = (id: string) => document.getElementById(id)?.click();
const Demo = () => <em className="demo">Demo</em>;

function Stat({ label, value, text, note, demo }: any) {
  return (
    <GlowBorderCard width="100%" height="116px" aspectRatio="auto" borderWidth="2px" blurAmount="6px" inset="-1px"
      animationDuration={6} gradientColors={["#38bdf8", "#0b4f6c", "#14171c", "#14171c", "#38bdf8"]} className="stat">
      <div className="stat-in"><small>{label} {demo && <Demo />}</small>
        <strong>{text ?? (value == null ? "—" : <AnimatedNumber value={value} />)}</strong><span>{note}</span></div>
    </GlowBorderCard>
  );
}

function Inicio({ user, client, projects, open }: any) {
  const [n, setN] = useState<{ people: number | null; mcp: number | null; by: Record<string, string[]> }>({ people: null, mcp: null, by: {} });
  useEffect(() => {
    let live = true;
    Promise.all([client.from("ice_code_members").select("project_id, email"), client.from("mcp_connections").select("*", { count: "exact", head: true })])
      .then(([m, c]: any[]) => live && setN({ by: (m.data || []).reduce((a: any, r: any) => ((a[r.project_id] ||= []).push(r.email), a), {}), people: m.error ? null : new Set(m.data?.map((r: any) => r.email)).size, mcp: c.error ? null : c.count ?? 0 }))
      .catch(() => {});
    return () => { live = false; };
  }, [client]);
  const recent = projects.slice(0, 4);
  return (<>
    <div className="head"><div><h2 className="hello">Hola de nuevo, {(user.email || "").split("@")[0]}</h2>
    <p className="sub">Tu espacio de trabajo está sincronizado.</p></div>
    <div className="chips"><span>RAM: 4.2GB / 8GB <Demo /></span><span>MCP: {n.mcp ?? "—"} Conectores</span><span>Builds: 4 Activas <Demo /></span></div></div>
    <div className="phone">
      {recent.map((p: any) => <button key={p.id} className="pcard" onClick={() => { open(p); go("studio"); }}><b>{p.name}</b><i>{p.is_team ? "Team" : "Personal"}</i><small>main · {ago(p.updated_at)}</small></button>)}
    </div>
    <div className="shortcuts">{[["studio", "✎", "Studio Editor"], ["termux", "›_", "Termux Terminal"], ["mcp", "⌘", "Conectores"], ["termux", "✓", "Aprobar Comando"]].map(([v, i, t]) =>
      <button key={t} onClick={() => go(v)}><b>{i}</b>{t}</button>)}</div>
    <div className="stats">
      <Stat label="Proyectos activos" value={projects.length} note="En tu cuenta" />
      <Stat label="Peticiones IA / MCP" text="14,820" note="99.8% éxito" demo />
      <Stat label="Colaboradores" value={n.people} note="Invitados a tus proyectos" />
      <Stat label="Ancho de banda / Builds" text="2.4 GB" note="Desplegado en Store" demo />
    </div>
    <div className="cols">
      <section className="panel"><h3>Proyectos recientes (Studio)</h3>
        <table><thead><tr><th>Nombre</th><th>Rama <Demo /></th><th>Último cambio</th><th>Colaboradores</th><th>Estado</th></tr></thead><tbody>
          {recent.map((p: any) => <tr key={p.id}><td><button onClick={() => { open(p); go("studio"); }}>{p.name}</button></td><td>main</td><td>{ago(p.updated_at)}</td><td>{(n.by[p.id] || []).slice(0, 5).map((e) => <span key={e} className="face" title={e}>{e[0].toUpperCase()}</span>)}{!n.by[p.id] && "—"}</td><td><i>{p.is_team ? "Team" : "Personal"}</i></td></tr>)}
        </tbody></table>{!recent.length && <p className="sub">Todavía no hay proyectos.</p>}</section>
      <section className="panel"><h3>Actividad reciente</h3><ul>
        {recent.map((p: any) => <li key={p.id}>Se actualizó <b>{p.name}</b><small>{ago(p.updated_at)}</small></li>)}</ul></section>
      <section className="panel"><h3>Agentes IA y MCP</h3><p className="sub">Conexiones guardadas: {n.mcp ?? "—"}</p>
        <div className="tiles2">{[["Gemini 2.5 Pro", 0], ["Claude 3.5 Sonnet", 0], ["Supabase MCP", 1], ["Filesystem MCP", 0]].map(([a, on]) =>
          <button key={a as string} onClick={() => go("mcp")} title="Configurar en Conectores">{a}<span className={on ? "sw on" : "sw"} /></button>)}</div>
        <p className="sub">Interruptores <Demo /></p></section>
      <section className="panel"><h3>Atajos rápidos Vengeance</h3><div className="tiles2">
        <button onClick={() => go("studio")}>Abrir Studio</button><button onClick={() => go("store")}>Ir a Store</button>
        <button onClick={() => click("collabButton")}>Código co-op</button><button onClick={() => go("settings")}>Configurar perfil</button></div></section>
    </div>
  </>);
}

let root: ReturnType<typeof createRoot> | null = null;
(window as any).IceInicio = {
  render(props: any) {
    const el = document.getElementById("inicioView");
    if (el) (root ??= createRoot(el)).render(<Inicio {...props} projects={[...props.projects]} />);
  }
};
if (document.body.dataset.view === "inicio") go("inicio");

// barra superior y tarjeta de usuario
const actions = document.querySelector("#app .apptop-actions");
const bar = document.querySelector("#app .apptop");
if (actions && bar) {
  const crumb = Object.assign(document.createElement("span"), { id: "crumb" });
  const net = Object.assign(document.createElement("span"), { id: "net" });
  const add = Object.assign(document.createElement("button"), { id: "newTop", type: "button", textContent: "+ Nuevo Proyecto", className: "btn btn--main desk" });
  add.onclick = () => { go("studio"); click("newProjectButton"); };
  bar.prepend(crumb); actions.prepend(net); actions.append(add);
  const sync = () => {
    const t = (id: string) => document.getElementById(id)?.textContent || "";
    const put = (id: string, v: string) => { const el = document.getElementById(id); if (el && el.textContent !== v) el.textContent = v; };
    put("crumb", `Workspace / ${t("viewTitle")}`); put("navName", t("userName")); put("navAvatar", t("userAvatar")); put("navMail", t("settingsEmail"));
    put("net", navigator.onLine ? "● En línea" : "● Sin conexión");
  };
  const watch = new MutationObserver(sync);
  ["viewTitle", "userName", "settingsEmail"].forEach((id) => { const el = document.getElementById(id); if (el) watch.observe(el, { childList: true }); });
  addEventListener("online", sync); addEventListener("offline", sync); sync();
}
document.getElementById("navUser")?.addEventListener("click", () => go("settings"));
