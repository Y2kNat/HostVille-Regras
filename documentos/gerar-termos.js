const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const dados = JSON.parse(fs.readFileSync(path.join(RAIZ, 'conteudo', 'termos.json'), 'utf8'));
const destino = path.join(__dirname, 'termos.html');

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SIMBOLO = `<svg viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g transform="translate(-38.4 -35.84) scale(1.28)"><g transform="translate(2 2)"><path d="M32 220V116L68 84L104 116V220zM112 220V60L144 32L176 60V220zM184 220V136h40v84z"/></g></g></svg>`;

const renderBloco = (b) => {
    switch (b.tipo) {
        case 'texto': return `<p>${esc(b.texto)}</p>`;
        case 'subtitulo': return `<h4 class="subtitulo">${esc(b.texto)}</h4>`;
        case 'lista': return `<ul>${(b.itens || []).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
        case 'destaque': return `<blockquote class="destaque">${esc(b.texto)}</blockquote>`;
        case 'alerta': return `<div class="chamada">${b.titulo ? `<strong class="chamada-titulo">${esc(b.titulo)}</strong>` : ''}<p>${esc(b.texto)}</p></div>`;
        case 'tabela': {
            const cabecalho = (b.cabecalho || []).length ? `<thead><tr>${b.cabecalho.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>` : '';
            const linhas = (b.linhas || []).map((l) => `<tr>${l.map((c, i) => i === 0 ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`).join('')}</tr>`).join('');
            return `<div class="tabela-wrap"><table class="tabela">${cabecalho}<tbody>${linhas}</tbody></table></div>`;
        }
        default: return '';
    }
};

const renderSecao = (s, docId, i) => {
    const id = `${docId}-${i + 1}`;
    const titulo = s.titulo ? `<h3 class="secao-titulo">${s.numero ? `<span class="secao-numero">${esc(s.numero)}</span>` : ''}<span>${esc(s.titulo)}</span></h3>` : '';
    return `<section class="secao" id="${esc(id)}">${titulo}${(s.blocos || []).map(renderBloco).join('\n')}</section>`;
};

const renderDocumento = (d, di) => {
    const rotulo = `Documento ${String(di + 1).padStart(2, '0')}`;
    const secoes = d.secoes.map((s, i) => renderSecao(s, d.id, i)).join('\n');
    return `<section class="documento" id="doc-${esc(d.id)}">
      <header class="doc-cabecalho">
        <span class="doc-rotulo">${rotulo}</span>
        <h2 class="doc-titulo">${esc(d.titulo)}</h2>
        <p class="doc-resumo">${esc(d.resumo)}</p>
      </header>
      ${secoes}
    </section>`;
};

const indiceGrupo = (d) => `<div class="indice-grupo">
      <h3>${esc(d.titulo)}</h3>
      <ol>${d.secoes.filter((s) => s.titulo).map((s) => `<li><span class="indice-num">${esc(s.numero)}</span><span>${esc(s.titulo)}</span></li>`).join('')}</ol>
    </div>`;

const documentos = dados.documentos.map(renderDocumento).join('\n');
const indice = dados.documentos.map(indiceGrupo).join('\n');

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>HostVille • BOT — Termos de Uso e Política de Privacidade</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Nunito:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
  :root{
    --bg:#ffffff; --bg-1:#f9f8f9; --bg-2:#f4f2f4;
    --border:#e9e8ea; --border-2:#e4e2e4; --border-3:#dcdbdd;
    --text:#282a30; --text-2:#3c4149; --text-3:#6f6e77; --text-4:#6f6d78;
    --escuro:#08090a; --claro:#f7f8f8;
    --ouro:#f1c40f;
    --sans:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
    --nunito:"Nunito",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  }
  *{box-sizing:border-box}
  html{-webkit-text-size-adjust:100%}
  body{margin:0;background:#e9e9ec;color:var(--text-2);font-family:var(--sans);font-size:10.4pt;line-height:1.55;letter-spacing:-.011em;-webkit-font-smoothing:antialiased}
  .folha{width:210mm;max-width:100%;margin:24px auto;padding:20mm 17mm 18mm;background:var(--bg);box-shadow:0 1px 3px rgba(0,0,0,.12),0 12px 40px rgba(0,0,0,.10)}

  h1,h2,h3,h4,strong,b,.capa-marca,.tabela tbody th{font-family:var(--nunito)}
  .capa{position:relative;overflow:hidden;display:flex;flex-direction:column;min-height:250mm;padding:16mm;background:var(--escuro);color:var(--claro);break-after:page}
  .capa::before{content:"";position:absolute;inset:0;background:
    radial-gradient(520px 340px at 82% 88%,rgba(241,196,15,.16),transparent 68%),
    radial-gradient(700px 420px at 8% -8%,rgba(255,255,255,.07),transparent 60%)}
  .capa::after{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px);background-size:44px 44px;-webkit-mask-image:radial-gradient(ellipse 70% 60% at 30% 40%,#000 10%,transparent 80%);mask-image:radial-gradient(ellipse 70% 60% at 30% 40%,#000 10%,transparent 80%)}
  .capa > *{position:relative;z-index:1}
  .capa-simbolo{width:56px;height:56px;fill:var(--claro)}
  .capa-marca{margin:22px 0 0;font-size:19px;font-weight:800;letter-spacing:-.03em;color:var(--claro)}
  .capa-marca span{color:var(--claro);font-weight:400;padding:0 6px}
  .capa h1{margin:auto 0 0;font-size:38px;line-height:1.06;letter-spacing:-.035em;font-weight:600;color:var(--claro);max-width:135mm}
  .capa-sub{margin:14px 0 0;font-size:12.5px;color:#a3a8b2}

  .indice{break-after:page}
  .indice > h2{margin:0 0 18px;font-size:20px;letter-spacing:-.02em;color:var(--text);font-weight:600}
  .indice-grupo{margin:0 0 22px;padding:14px 16px;border:1px solid var(--border);border-radius:8px;background:var(--bg-1);break-inside:avoid}
  .indice-grupo h3{margin:0 0 10px;font-size:11px;font-family:var(--nunito);font-weight:500;letter-spacing:.08em;text-transform:uppercase;color:var(--text-4)}
  .indice-grupo ol{margin:0;padding:0;list-style:none;columns:2;column-gap:26px}
  .indice-grupo li{display:flex;gap:8px;padding:2.5px 0;font-size:9.4pt;color:var(--text-2);break-inside:avoid}
  .indice-num{flex:none;width:18px;font-family:var(--nunito);font-size:8pt;color:var(--text-4);padding-top:2px}

  .documento + .documento{break-before:page}
  .doc-cabecalho{margin:0 0 24px;padding-bottom:18px;border-bottom:1px solid var(--border)}
  .doc-rotulo{display:inline-block;margin-bottom:10px;padding:2px 8px;border:1px solid var(--border-2);border-radius:4px;font-family:var(--nunito);font-size:8pt;letter-spacing:.1em;text-transform:uppercase;color:var(--text-4)}
  .doc-titulo{margin:0;font-size:27px;line-height:1.1;letter-spacing:-.03em;font-weight:600;color:var(--text)}
  .doc-resumo{margin:8px 0 0;font-size:11.5px;color:var(--text-3)}

  .secao{margin:24px 0 0}
  .secao-titulo{display:flex;align-items:baseline;gap:10px;margin:0 0 10px;font-size:14px;line-height:1.3;font-weight:600;letter-spacing:-.015em;color:var(--text);break-after:avoid}
  .secao-numero{flex:none;font-family:var(--nunito);font-size:8.6pt;font-weight:400;letter-spacing:.04em;color:var(--text-4);border:1px solid var(--border-2);border-radius:4px;padding:1px 5px}
  .secao p{margin:8px 0 0;color:var(--text-2)}
  .secao ul{margin:8px 0 0;padding-left:19px;color:var(--text-2)}
  .secao li{margin:3px 0}
  .subtitulo{margin:18px 0 2px;font-size:12px;font-weight:600;color:var(--text);break-after:avoid}
  .chamada{margin:12px 0 0;padding:10px 14px;background:var(--bg-1);border:1px solid var(--border);border-left:3px solid var(--ouro);border-radius:6px;break-inside:avoid}
  .chamada-titulo{display:block;margin-bottom:2px;font-family:var(--nunito);font-size:8.4pt;font-weight:500;letter-spacing:.07em;text-transform:uppercase;color:var(--text-4)}
  .chamada p{margin:0;color:var(--text-2)}
  .destaque{margin:14px 0 0;padding:2px 0 2px 14px;border-left:2px solid var(--border-3);color:var(--text);break-inside:avoid}
  .tabela-wrap{margin:10px 0 0;overflow-x:auto;border:1px solid var(--border);border-radius:6px;break-inside:avoid}
  .tabela{width:100%;border-collapse:collapse;font-size:9.2pt;line-height:1.45}
  .tabela th{text-align:left;font-family:var(--nunito);font-size:7.6pt;font-weight:500;letter-spacing:.07em;text-transform:uppercase;color:var(--text-4);background:var(--bg-2);border-bottom:1px solid var(--border-2);padding:6px 9px}
  .tabela td{padding:6px 9px;border-bottom:1px solid #eeedef;vertical-align:top;color:var(--text-2)}
  .tabela tbody th{width:1%;white-space:nowrap;text-align:left;font-weight:500;font-size:9.2pt;letter-spacing:0;text-transform:none;color:var(--text);background:transparent;border-bottom:1px solid #eeedef;padding:6px 9px}
  .tabela tr:last-child td,.tabela tr:last-child th{border-bottom:0}

  .nota-documento{margin:30px 0 0;padding-top:14px;border-top:1px solid var(--border);font-family:var(--nunito);font-size:8pt;line-height:1.6;color:var(--text-4)}

  @media print{
    @page{size:A4;margin:20mm 17mm 18mm}
    body{background:#fff;font-size:10.2pt}
    .folha{width:auto;max-width:none;margin:0;padding:0;box-shadow:none}
    .capa{min-height:auto;height:calc(297mm - 20mm - 18mm);padding:14mm}
    .capa h1{font-size:34px}
    .indice-grupo,.chamada,.tabela-wrap,.destaque{break-inside:avoid}
    .doc-cabecalho{break-after:avoid}
    a{color:inherit;text-decoration:none}
  }
</style>
</head>
<body>
<div class="folha">

  <section class="capa">
    <div class="capa-simbolo-wrap">${SIMBOLO.replace('<svg ', '<svg class="capa-simbolo" ')}</div>
    <p class="capa-marca">HostVille <span>•</span> BOT</p>
    <h1>Termos de Uso<br>e Política de Privacidade</h1>
    <p class="capa-sub">Documento oficial da comunidade HostVille GVRP</p>
  </section>

  <section class="indice">
    <h2>Neste documento</h2>
    ${indice}
  </section>

  ${documentos}

  <p class="nota-documento">${esc(dados.meta.nota)}</p>

</div>
</body>
</html>
`;

fs.writeFileSync(destino, html, 'utf8');
console.log('✅ HTML gerado:', path.relative(RAIZ, destino));

if (process.argv.includes('--pdf')) {
    const { execFileSync } = require('child_process');
    const os = require('os');
    let chromium;
    try {
        ({ chromium } = require('playwright'));
    } catch {
        ({ chromium } = require(path.join(RAIZ, '..', 'dashboard', 'node_modules', 'playwright')));
    }
    (async () => {
        const navegador = await chromium.launch();
        const pagina = await navegador.newPage();
        await pagina.goto('file://' + destino, { waitUntil: 'networkidle' });

        const temporario = fs.mkdtempSync(path.join(os.tmpdir(), 'hostville-termos-'));
        const completo = path.join(temporario, 'completo.pdf');
        const capa = path.join(temporario, 'capa.pdf');
        const pdf = path.join(__dirname, 'termos-hostville-bot.pdf');

        await pagina.pdf({
            path: completo,
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true,
            displayHeaderFooter: true,
            headerTemplate: '<div></div>',
            footerTemplate: `<div style="width:100%;padding:0 17mm;display:flex;justify-content:space-between;font-family:Nunito,Arial,sans-serif;font-size:7.5pt;color:#8a8f98"><span>HostVille • BOT · Termos de Uso e Política de Privacidade</span><span>página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`
        });

        await pagina.addStyleTag({ content: '@page{size:A4;margin:0} .folha{width:auto;max-width:none;margin:0;padding:0;box-shadow:none} .folha > *:not(.capa){display:none} .capa{height:297mm;min-height:297mm;padding:20mm}' });
        await pagina.pdf({ path: capa, format: 'A4', printBackground: true, preferCSSPageSize: true });

        execFileSync('pdfseparate', ['-f', '2', completo, path.join(temporario, 'pagina-%d.pdf')]);
        const paginas = fs.readdirSync(temporario)
            .filter((f) => /^pagina-\d+\.pdf$/.test(f))
            .sort((a, b) => parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10))
            .map((f) => path.join(temporario, f));
        execFileSync('pdfunite', [capa, ...paginas, pdf]);
        fs.rmSync(temporario, { recursive: true, force: true });

        await navegador.close();
        console.log('✅ PDF gerado:', path.relative(RAIZ, pdf));
    })();
}
