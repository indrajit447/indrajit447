import { readFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const CARDS_DIR = path.join(__dirname, "cards");
const PORT = Number(process.env.PORT || 4173);

function renderCardsBlock(config, mode) {
  const img = (name, alt, width) =>
    `<img src="/profile/cards/${name}-${mode}.svg" alt="${alt}" style="width:${width};vertical-align:top;" />`;
  const linked = (name, alt, url, width) =>
    `<a href="${url}" target="_blank" rel="noreferrer" style="text-decoration:none;display:inline-block;width:${width};"><img src="/profile/cards/${name}-${mode}.svg" alt="${alt}" style="width:100%;display:block;" /></a>`;

  return `
    <div class="row">${img("header", `${config.shortName} header`, "100%")}</div>
    <div class="row">${img("about", "About git log", "100%")}</div>
    <div class="row">${img("stack", "Tech stack", "100%")}</div>
    <div class="row pair">
      ${img("stats", "GitHub stats", "49%")}
      ${img("languages", "Top languages", "49%")}
    </div>
    <div class="row">${img("streak", "Contribution graph and streaks", "100%")}</div>
    <div class="row">${img("projects-heading", "Projects heading", "100%")}</div>
    <div class="row pair">
      ${linked("project-0", config.projects[0].name, config.projects[0].url, "49%")}
      ${linked("project-1", config.projects[1].name, config.projects[1].url, "49%")}
    </div>
    <div class="row pair">
      ${linked("project-2", config.projects[2].name, config.projects[2].url, "49%")}
      ${linked("project-3", config.projects[3].name, config.projects[3].url, "49%")}
    </div>
    <div class="row links">
      ${config.links.map((l, i) => linked(`link-${i}`, l.label, l.url, "23%")).join("\n      ")}
    </div>
    <div class="row">${img("footer", "Footer", "100%")}</div>
  `;
}

function buildHtml(config) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${config.username} — GitHub Profile README Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px 20px 60px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      background: #090c10;
      color: #e6edf3;
    }
    .topbar {
      max-width: 896px;
      margin: 0 auto 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .topbar h1 { font-size: 16px; margin: 0; font-weight: 600; }
    .tabs { display: flex; gap: 8px; }
    button {
      background: #161b22;
      color: #e6edf3;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 6px 12px;
      font-size: 13px;
      cursor: pointer;
    }
    button.active { background: #7c3aed; border-color: #7c3aed; color: #fff; }
    .section-label {
      max-width: 896px;
      margin: 24px auto 8px;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #8b949e;
    }
    .gh-frame {
      max-width: 896px;
      margin: 0 auto;
      border-radius: 8px;
      padding: 24px;
      border: 1px solid #30363d;
    }
    .gh-frame.dark { background: #0d1117; border-color: #30363d; }
    .gh-frame.light { background: #ffffff; border-color: #d0d7de; }
    .gh-meta {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      margin-bottom: 14px;
      opacity: 0.75;
    }
    .gh-frame.light .gh-meta { color: #1f2328; }
    .row { margin-bottom: 12px; }
    .row.pair { display: flex; justify-content: space-between; gap: 2%; }
    .row.links { display: flex; justify-content: center; gap: 2.5%; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="topbar">
    <h1>${config.username} / README.md — GitHub Width Preview (896px)</h1>
    <div class="tabs">
      <button id="btn-both" class="active" onclick="setMode('both')">Dark + Light</button>
      <button id="btn-dark" onclick="setMode('dark')">Dark Only</button>
      <button id="btn-light" onclick="setMode('light')">Light Only</button>
    </div>
  </div>

  <div id="wrap-dark">
    <div class="section-label">Dark Mode (prefers-color-scheme: dark)</div>
    <div class="gh-frame dark">
      <div class="gh-meta">${config.username} / README.md</div>
      ${renderCardsBlock(config, "dark")}
    </div>
  </div>

  <div id="wrap-light">
    <div class="section-label">Light Mode (prefers-color-scheme: light)</div>
    <div class="gh-frame light">
      <div class="gh-meta">${config.username} / README.md</div>
      ${renderCardsBlock(config, "light")}
    </div>
  </div>

  <script>
    function setMode(m) {
      document.getElementById('wrap-dark').classList.toggle('hidden', m === 'light');
      document.getElementById('wrap-light').classList.toggle('hidden', m === 'dark');
      for (const k of ['both', 'dark', 'light']) {
        document.getElementById('btn-' + k).classList.toggle('active', m === k);
      }
    }
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const reqPath = (req.url || "/").split("?")[0];
    if (reqPath === "/" || reqPath === "/index.html") {
      const config = JSON.parse(await readFile(CONFIG_PATH, "utf8"));
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(buildHtml(config));
      return;
    }
    if (reqPath.startsWith("/profile/cards/") && reqPath.endsWith(".svg")) {
      const file = path.basename(reqPath);
      const svg = await readFile(path.join(CARDS_DIR, file), "utf8");
      res.writeHead(200, { "Content-Type": "image/svg+xml; charset=utf-8" });
      res.end(svg);
      return;
    }
    res.writeHead(404);
    res.end("Not found");
  } catch (err) {
    res.writeHead(500);
    res.end(String(err));
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Preview server running at http://127.0.0.1:${PORT}/`);
});
