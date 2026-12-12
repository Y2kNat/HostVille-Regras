/**
 * Vercel Function — converte a resposta da IA em áudio com ElevenLabs.
 * A chave fica somente nas Environment Variables.
 *
 * Env vars:
 *   ELEVENLABS_API_KEY        obrigatória
 *   ELEVENLABS_BASE_URL       padrão: https://api.elevenlabs.io
 *   ELEVENLABS_MODEL          padrão: eleven_v4
 *   ELEVENLABS_VOICE_ID       padrão: SAz9YHcvj6GT2YYXdXww
 *   ELEVENLABS_OUTPUT_FORMAT  padrão: mp3_44100_128
 */

const crypto = require("crypto");

const CHAVE = process.env.ELEVENLABS_API_KEY || "";
const BASE = (process.env.ELEVENLABS_BASE_URL || "https://api.elevenlabs.io").replace(/\/$/, "");
const MODELO = process.env.ELEVENLABS_MODEL || "eleven_v4";
const VOZ = process.env.ELEVENLABS_VOICE_ID || "SAz9YHcvj6GT2YYXdXww";
const FORMATO = process.env.ELEVENLABS_OUTPUT_FORMAT || "mp3_44100_128";
const LIMITE_TTS = Number(process.env.TTS_RATE_LIMIT || 10);
const LIMITE_DIARIO_TTS = Math.max(1, Math.floor(Number(process.env.TTS_DAILY_LIMIT || 150)) || 150);
const SEGREDO = process.env.IA_SIGNING_SECRET || "";
const UPSTASH_URL = (process.env.UPSTASH_REDIS_REST_URL || "").replace(/\/$/, "");
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || "";
const UPSTASH_CONFIGURADO = Boolean(UPSTASH_URL && UPSTASH_TOKEN);

function ehProducao() {
  return process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production";
}

function mascararSegredos(texto) {
  return String(texto || "")
    .replace(/nvapi-[A-Za-z0-9_-]+/gi, "[chave]")
    .replace(/sk_[A-Za-z0-9_-]+/gi, "[chave]");
}

function assinaturaValida(texto, assinatura, expira) {
  if (!SEGREDO || !assinatura || !Number.isFinite(expira) || expira < Date.now()) return false;
  const esperado = crypto.createHmac("sha256", SEGREDO).update(`${expira}.${String(texto || "").trim()}`).digest("base64url");
  const a = Buffer.from(esperado);
  const b = Buffer.from(String(assinatura));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function mesmaOrigem(req) {
  const origem = String(req.headers.origin || "");
  const site = String(req.headers["sec-fetch-site"] || "");
  if (site === "cross-site") return false;
  if (!origem) return true; // chamadas server-side / curl
  try {
    const url = new URL(origem);
    const host = String(req.headers.host || req.headers["x-forwarded-host"] || "");
    return url.host === host;
  } catch {
    return false;
  }
}

function tipoJson(req) {
  const ct = String(req.headers["content-type"] || "");
  return ct.toLowerCase().startsWith("application/json");
}

function iaAtiva() {
  const valor = String(process.env.IA_ATIVA || "true").trim().toLowerCase();
  if (["0", "false", "no", "nao", "off", "n"].includes(valor)) return false;
  if (["1", "true", "sim", "yes", "on", "s", "y"].includes(valor)) return true;
  return true;
}


function json(res, status, corpo) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(corpo));
}


const janelasTts = new Map();
const janelasDiariasTts = new Map();

function rateLimitMemoriaTts(ip) {
  const agora = Date.now();
  const hora = 60 * 60 * 1000;
  let j = janelasTts.get(ip);
  if (!j || agora - j.inicio > hora) { j = { inicio: agora, count: 0 }; janelasTts.set(ip, j); }
  j.count += 1;
  const dia = new Date().toISOString().slice(0, 10);
  const diario = (janelasDiariasTts.get(dia) || 0) + 1;
  janelasDiariasTts.set(dia, diario);
  if (janelasDiariasTts.size > 2) {
    for (const chaveDia of janelasDiariasTts.keys()) if (chaveDia !== dia) janelasDiariasTts.delete(chaveDia);
  }
  if (janelasTts.size > 2000) {
    for (const [k, v] of janelasTts) if (agora - v.inicio > hora) janelasTts.delete(k);
  }
  return j.count <= LIMITE_TTS && diario <= LIMITE_DIARIO_TTS;
}

async function upstashPipeline(comandos) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const resposta = await fetch(`${UPSTASH_URL}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${UPSTASH_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(comandos),
      signal: controller.signal,
    });
    if (!resposta.ok) throw new Error(`Upstash ${resposta.status}`);
    const dados = await resposta.json();
    if (!Array.isArray(dados)) throw new Error("Upstash resposta invalida");
    return dados;
  } finally {
    clearTimeout(timeout);
  }
}

async function consumirLimitesTts(ip) {
  if (!UPSTASH_CONFIGURADO) {
    if (ehProducao()) throw new Error("Upstash nao configurado");
    return rateLimitMemoriaTts(ip);
  }
  try {
    const dia = new Date().toISOString().slice(0, 10);
    const chaveIp = `hv:tts:ip:${encodeURIComponent(ip)}`;
    const chaveDia = `hv:tts:daily:${dia}`;
    const dados = await upstashPipeline([
      ["SET", chaveIp, "0", "NX", "EX", "3600"],
      ["INCR", chaveIp],
      ["SET", chaveDia, "0", "NX", "EX", "172800"],
      ["INCR", chaveDia],
    ]);
    const porIp = Number(dados[1]?.result || 0);
    const porDia = Number(dados[3]?.result || 0);
    return porIp <= LIMITE_TTS && porDia <= LIMITE_DIARIO_TTS;
  } catch (e) {
    if (ehProducao()) throw e;
    return rateLimitMemoriaTts(ip);
  }
}

function ipTts(req) {
  const real = String(req.headers["x-real-ip"] || "").trim();
  if (real) return real.split(",")[0].trim();
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string") {
    const partes = xff.split(",").map((p) => p.trim()).filter(Boolean);
    if (partes.length) return partes[partes.length - 1];
  }
  return "anon";
}
module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { erro: "Use POST." });
  }
  if (!mesmaOrigem(req)) return json(res, 403, { erro: "Origem não permitida." });
  if (!iaAtiva()) return json(res, 503, { erro: " A Inteligência Artificial está desligada." });
  if (!tipoJson(req)) return json(res, 415, { erro: "Content-Type deve ser application/json." });
  let limitesOk;
  try {
    limitesOk = await consumirLimitesTts(ipTts(req));
  } catch (e) {
    console.error("Upstash tts:", mascararSegredos(e.message));
    return json(res, 503, { erro: " Narração indisponível no momento." });
  }
  if (!limitesOk) {
    res.setHeader("Retry-After", "3600");
    return json(res, 429, { erro: " Muitas narrações. Aguarde um pouco." });
  }
  if (!CHAVE) {
    const corpoSemChave = { erro: " Narração não configurada." };
    if (!ehProducao()) corpoSemChave.detalhe = "ELEVENLABS_API_KEY vazia.";
    return json(res, 503, corpoSemChave);
  }

  let body;
  try {
    const bruto = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
    if (Buffer.byteLength(bruto, "utf8") > 32768) return json(res, 400, { erro: " Texto muito grande." });
    body = JSON.parse(bruto);
  } catch {
    return json(res, 400, { erro: " JSON inválido." });
  }

  if (typeof body.text !== "string") return json(res, 400, { erro: " Texto inválido (máx. 2000 caracteres)." });
  const texto = body.text.trim();
  if (!texto || texto.length > 2000) return json(res, 400, { erro: " Texto inválido (máx. 2000 caracteres)." });
  if (!SEGREDO) {
    const corpoSemSegredo = { erro: " Narração não configurada." };
    if (!ehProducao()) corpoSemSegredo.detalhe = "IA_SIGNING_SECRET vazia.";
    return json(res, 503, corpoSemSegredo);
  }
  if (!assinaturaValida(texto, String(body.assinatura || ""), Number(body.expira || 0))) {
    return json(res, 403, { erro: " Resposta expirada para narração." });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const resposta = await fetch(`${BASE}/v1/text-to-speech/${encodeURIComponent(VOZ)}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": CHAVE,
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: texto,
        model_id: MODELO,
        output_format: FORMATO,
        voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true },
      }),
      signal: controller.signal,
    });

    if (!resposta.ok) {
      const cru = await resposta.text().catch(() => "");
      let detalhe = mascararSegredos(cru.replace(/\s+/g, " ")).trim().slice(0, 160);
      try {
        const d = JSON.parse(cru);
        detalhe = (d.detail && (d.detail.message || d.detail)) || d.message || detalhe;
      } catch {}
      console.error("ElevenLabs:", resposta.status, mascararSegredos(detalhe).slice(0, 120));
      const corpoErroTts = { erro: " Não foi possível narrar a resposta." };
      if (!ehProducao()) {
        corpoErroTts.detalhe = `${resposta.status}${detalhe ? " · " + mascararSegredos(String(detalhe)).slice(0, 120) : ""}`;
        corpoErroTts.codigo = resposta.status;
      }
      return json(res, resposta.status === 429 ? 429 : 502, corpoErroTts);
    }

    res.statusCode = 200;
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    const tamanho = resposta.headers.get("content-length");
    if (tamanho) res.setHeader("Content-Length", tamanho);
    const buffer = Buffer.from(await resposta.arrayBuffer());
    res.end(buffer);
  } catch (e) {
    if (!res.headersSent) {
      if (e.name === "AbortError") return json(res, 504, { erro: " A narração demorou demais." });
      console.error("tts:", e.message);
      return json(res, 502, { erro: " Não foi possível narrar a resposta." });
    }
    res.end();
  } finally {
    clearTimeout(timeout);
  }
};
