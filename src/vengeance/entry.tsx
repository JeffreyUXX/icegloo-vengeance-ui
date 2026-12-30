import * as React from "react";
import { createRoot } from "react-dom/client";
import { LiquidButton } from "./components/liquid-button";
import { GooeyTextReveal } from "./components/gooey-text-reveal";
import { AgentBentoGrid, FeatCard } from "./components/agent-bento-grid";
import { Code2, PanelsTopLeft, MessagesSquare, Store, Plug, Layers3, Workflow, ScanEye, BookOpen, CreditCard, Settings, PanelLeftClose, Shield, LogOut, Sun, Moon, Monitor, Search, ArrowUp, Plus } from "lucide-react";
import { GithubLogoIcon } from "@phosphor-icons/react";
import { VoiceTestimonials } from "./components/voice-testimonials";
import { PricingSection, type PricingPlan } from "./components/pricing-section";
import { PricingTiers, type PricingTier } from "./components/pricing-tiers";
import { LogoSlider } from "./components/logo-slider";
import { NotchNavbar } from "./components/notch-navbar";
import { SearchModal } from "./components/search-modal";
import { PerspectiveCarousel } from "./components/perspective-carousel";

const auth = (mode: "login" | "register") =>
  document.querySelector<HTMLButtonElement>('.topbar [data-open-auth="' + mode + '"]')?.click();

function host(target: Element, position: InsertPosition = "beforebegin", className = "") {
  const element = document.createElement("div");
  element.className = "vui-root " + className;
  target.insertAdjacentElement(position, element);
  return element;
}
function replace(target: HTMLElement, content: React.ReactNode, className = "") {
  createRoot(host(target, "beforebegin", className)).render(content);
  target.hidden = true;
}

document.documentElement.classList.add("dark");
const header = document.querySelector<HTMLElement>(".topbar");
if (header) replace(header, <NotchNavbar logo={<a href="#inicio" aria-label="IceGloo, inicio"><img className="vui-brand" src="assets/icegloo-wordmark-dark.svg" alt="IceGloo" /></a>} />, "vui-navigation");

const title = document.getElementById("landing-title");
if (title) {
  title.classList.add("vui-hero-title");
  createRoot(title).render(
    <GooeyTextReveal duration={0.85} stagger={0.12} blurAmount={0.24} disabled={matchMedia("(prefers-reduced-motion: reduce)").matches}>
      <span data-gooey-reveal-item>De la idea al proyecto.</span>
      <span data-gooey-reveal-item className="hero-accent">Todo en tu IceGloo.</span>
    </GooeyTextReveal>
  );
}
document.querySelectorAll<HTMLElement>(".hero-actions .liquid-action, .landing-cta .liquid-action").forEach((button) => {
  replace(button, <LiquidButton variant="dark" fillColor="#8ddff2" textColor="#f3f6fc" activeTextColor="#0b1320" borderColor="#8ddff2" onClick={() => auth("register")}>Crear cuenta ↗</LiquidButton>, "vui-action");
});

// Keep the application's original controls and event handlers in place.
document.querySelectorAll<HTMLButtonElement>(".auth-form .primary-button, #runButton, #newProjectButton, #publishButton").forEach((original) => {
  const element = host(original, "beforebegin", "vui-action vui-control");
  const root = createRoot(element);
  original.classList.add("vui-control-original");
  const update = () => {
    element.hidden = original.hidden;
    root.render(<LiquidButton type="button" size={original.closest(".auth-form") ? "default" : "sm"} variant="dark"
      className={original.closest(".auth-form") ? "w-full" : ""} fillColor="#8ddff2" textColor="#f3f6fc"
      activeTextColor="#0b1320" borderColor="#72bace" disabled={original.disabled} onClick={() => original.click()}>
      {original.textContent?.trim()}
    </LiquidButton>);
  };
  new MutationObserver(update).observe(original, { attributes: true, attributeFilter: ["disabled", "hidden"], childList: true, characterData: true, subtree: true });
  update();
});

const preview = document.querySelector(".preview-frame");
if (preview) {
  const element = host(preview, "afterend", "vui-section");
  const tools = [["Ice Code", Code2], ["Studio", PanelsTopLeft], ["Store", Store], ["Chat", MessagesSquare], ["Conectores", Plug]] as const;
  const logos = [...tools, ...tools].map(([name, Icon], index) => <span className="vui-tool-logo" key={index}><Icon size={21} />{name}</span>);
  createRoot(element).render(<><p className="vui-caption">Herramientas de IceGloo</p><LogoSlider logos={logos} speed={28} pauseOnHover /></>);
}
const bento = document.querySelector<HTMLElement>(".bento-grid");
if (bento) {
  const element = host(bento, "beforebegin", "vui-section");
  element.id = "herramientas";
  createRoot(element).render(<AgentBentoGrid />);
  bento.hidden = true;
}
const carousel = document.querySelector<HTMLElement>(".feature-carousel");
if (carousel) replace(carousel,
  <PerspectiveCarousel loop slideWidth={210} rotationStep={28} items={[
    { src: "assets/previews/studio.svg", title: "Studio" },
    { src: "assets/previews/store.svg", title: "Store" },
    { src: "assets/previews/chat.svg", title: "Chat" },
    { src: "assets/previews/connect.svg", title: "Conectores" }
  ]} labelClassName="text-foreground" />, "vui-section vui-carousel");
const voice = document.querySelector<HTMLElement>(".workflow-example");
if (voice) replace(voice, <>
  <p className="vui-caption">Escenarios ilustrativos con voces sintéticas.</p>
  <VoiceTestimonials columns={2} items={[
    { name: "Creador · ejemplo", text: "Creo una página en Studio, reviso la vista previa y anoto los cambios pendientes en el chat del equipo.", audioSrc: "assets/voices/creador.wav" },
    { name: "Equipo · ejemplo", text: "Organizamos los archivos del proyecto y usamos las tareas del chat para repartir el trabajo.", audioSrc: "assets/voices/equipo.wav" }
  ]} />
</>, "vui-section");

const reasons = document.querySelector<HTMLElement>(".reason-grid");
if (reasons) replace(reasons, <div className="vui-reasons">
  <FeatCard title="Crea" description="Abre un proyecto en Studio y organiza sus archivos."><div className="vui-reason-art"><Code2 size={48} /></div></FeatCard>
  <FeatCard title="Revisa" description="Ejecuta el proyecto y revisa la vista previa."><div className="vui-reason-art"><ScanEye size={48} /></div></FeatCard>
  <FeatCard title="Colabora" description="Conversa y organiza tareas con tu equipo."><div className="vui-reason-art"><Workflow size={48} /></div></FeatCard>
</div>, "vui-section");

const plans: PricingPlan[] = [
  { id: "inicio", name: "Inicio", description: "Para conocer el espacio.", price: { monthly: 0, annually: 0 }, cta: { label: "Crear cuenta", onClick: () => auth("register") }, features: [{ label: "Studio e Ice Code" }, { label: "Vista previa" }, { label: "Store" }] },
  { id: "creator", name: "Creator", description: "Para proyectos creativos frecuentes.", price: { monthly: 9, annually: 9 }, featured: true, badge: "Ejemplo", accent: "#74cfe5", cta: { label: "Crear cuenta", onClick: () => auth("register") }, features: [{ label: "Herramientas de Inicio" }, { label: "Organización de proyectos" }, { label: "Chat de equipo" }] },
  { id: "team", name: "Team", description: "Para equipos que colaboran.", price: { monthly: 19, annually: 19 }, cta: { label: "Crear cuenta", onClick: () => auth("register") }, features: [{ label: "Herramientas de Creator" }, { label: "Proyectos de equipo" }, { label: "Conectores de IA" }] }
];
const tiers: PricingTier[] = plans.map((plan) => ({
  id: plan.id, name: plan.name, description: plan.description, price: { monthly: typeof plan.price === "string" ? 0 : plan.price.monthly, yearly: typeof plan.price === "string" ? 0 : plan.price.annually },
  featured: plan.featured, cta: plan.cta, features: plan.features
}));
function PricingExamples() {
  const [alternate, setAlternate] = React.useState(false);
  return <>
    <div className="vui-price-switch"><button type="button" onClick={() => setAlternate(!alternate)}>{alternate ? "Ver presentación 1" : "Ver presentación 2"}</button></div>
    {alternate
      ? <PricingTiers title="Planes de ejemplo" description="Precios ilustrativos. No se realizan cobros ni se activan suscripciones." tiers={tiers} enterprise={null} yearlyDiscountLabel={null} billingLabels={{ monthly: "Mensual", yearly: "Anual" }} periodLabel="/ mes" />
      : <PricingSection badge="Planes de ejemplo" title="Conoce los planes" description="Precios ilustrativos. No se realizan cobros ni se activan suscripciones." plans={plans} billingLabels={{ monthly: "Mensual", annually: "Anual" }} periodLabel="/ mes" featuresLabel="Incluye" footnote="La creación de cuenta es gratuita durante esta prueba." />}
  </>;
}
const pricing = document.querySelector<HTMLElement>("#planes");
if (pricing) {
  pricing.querySelector<HTMLElement>(".section-heading")!.hidden = true;
  pricing.querySelector<HTMLElement>(".pricing-grid")!.hidden = true;
  const element = document.createElement("div");
  element.className = "vui-root vui-section";
  pricing.append(element);
  createRoot(element).render(<PricingExamples />);
}

const publicRoutes = [["Inicio", "#inicio"], ["Herramientas", "#como-funciona"], ["Por qué IceGloo", "#por-que"]];
const workspaceRoutes = [["Store", "store"], ["Studio", "studio"], ["Chat", "chat"], ["Conectores", "mcp"], ["Biblioteca", "docs"], ["Planes", "plans"], ["Ajustes", "settings"]];
function GlobalSearch() {
  const [open, setOpen] = React.useState(false);
  const [workspace, setWorkspace] = React.useState(false);
  React.useEffect(() => {
    const show = () => {
      if (document.querySelector("dialog[open]")) return;
      setWorkspace(document.body.classList.contains("workspace-active"));
      setOpen(true);
    };
    const click = (event: MouseEvent) => {
      if (!(event.target as Element)?.closest("[data-search-open]")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      show();
    };
    const key = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      open ? setOpen(false) : show();
    };
    window.addEventListener("icegloo:search", show);
    window.addEventListener("click", click, true);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("icegloo:search", show);
      window.removeEventListener("click", click, true);
      window.removeEventListener("keydown", key, true);
    };
  }, [open]);
  const routes = workspace ? workspaceRoutes : publicRoutes;
  return <SearchModal modal open={open} onOpenChange={setOpen} hotkey={null} tags={[]} files={[]} quickActions={[]}
    placeholder="Buscar en IceGloo" results={routes.map(([name, target]) => ({ name, meta: "Sección", href: workspace ? "#workspace-" + target : target }))}
    onSelectResult={(result) => {
      const target = routes.find(([name]) => name === result.name)?.[1];
      if (workspace && target) {
        document.querySelector<HTMLButtonElement>('.nav [data-view="' + target + '"]')?.click();
      } else if (target) window.location.hash = target;
      setOpen(false);
    }} />;
}
const searchHost = document.createElement("div");
searchHost.className = "vui-root";
document.body.append(searchHost);
createRoot(searchHost).render(<div onClickCapture={(event) => {
  if ((event.target as Element).closest('a[href^="#workspace-"]')) event.preventDefault();
}}><GlobalSearch /></div>);

const uiIcons = { studio: Code2, store: Store, chat: MessagesSquare, mcp: Plug, docs: BookOpen, plans: CreditCard, settings: Settings, github: GithubLogoIcon, sidebar: PanelLeftClose, security: Shield, signout: LogOut, light: Sun, dark: Moon, auto: Monitor, search: Search, send: ArrowUp, mention: Plus };
window.addEventListener("icegloo:icons", () => {
  document.querySelectorAll<HTMLElement>("[data-vui-icon]:not([data-icon-mounted])").forEach((element) => {
    const Icon = uiIcons[element.dataset.vuiIcon as keyof typeof uiIcons];
    if (!Icon) return;
    element.dataset.iconMounted = "true";
    createRoot(element).render(<Icon size={18} strokeWidth={1.7} aria-hidden="true" />);
  });
});

const planHost = document.getElementById("plansPanel");
if (planHost) {
  const status = document.createElement("p"); status.className = "plan-status"; status.setAttribute("role", "status");
  const plans: PricingPlan[] = [
    { id: "inicio", name: "Inicio", description: "Para conocer IceGloo y crear tus primeros proyectos.", price: { monthly: 0, annually: 0 }, features: [{ label: "Studio e Ice Code" }, { label: "Store" }, { label: "Vista previa" }], cta: { label: "Simular elección" } },
    { id: "creator", name: "Creator", description: "Para creadores con proyectos frecuentes.", price: { monthly: 12, annually: 9.6 }, featured: true, badge: "Destacado", accent: "#74cfe5", features: [{ label: "Todo lo de Inicio" }, { label: "Organización de proyectos" }, { label: "Chat de proyecto" }], cta: { label: "Simular elección" } },
    { id: "team", name: "Team", description: "Para equipos que organizan su trabajo compartido.", price: { monthly: 29, annually: 23.2 }, features: [{ label: "Todo lo de Creator" }, { label: "Proyectos de equipo" }, { label: "Herramientas de colaboración" }], cta: { label: "Simular elección" } }
  ];
  plans.forEach((plan) => { plan.cta.onClick = () => { status.textContent = "Vista previa de " + plan.name + ". No se ha realizado ningún cobro ni cambio."; }; });
  const mount = document.createElement("div"); mount.className = "vui-root vui-section"; planHost.append(mount, status);
  createRoot(mount).render(<PricingSection badge="ICEGLOO / PLANES" title="Planes para tu espacio." description="Precios de demostración. No se realizan cobros ni se cambian permisos." plans={plans} billingLabels={{ monthly: "Mensual", annually: "Anual" }} annualDiscountLabel="−20%" periodLabel="/ mes" featuresLabel="Incluye" footnote="La elección es una simulación." />);
}

const syncThemeClass = () => document.documentElement.classList.toggle("dark", document.documentElement.dataset.theme !== "light");
new MutationObserver(syncThemeClass).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
syncThemeClass();
