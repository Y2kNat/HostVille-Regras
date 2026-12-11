# Deploy no Vercel

Pasta mínima: **um único `index.html`** com todo o conteúdo, fontes, GSAP e favicon embutidos. Sem build, backend ou variáveis de ambiente.

## Arquivos

| Arquivo | Função |
|---|---|
| `index.html` | Página única — serve na raiz `/` |
| `vercel.json` | `cleanUrls`, redirects de `/index*` → `/`, headers |
| `.gitignore` | Exclui artefatos locais |
| `README.md`, `DEPLOY.md` | Documentação |

## 1. GitHub

```bash
cd "HostVille-Regras"
git add -A
git commit -m "HostVille GVRP Docs - site estatico"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/SEU-REPO.git
git push -u origin main
```

## 2. Vercel

1. https://vercel.com/new → **Import Git Repository**
2. Configure: **Framework Preset:** Other · **Root Directory:** `HostVille-Regras` (ou `.`) · **Build/Install:** vazios · **Output:** `.`
3. **Deploy**

## 3. URL

- `https://seu-dominio.vercel.app/` → página principal
- `/index`, `/index.html` e `/index-barra-inferior` redirecionam para `/`

Para domínio próprio: **Project Settings → Domains**.

## Teste pós-deploy

PC: sidebar fixa. Celular: barra inferior some ao rolar e hambúrguer aparece. Busca com `/` ou `Ctrl K`, temas claro/escuro/auto.
