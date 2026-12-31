import { build } from "esbuild";
for (const name of ["landing", "inicio"]) await build({ entryPoints: [`src/vengeance/${name}.tsx`], outfile: `vendor/${name}.js`, bundle: true, minify: true, format: "iife",
  jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, alias: { "@/lib/utils": "./src/vengeance/adapters/utils.ts" } });
