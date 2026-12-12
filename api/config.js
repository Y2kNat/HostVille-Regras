function iaAtiva() {
  const valor = String(process.env.IA_ATIVA || "true").trim().toLowerCase();
  if (["0", "false", "no", "nao", "off", "n"].includes(valor)) return false;
  if (["1", "true", "sim", "yes", "on", "s", "y"].includes(valor)) return true;
  return true;
}


module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify({ erro: "Use GET." }));
    return;
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify({ iaAtiva: iaAtiva() }));
};
