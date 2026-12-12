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

const CHAVE = process.env.ELEVENLABS_API_KEY || "";
const BASE = (process.env.ELEVENLABS_BASE_URL || "https://api.elevenlabs.io").replace(/\/$/, "");
const MODELO = process.env.ELEVENLABS_MODEL || "eleven_v4";
const VOZ = process.env.ELEVENLABS_VOICE_ID || "SAz9YHcvj6GT2YYXdXww";
const FORMATO = process.env.ELEVENLABS_OUTPUT_FORMAT || "mp3_44100_128";
const LIMITE_TTS = Number(process.env.TTS_RATE_LIMIT || 10);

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
function rateLimitTts(ip) {
  const agora = Date.now();
  const hora = 60 * 60 * 1000;
  let j = janelasTts.get(ip);
  if (!j || agora - j.inicio > hora) { j = { inicio: agora, count: 0 }; janelasTts.set(ip, j); }
  j.count += 1;
  if (janelasTts.size > 2000) {
    for (const [k, v] of janelasTts) if (agora - v.inicio > hora) janelasTts.delete(k);
  }
  return j.count <= LIMITE_TTS;
}
function ipTts(req) {
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string") return xff.split(",")[0].trim();
  return String(req.headers["x-real-ip"] || "") || "anon";
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { erro: "Use POST." });
  }
  if (!mesmaOrigem(req)) return json(res, 403, { erro: "Origem não permitida." });
  if (!iaAtiva()) return json(res, 503, { erro: " A Inteligência Artificial está desligada." });
  if (!tipoJson(req)) return json(res, 415, { erro: "Content-Type deve ser application/json." });
  if (!rateLimitTts(ipTts(req))) {
    res.setHeader("Retry-After", "3600");
    return json(res, 429, { erro: " Muitas narrações. Aguarde um pouco." });
  }
  if (!CHAVE) return json(res, 503, { erro: " Narração não configurada.", detalhe: "ELEVENLABS_API_KEY vazia." });

  let body;
  try {
    const bruto = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
    if (Buffer.byteLength(bruto, "utf8") > 32768) return json(res, 400, { erro: " Texto muito grande." });
    body = JSON.parse(bruto);
  } catch {
    return json(res, 400, { erro: " JSON inválido." });
  }

  const texto = String(body.text || "").trim();
  if (!texto || texto.length > 2000) return json(res, 400, { erro: " Texto inválido (máx. 2000 caracteres)." });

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
      let detalhe = cru.replace(/\s+/g, " ").trim().slice(0, 160);
      try {
        const d = JSON.parse(cru);
        detalhe = (d.detail && (d.detail.message || d.detail)) || d.message || detalhe;
      } catch {}
      console.error("ElevenLabs:", resposta.status, detalhe.slice(0, 120));
      return json(res, resposta.status === 429 ? 429 : 502, {
        erro: " Não foi possível narrar a resposta.",
        detalhe: `${resposta.status}${detalhe ? " · " + String(detalhe).slice(0, 120) : ""}`,
      });
    }

    res.statusCode = 200;
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Length", resposta.headers.get("content-length") || "");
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
