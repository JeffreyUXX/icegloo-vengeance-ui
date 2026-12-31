"""Coloca el proyecto (job.json) dentro de la app. No ejecuta nada de sus archivos."""
import json, os, pathlib, re, shutil, sys

root = pathlib.Path(__file__).resolve().parent / "app/src/main"
job = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))

def safe(name):
    return (isinstance(name, str) and len(name) <= 80 and re.fullmatch(r"[\w. /-]+", name, re.ASCII)
            and all(part.strip() and not part.startswith(".") for part in name.split("/")))

def android_string(text):
    text = re.sub(r"[\x00-\x1f]", " ", text)
    text = text.replace("\\", "\\\\").replace("'", "\\'").replace('"', '\\"')
    if text[:1] in ("@", "?"):
        text = "\\" + text
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

if not safe(job["main"]) or job["main"] not in job["files"]:
    sys.exit("Falta el archivo principal")
assets = root / "assets"
shutil.rmtree(assets, ignore_errors=True)
for name, content in job["files"].items():
    if not safe(name) or not isinstance(content, str):
        sys.exit("Nombre de archivo no válido")
    target = assets / name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content, encoding="utf-8")
(root / "res/values").mkdir(parents=True, exist_ok=True)
(root / "res/values/strings.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
    f'    <string name="app_name">{android_string(job["title"])}</string>\n'
    f'    <string name="main_file">{android_string(job["main"])}</string>\n'
    '</resources>\n', encoding="utf-8")
if not re.fullmatch(r"app\.icegloo\.p[0-9a-f]{32}", job["package"]):
    sys.exit("Identificador no válido")
with open(os.environ.get("GITHUB_ENV", os.devnull), "a") as env:
    env.write(f'APP_ID={job["package"]}\nVERSION_CODE={int(job["version_code"])}\n')
