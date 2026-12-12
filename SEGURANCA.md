# Segurança — HostVille Docs

## Rotação de chaves (IMPORTANTE)

A chave da **ElevenLabs** foi colada em uma conversa. Trate-a como **comprometida**:

1. Acesse https://elevenlabs.io/app/settings/api-keys e **revogue** a chave antiga.
2. Gere uma nova chave e cole apenas em:
   - `.env` local: `ELEVENLABS_API_KEY=...`
   - Vercel: **Project Settings → Environment Variables → ELEVENLABS_API_KEY**
3. Reinicie o servidor local (`node servidor-dev.js`) e faça um novo deploy.
4. **Nunca** cole chaves no chat, em issues ou em arquivos versionados.

O mesmo vale para `NVIDIA_API_KEY`: se ela apareceu em algum lugar fora do `.env`, rotacione em https://build.nvidia.com.

O repositório **não contém chaves**: `.env` está no `.gitignore`. Uma varredura dos arquivos staged confirmou isso.

## O que foi endurecido

### APIs (`api/chat.js`, `api/tts.js`)
- **Mesma origem**: requisições com `Origin` de outro domínio ou `Sec-Fetch-Site: cross-site` recebem `403`.
- **Content-Type**: só `application/json` (`415` caso contrário).
- **Limite de tamanho**: body até 32 KB; mensagem até 1000 caracteres; histórico até 8 mensagens e 6000 caracteres; texto de TTS até 2000 caracteres.
- **Rate limit por IP**:
  - IA: `IA_RATE_LIMIT` (padrão 20/h).
  - TTS: `TTS_RATE_LIMIT` (padrão 10/h).
  - Tentativas automáticas de retry **não** contam como novas requisições.
- **Erros sem vazamento**: detalhes do provedor são curtos e chaves são mascaradas; nada de stack trace.
- **Sem log de conteúdo** das mensagens.

### Navegador
- CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` em `vercel.json` e no servidor local.
- Markdown da resposta é escapado antes de virar HTML; nada de `innerHTML` com texto cru.
- Favicon, fontes e imagens usam `data:`/`blob:` liberados explicitamente na CSP.

## Variáveis sensíveis

| Variável | Onde fica |
|---|---|
| `NVIDIA_API_KEY` | `.env` local + Environment Variables do Vercel |
| `ELEVENLABS_API_KEY` | `.env` local + Environment Variables do Vercel |

As outras variáveis (`NVIDIA_MODEL`, `IA_THINKING`, `ELEVENLABS_VOICE_ID`, etc.) não são segredos e podem ficar no `.env.example`.

## Antes de publicar

```bash
git add -A
git status --short          # confira: nenhum .env na lista
git diff --cached | grep -E 'sk_[a-f0-9]{20,}|nvapi-[A-Za-z0-9_-]{20,}'  # não deve imprimir nada
```

## Flag da IA

`IA_ATIVA` controla o módulo (padrão `true`; aceita `1`/`true`/`sim`/`yes` e `0`/`false`/`no`/`nao`). Com `0`, `false`, `no` ou `nao`, o cliente exibe o texto pré-definido e as APIs recusam chamadas com `503`.
