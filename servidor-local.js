/**
 * Servidor local de desenvolvimento.
 * Serve os arquivos estáticos e usa api/chat.js de verdade (NVIDIA NIM).
 * Roda com: node servidor-local.js
 */
const http = require("http");
const fs = require("fs");
const path = require("path");

const RAIZ = __dirname;

// Carrega .env sem dependências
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

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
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
    "connect-src 'self'",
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

  let arquivo = path.join(RAIZ, decodeURIComponent(url === "/" ? "index.html" : url));
  if (!arquivo.startsWith(RAIZ)) {
    res.statusCode = 403;
    return res.end("403");
  }
  if (!fs.existsSync(arquivo) || fs.statSync(arquivo).isDirectory()) {
    res.statusCode = 404;
    return res.end("404");
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", TIPOS[path.extname(arquivo)] || "application/octet-stream");
  fs.createReadStream(arquivo).pipe(res);
});

const porta = Number(process.env.PORT || 8080);
servidor.listen(porta, "0.0.0.0", () => {
  console.log(`HostVille Docs em http://localhost:${porta}`);
  console.log(
    process.env.NVIDIA_API_KEY
      ? "NVIDIA NIM configurado — chat com IA real."
      : "NVIDIA_API_KEY vazia — o chat vai mostrar erro até você colar a chave no .env."
  );
});
