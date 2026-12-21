# HostVille-Regras

Documentação do HostVille GVRP (regras, comandos dos bots, ajuda) com chat de IA ancorado no conteúdo. Visual Linear Docs, dark/light automático, GSAP embutido e favicon dos prédios (versão clara/escura).

## Estrutura

```
HostVille-Regras/
├── index.html                  # página única + painel da IA
├── 404.html                    # página de erro no mesmo estilo
├── site.webmanifest            # PWA instalável (standalone)
├── favicon.svg                 # favicon dos prédios (tema claro)
├── favicon-dark.svg            # favicon dos prédios brancos (tema escuro)
├── favicon.ico
├── apple-touch-icon.png
├── icon-192.png / icon-512.png / maskable-512.png
├── api/chat.js                 # função Vercel (NVIDIA NIM, streaming)
├── conhecimento/
│   ├── base.md                 # base de conhecimento usada no prompt
│   └── gerar-base.py           # regenera base.md a partir de conteudo/
├── conteudo/                   # JSONs carregados pelo index.html (e usados na base)
│   ├── regras.json
│   ├── comandos.json
│   └── ajuda.json
├── vercel.json
├── .env.example
├── .gitignore
├── DEPLOY.md
└── README.md
```

## Rodar localmente

```bash
cd HostVille-Regras
node servidor-dev.js
# http://localhost:8080/
# servidor-dev.js reinicia automaticamente ao mudar QUALQUER arquivo, inclusive .env
```

O `servidor-local.js` serve os arquivos e usa o `api/chat.js` de verdade — **sem respostas pré-definidas**.

### Configurar a IA

1. Abra `.env` e cole sua chave NVIDIA NIM em `NVIDIA_API_KEY=` (ela começa com `nvapi-`).
2. Reinicie o servidor (`Ctrl+C` e `node servidor-local.js` novamente).
3. Abra o site, clique em **Converse com a IA** e use uma das 4 perguntas sugeridas.

### Pensamento do modelo

Com `IA_THINKING=low`, o Nemotron gera um trace curto de raciocínio. A página captura esse trace e mostra um bloco **Pensamento** colapsado acima da resposta; clique para expandir. O orçamento do pensamento é `IA_THINKING_BUDGET` e precisa ser menor que `IA_MAX_TOKENS` (o modelo compartilha o mesmo limite de tokens).

Sem a chave, o chat mostra "IA indisponível no momento" — comportamento esperado.

### Narração (TTS)

O botão **ouvir** usa ElevenLabs. Preencha no `.env`:

```
ELEVENLABS_API_KEY=
ELEVENLABS_BASE_URL=https://api.elevenlabs.io
ELEVENLABS_MODEL=eleven_v4
ELEVENLABS_VOICE_ID=SAz9YHcvj6GT2YYXdXww
ELEVENLABS_OUTPUT_FORMAT=mp3_44100_128
```

Depois reinicie `node servidor-local.js`. A chave fica só no servidor; o navegador chama `/api/tts`.
O `.env` está no `.gitignore` e nunca vai para o GitHub.

### Limites, Upstash e assinatura

O chat envia somente perguntas do usuário (`role: "user"`); mensagens `assistant` vindas do cliente são rejeitadas. A resposta final é assinada no servidor (`IA_SIGNING_SECRET`) e o TTS só narra texto com assinatura válida e não expirada. Em produção, `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` são obrigatórios para os limites por IP e tetos diários (`IA_DAILY_LIMIT=800`, `TTS_DAILY_LIMIT=150`); sem eles ou com falha do Upstash, as APIs recusam a chamada.

O servidor local escuta em `127.0.0.1` por padrão e serve apenas os arquivos públicos permitidos; `HOST=0.0.0.0` só quando definido explicitamente.

## Regenerar a base de conhecimento

```bash
python3 conhecimento/gerar-base.py
```

## Chat de IA

- Item **"Converse com a IA"** no menu lateral; no mobile, botão **IA** na barra inferior.
- Painel lateral no desktop, tela cheia no mobile.
- Responde **somente** sobre o conteúdo do servidor; tudo fora da documentação é recusado.
- Thinking desligado por padrão (`IA_THINKING=none`), configurável por env.

Variáveis em `.env.example`. A chave fica só no servidor.

## Publicar

Veja `DEPLOY.md`. URL final: `https://seu-dominio.vercel.app/`.

## Segurança

Veja `SEGURANCA.md` — rotação de chaves, endpoints protegidos, rate limit e headers.

## Liga/desliga da IA

`IA_ATIVA=0` / `false` / `no` / `nao` no `.env` desliga o módulo: o painel mostra um aviso pré-definido e as APIs `/api/chat` e `/api/tts` retornam `503`.
