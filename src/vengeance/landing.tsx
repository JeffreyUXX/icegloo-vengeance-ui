import { createRoot } from "react-dom/client";
import { LiquidButton } from "./components/liquid-button";
import { GooeyTextReveal } from "./components/gooey-text-reveal";

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const liquid = (label: string, onClick: () => void) => (
  <LiquidButton type="button" variant="dark" className="w-full" fillColor="#a5e8ff" textColor="#04121c"
    activeTextColor="#04121c" borderColor="#38bdf8" onClick={onClick}>{label}</LiquidButton>
);
function mount(target: Element, label: string, original: HTMLButtonElement) {
  const host = document.createElement("span");
  host.className = "vui";
  target.append(host);
  original.classList.add("vui-original");
  createRoot(host).render(liquid(label, () => original.click()));
}
const start = document.querySelector<HTMLButtonElement>("#lp-start button");
if (start) mount(start.parentElement!, "Comenzar gratis →", start);

const submit = document.querySelector<HTMLButtonElement>("#loginForm .primary-button");
if (submit) mount(submit.parentElement!, "Entrar a mi espacio", submit);

const title = document.getElementById("intro-title");
if (title) createRoot(title).render(
  <GooeyTextReveal duration={0.85} stagger={0.12} blurAmount={0.24} disabled={calm}>
    <span data-gooey-reveal-item>De la idea al proyecto.</span>
    <span data-gooey-reveal-item className="accent">Todo en tu IceGloo.</span>
  </GooeyTextReveal>
);
document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => document.getElementById("loginEmail")?.focus()));
