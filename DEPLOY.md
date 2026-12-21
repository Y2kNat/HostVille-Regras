# Deploy no Vercel

Site estático com uma função serverless (`api/chat.js`) para o chat de IA e um servidor local (`servidor-local.js`) para testar sem Vercel. Sem build, sem framework.

Para testar localmente com a IA real: configure `NVIDIA_API_KEY` no `.env` e rode `node servidor-dev.js` (reinicia ao mudar qualquer arquivo, inclusive .env).

## Arquivos

| Arquivo | Função |
|---|---|
| `index.html` | Página única — serve na raiz `/` |
| `api/chat.js` | Função Vercel: chama NVIDIA NIM e faz streaming |
| `conhecimento/base.md` | Base de conhecimento injetada no prompt |
| `conteudo/*.json` | Conteúdo do site (carregado pelo `index.html`) e da base da IA |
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
| `IA_THINKING` | `auto` (ou `none` / `low` / `high`) | não |
| `IA_ATIVA` | `true` (`0`/`false`/`no`/`nao` desligam; `1`/`true`/`sim`/`yes` ligam) | não |
| `IA_MAX_TOKENS` | `4096` | não |
| `IA_RATE_LIMIT` | `20` | não |
| `IA_DAILY_LIMIT` | `800` | **sim, em produção** |
| `UPSTASH_REDIS_REST_URL` | URL REST do Upstash | **sim, em produção** |
| `UPSTASH_REDIS_REST_TOKEN` | token REST do Upstash | **sim, em produção** |
| `IA_SIGNING_SECRET` | segredo HMAC das respostas/TTS | **sim, para TTS** |
| `TTS_RATE_LIMIT` | `10` | não |
| `TTS_DAILY_LIMIT` | `150` | não |
| `ELEVENLABS_API_KEY` | chave da API de voz | não (para TTS) |
| `ELEVENLABS_BASE_URL` | `https://api.elevenlabs.io` | não |
| `ELEVENLABS_MODEL` | `eleven_v4` | não |
| `ELEVENLABS_VOICE_ID` | `SAz9YHcvj6GT2YYXdXww` | não |
| `ELEVENLABS_OUTPUT_FORMAT` | `mp3_44100_128` | não |

4. **Deploy**

## 3. Thinking


Se o modelo não existir ou a API recusar, em produção o chat mostra apenas uma mensagem genérica (sem código nem detalhe do provedor) com um botão **Tentar novamente**; o detalhe fica só no log do servidor. Confira `NVIDIA_MODEL` nas env vars. Sem Upstash configurado ou com o Upstash fora do ar, chat e TTS recusam a chamada em produção.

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
