const http = require("http");
const fs = require("fs");
const path = require("path");

const RAIZ = __dirname;


function carregarEnv() {
  const arquivo = path.join(RAIZ, ".env");
  if (!fs.existsSync(arquivo)) return;
  for (const linha of fs.readFileSync(arquivo, "utf8").split(/\r?\n/)) {
    const linhaLimpa = linha.trim();
    if (!linhaLimpa || linhaLimpa.startsWith("#")) continue;
    const ig = linhaLimpa.indexOf("=");
    if (ig === -1) continue;
    const chave = linhaLimpa.slice(0, ig).trim();
    let valor = linhaLimpa.slice(ig + 1).trim();
    if ((valor.startsWith('"') && valor.endsWith('"')) || (valor.startsWith("'") && valor.endsWith("'"))) {
      valor = valor.slice(1, -1);
    }
    if (valor && !process.env[chave]) process.env[chave] = valor;
  }
}
carregarEnv();

const handlerChat = require("./api/chat.js");
const handlerTts = require("./api/tts.js");
const handlerConfig = require("./api/config.js");

const ARQUIVOS_PUBLICOS = new Set(["index.html", "404.html", "favicon.ico", "favicon.svg", "favicon-dark.svg", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "maskable-512.png", "site.webmanifest", "og-image.png", "documentos/termos-hostville-bot.pdf", "documentos/termos.html", "documentos/embed-documentos-legais.png", "conteudo/regras.json", "conteudo/comandos.json", "conteudo/ajuda.json", "conteudo/termos.json"]);

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
  ".pdf": "application/pdf",
  ".ttf": "font/ttf",
  ".md": "text/markdown; charset=utf-8"
};

const CABECALHOS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob:",
    "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com",
    "media-src 'self' blob:",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; "),
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
};

const servidor = http.createServer((req, res) => {
  for (const [k, v] of Object.entries(CABECALHOS)) res.setHeader(k, v);
  const url = (req.url || "/").split("?")[0];

  if (url === "/api/config") {
    Promise.resolve(handlerConfig(req, res)).catch((erro) => {
      console.error("Erro no /api/config:", erro);
      res.statusCode = 500;
      res.end(JSON.stringify({ erro: "Erro interno." }));
    });
    return;
  }

  if (url === "/api/chat" || url.startsWith("/api/chat/") || url === "/api/tts" || url.startsWith("/api/tts/")) {
    const eTts = url.startsWith("/api/tts");
    let corpo = "";
    req.on("data", (pedaco) => {
      corpo += pedaco;
      if (Buffer.byteLength(corpo) > 65536) req.destroy();
    });
    req.on("end", () => {
      req.body = corpo;
      Promise.resolve(eTts ? handlerTts(req, res) : handlerChat(req, res)).catch((erro) => {
        console.error("Erro no /api/chat:", erro);
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify({ erro: "Erro interno no servidor local." }));
        } else {
          res.end();
        }
      });
    });
    return;
  }

  let caminho;
  try {
    caminho = decodeURIComponent(url);
  } catch {
    res.statusCode = 400;
    return res.end("400");
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET, HEAD");
    return res.end("405");
  }

  const nome = caminho === "/" ? "index.html" : caminho.replace(/^\/+/, "");
  if (!ARQUIVOS_PUBLICOS.has(nome)) {
    res.statusCode = 404;
    return res.end("404");
  }

  const arquivo = path.join(RAIZ, nome);
  if (path.relative(RAIZ, arquivo).startsWith("..")) {
    res.statusCode = 404;
    return res.end("404");
  }

  let existe = false;
  try {
    existe = fs.existsSync(arquivo) && !fs.statSync(arquivo).isDirectory();
  } catch {
    existe = false;
  }
  if (!existe) {
    res.statusCode = 404;
    return res.end("404");
  }

  res.statusCode = 200;
  res.setHeader("Content-Type", TIPOS[path.extname(arquivo)] || "application/octet-stream");
  if (req.method === "HEAD") return res.end();
  const leitura = fs.createReadStream(arquivo);
  leitura.on("error", () => {
    if (!res.headersSent) {
      res.statusCode = 404;
      res.end("404");
    } else {
      res.destroy();
    }
  });
  leitura.pipe(res);
});

const porta = Number(process.env.PORT || 8080);
const host = process.env.HOST || "127.0.0.1";
servidor.listen(porta, host, () => {
  console.log(`HostVille Docs em http://${host}:${porta}`);
  console.log(
    process.env.NVIDIA_API_KEY
      ? "NVIDIA NIM configurado — chat com IA real."
      : "NVIDIA_API_KEY vazia — o chat vai mostrar erro até você colar a chave no .env."
  );
});
