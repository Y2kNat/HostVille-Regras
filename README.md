# HostVille-Regras

Documentação do HostVille GVRP (regras, comandos dos bots e ajuda) em estilo Linear Docs. Site **estático**, com um único `index.html`.

## Estrutura

```
HostVille-Regras/
├── index.html      # página única (tudo embutido: conteúdo, fontes, GSAP e favicon)
├── vercel.json     # URLs limpas, redirects e headers
├── .gitignore
├── DEPLOY.md       # passo a passo GitHub → Vercel
└── README.md
```

Não há build, backend, JSON externo, fontes externas (exceto Inter via Google Fonts) nem dependências. O favicon é um SVG de estrada curva embutido no `<head>`.

## Rodar localmente

```bash
cd HostVille-Regras
python3 -m http.server 8080
# http://localhost:8080/
```

O HTML também abre direto com duplo clique (`file://`).

## Navegação mobile

A barra inferior some ao rolar para baixo e volta ao subir; quando ela some, aparece o hambúrguer para abrir o menu.

## Publicar

Veja `DEPLOY.md`. URL final: `https://seu-dominio.vercel.app/`.
