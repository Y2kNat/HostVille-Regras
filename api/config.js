const VALORES_OFF = new Set(["false", "off", "0", "no", "nao"]);

function iaAtiva() {
  const valor = String(process.env.IA_ATIVA || "true").trim().toLowerCase();
  return !VALORES_OFF.has(valor);
}

module.exports = async function handler(req, res) {
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify({ iaAtiva: iaAtiva() }));
};
