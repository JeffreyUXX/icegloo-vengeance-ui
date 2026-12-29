import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const adapter = (name) => path.join(root, "src/vengeance/adapters", name);
await build({
  absWorkingDir: root,
  entryPoints: ["src/vengeance/entry.tsx"],
  outfile: "vendor/vengeance.js",
  bundle: true,
  minify: true,
  format: "iife",
  jsx: "automatic",
  target: ["es2020"],
  define: { "process.env.NODE_ENV": '"production"' },
  alias: {
    "@/lib/utils": adapter("utils.ts"),
    "next/link": adapter("link.tsx"),
    "@/components/theme-toggle": adapter("theme-toggle.tsx"),
    "@/assets/logo/logo-icon": adapter("logo-icon.tsx")
  }
});
