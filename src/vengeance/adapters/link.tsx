import * as React from "react";

const targets: Record<string, string> = {
  "/": "#inicio",
  "#home": "#inicio",
  "#about": "#como-funciona",
  "#events": "#herramientas",
  "#sponsors": "#por-que",
  "#pricing": "#planes",
};

export default function Link({ href = "#", onClick, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...props} href={targets[href] || href} onClick={(event) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (href === "/login" || href === "/signup") {
      event.preventDefault();
      document.querySelector<HTMLButtonElement>('[data-open-auth="' + (href === "/login" ? "login" : "register") + '"]')?.click();
    }
  }} />;
}
