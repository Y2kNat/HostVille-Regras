/**
 * Supervisor de desenvolvimento.
 * Observa todos os arquivos da pasta (inclusive .env) e reinicia
 * servidor-local.js automaticamente quando qualquer um muda.
 *
 * Uso: node servidor-dev.js
 */
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const RAIZ = __dirname;
const IGNORAR = new Set(["node_modules", ".git", ".opencode"]);
const ESPERA = 250;

let filho = null;
let timer = null;

function iniciar() {
  filho = spawn(process.execPath, ["servidor-local.js"], {
    cwd: RAIZ,
    stdio: "inherit",
    env: process.env,
  });
  filho.on("exit", (codigo) => {
    if (filho) console.log(`\n[dev] servidor-local.js encerrou (${codigo}).`);
  });
}

function reiniciar(motivo) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    console.log(`\n[dev] Mudança em "${motivo}" — reiniciando servidor...`);
    if (filho && !filho.killed) filho.kill();
    filho = null;
    iniciar();
  }, ESPERA);
}

function observar(diretorio) {
  let entradas = [];
  try {
    entradas = fs.readdirSync(diretorio, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entrada of entradas) {
    if (entrada.isDirectory()) {
      if (IGNORAR.has(entrada.name)) continue;
      observar(path.join(diretorio, entrada.name));
    }
  }
  try {
    fs.watch(diretorio, (evento, nome) => {
      if (!nome) return;
      if (IGNORAR.has(String(nome))) return;
      reiniciar(path.relative(RAIZ, path.join(diretorio, String(nome))));
    });
  } catch (e) {
    console.warn(`[dev] não foi possível observar ${diretorio}: ${e.message}`);
  }
}

console.log("[dev] Observando arquivos da pasta (inclusive .env).");
observar(RAIZ);
iniciar();
