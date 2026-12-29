import { mkdir, writeFile } from "node:fs/promises";
const folder = new URL("../assets/previews/", import.meta.url);
await mkdir(folder, { recursive: true });
const designs = [
  ["studio", "Studio", "Ice Code", "#55c9e9", "#5142a3", ["&lt;main&gt;", "  &lt;h1&gt;Mi sitio&lt;/h1&gt;", "  &lt;p&gt;Hola&lt;/p&gt;", "&lt;/main&gt;"]],
  ["store", "Store", "Biblioteca", "#ae86ff", "#356b9b", ["Landing page", "Portfolio", "Mini juego", "Publicaciones"]],
  ["chat", "Chat", "Equipo", "#65dfcb", "#386f9e", ["Proyecto listo", "Revisar estilos", "Tarea completada", "Notas del equipo"]],
  ["connect", "Conectores", "Agentes", "#90a4ff", "#8a48b4", ["Equipo de IA", "Modelo conectado", "Contexto", "Herramientas"]]
];
for (const [file, title, subtitle, accent, end, lines] of designs) {
  const rows = lines.map((line, index) => {
    const y = 208 + index * 43;
    return '<rect x="46" y="' + y + '" width="268" height="33" rx="7" fill="#1c2c40"/>' +
      '<circle cx="62" cy="' + (y + 16) + '" r="4" fill="' + accent + '"/>' +
      '<text x="77" y="' + (y + 21) + '" fill="#dce8f7" font-size="12">' + line + '</text>';
  }).join("");
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="480" viewBox="0 0 360 480">' +
    '<defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="' + accent + '"/><stop offset="1" stop-color="' + end + '"/></linearGradient></defs>' +
    '<rect width="360" height="480" rx="20" fill="url(#g)"/>' +
    '<circle cx="335" cy="35" r="100" fill="#fff" opacity=".1"/>' +
    '<rect x="20" y="25" width="320" height="430" rx="15" fill="#0b1421" stroke="#9ad8f4" stroke-opacity=".5"/>' +
    '<path d="M20 63H340" stroke="#293b52"/><circle cx="38" cy="44" r="4" fill="#f68d9c"/><circle cx="51" cy="44" r="4" fill="#f4ce75"/><circle cx="64" cy="44" r="4" fill="#71deb6"/>' +
    '<text x="42" y="106" fill="' + accent + '" font-family="system-ui" font-size="12" letter-spacing="2">ICEGLOO</text>' +
    '<text x="42" y="145" fill="#f3f6fc" font-family="system-ui" font-weight="700" font-size="29">' + title + '</text>' +
    '<text x="42" y="176" fill="#a4b1c5" font-family="system-ui" font-size="15">' + subtitle + '</text>' +
    '<g font-family="system-ui">' + rows + '</g><path d="M46 408H208" stroke="' + accent + '" stroke-width="4" stroke-linecap="round"/>' +
    '</svg>';
  await writeFile(new URL(file + ".svg", folder), svg);
}
