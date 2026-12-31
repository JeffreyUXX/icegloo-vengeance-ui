import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const www = path.join(root, "www");
const files = [
  "index.html",
  "login.css",
  "app-shell.css",
  "live.js",
  "extras.js",
  "pages.js",
  "termux.js",
  "polish.js",
  "styles.css",
  "app.js",
  "ice-code.js",
  "config.js",
  "app.css",
  "store.js",
  "mcp.js",
  "secciones.js",
  "grupos.js",
  "admin.js",
  "apk.js",
  "conectores.js",
  "oauth.html",
  "oauth.js",
  "sandbox.js",
  "runner.html",
  "runner.js",
  "sw.js",
  "manifest.webmanifest"
];

await mkdir(www, { recursive: true });
for (const file of files) await cp(path.join(root, file), path.join(www, file));
await cp(path.join(root, "vendor"), path.join(www, "vendor"), { recursive: true });
await rm(path.join(www, "assets"), { recursive: true, force: true });
await cp(path.join(root, "assets"), path.join(www, "assets"), { recursive: true });

console.log(`Copiados ${files.length} archivos y los iconos de IceGloo a www/.`);

