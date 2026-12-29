import { MagnifyingGlass } from "@phosphor-icons/react";

export function ThemeToggle() {
  return <button type="button" aria-label="Buscar en IceGloo" className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/70 hover:bg-foreground/10 hover:text-foreground" onClick={() => window.dispatchEvent(new Event("icegloo:search"))}>
    <MagnifyingGlass size={20} />
  </button>;
}
