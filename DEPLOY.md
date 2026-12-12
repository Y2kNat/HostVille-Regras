# Deploy no Vercel

Site estático com uma função serverless (`api/chat.js`) para o chat de IA e um servidor local (`servidor-local.js`) para testar sem Vercel. Sem build, sem framework.

Para testar localmente com a IA real: configure `NVIDIA_API_KEY` no `.env` e rode `node servidor-dev.js` (reinicia ao mudar qualquer arquivo, inclusive .env).

## Arquivos

| Arquivo | Função |
|---|---|
| `index.html` | Página única — serve na raiz `/` |
| `api/chat.js` | Função Vercel: chama NVIDIA NIM e faz streaming |
| `conhecimento/base.md` | Base de conhecimento injetada no prompt |
| `conteudo/*.json` | Fonte original (usada por `gerar-base.py`) |
| `vercel.json` | `cleanUrls`, redirects, headers |
| `.env.example` | Modelo das variáveis |

## 1. GitHub

```bash
cd "HostVille-Regras"
git add -A
git commit -m "HostVille GVRP Docs - chat com IA"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/SEU-REPO.git
git push -u origin main
```

## 2. Vercel

1. https://vercel.com/new → **Import Git Repository**
2. **Framework Preset:** Other · **Root Directory:** `HostVille-Regras` (ou `.`) · **Build/Install:** vazios · **Output:** `.`
3. Antes de dar Deploy, configure as **Environment Variables**:

| Variável | Valor | Obrigatória |
|---|---|---|
| `NVIDIA_API_KEY` | `nvapi-...` | **sim** |
| `NVIDIA_MODEL` | `nvidia/nemotron-3.5-super-vl-120b-a12b` | não |
| `NVIDIA_BASE_URL` | `https://integrate.api.nvidia.com/v1` | não |
| `IA_THINKING` | `none` (ou `low` / `high`) | não |
| `IA_REASONING_EFFORT` | vazio (ou `none`/`low`/`medium`/`high`) | não |
| `IA_MAX_TOKENS` | `500` | não |
| `IA_RATE_LIMIT` | `20` | não |
| `ELEVENLABS_API_KEY` | chave da API de voz | não (para TTS) |
| `ELEVENLABS_BASE_URL` | `https://api.elevenlabs.io` | não |
| `ELEVENLABS_MODEL` | `eleven_v4` | não |
| `ELEVENLABS_VOICE_ID` | `SAz9YHcvj6GT2YYXdXww` | não |
| `ELEVENLABS_OUTPUT_FORMAT` | `mp3_44100_128` | não |

4. **Deploy**

## 3. Thinking

`IA_THINKING=none` desliga o raciocínio (`chat_template_kwargs.enable_thinking=false`). `low` e `high` ligam com intensidades diferentes. **Alguns modelos NIM ignoram esses flags** — se aparecer texto de raciocínio, use `IA_REASONING_EFFORT=none` ou troque o modelo. Tokens de raciocínio nunca são enviados ao navegador.

Se o modelo não existir ou a API recusar, o chat mostra o **código e o motivo** (ex.: `404 · Model '...' not found`) com um botão **Tentar novamente**. Confira `NVIDIA_MODEL` nas env vars.

## 4. Web Analytics

Abra **Analytics → Enable** e visite o site. O snippet de HTML puro já está no `<head>` e só carrega em domínio publicado.

## 5. URL

- `https://seu-dominio.vercel.app/` → página principal
- `/index`, `/index.html` e `/index-barra-inferior` → `/`
- `/api/chat` → função da IA

## 6. Teste pós-deploy

- Abra o site; clique em **Converse com a IA** no menu (ou **IA** no celular).
- Pergunte "Como registro meu veículo?" — deve responder com base na documentação.
- Pergunte algo fora do tema — deve recusar.
- Teste desktop/mobile, temas claro/escuro, busca e navegação.

## Segurança

Antes de publicar, siga `SEGURANCA.md` (rotação de chaves e checagem de segredos no repo).
