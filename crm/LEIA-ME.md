# Área da Diretoria (CRM) — versão Vercel + Supabase

Adaptação do pacote original (Cloudflare Workers + R2, ver `LEIA-ME-original-cloudflare.md`) para a
hospedagem atual do site: Vercel, com DNS no Registro.br. O domínio e o DNS não precisam mudar.

## Como está montado

| Parte | Onde fica |
|---|---|
| Telas do CRM (login, ativação, painel) | `diretoria/` — arquivos estáticos servidos pela Vercel em `/diretoria/` |
| Servidor (login, convites, carteiras) | `api/diretoria.mjs` + `api/_lib/crm-core.mjs` (gerado) — atende `/diretoria/api/*` pela regra do `vercel.json` |
| Regras de carteira e parceria | `crm/access.mjs` — **igual ao pacote original** |
| Login, senha e convites | Supabase Auth, projeto dedicado `durar-diretoria` |
| Registros e anexos (substitui o R2) | Supabase, schema `private` (fora da API pública), via funções `crm_get`/`crm_put` protegidas por segredo |
| Envio do convite | Edge Function `crm-admin` (Supabase) + Resend, remetente `diretoria@durarengenharia.com.br` |

A chave de administrador do Supabase nunca sai do Supabase. A Vercel guarda só o segredo do servidor
do CRM; o banco guarda apenas o hash dele. A chave do Resend fica no Vault do Supabase.

## Variáveis de ambiente na Vercel (projeto durar-site)

- `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` — endereço e chave pública do projeto `durar-diretoria`
- `CRM_SERVER_SECRET` — segredo do servidor (sensível)
- `FELIPE_AUTH_UID` — identificador da conta do Felipe (administrador dos convites)
- `LUMA_EMAIL` — e-mail corporativo da Luma, só quando confirmado

Depois de mudar uma variável, é preciso publicar de novo (redeploy) para valer.

## Mudanças em relação ao pacote

- `worker.mjs`: não serve mais as telas (a Vercel serve) e recebe o endereço público pela função.
- `auth.mjs`: convite pela Edge Function `crm-admin` em vez da chave service_role na hospedagem.
- `store.mjs` (novo): imita `get`/`head`/`put` com condições do R2 sobre o Supabase.
- Correção no front-end: a função `history()` do CRM encobria o `window.history` do navegador e
  quebrava a página de ativação do convite. Renomeada para `historyBlock()`.
- Limite de 4 MB por anexo (a Vercel aceita até 4,5 MB por envio), com aviso na tela.
- Nome exibido: "Felipe Casa Nova".
- Painel "Com quem falar hoje": retornos atrasados, de hoje e próximos (cliente, atividade combinada e data);
  clicar abre a ficha com o retorno combinado e o campo "Resultado do contato de hoje".
- Aviso discreto "Agendar retorno" para fichas em Proposta enviada ou Em negociação sem data (não bloqueia).
- Importação: mesmo e-mail em condomínios diferentes entra nos dois, marcado "Conferir e-mail".
- Valores em reais padronizados: 1500, 1.500 e 1.500,00 viram R$ 1.500,00.

## Testes

```sh
sh crm/test/run-all.sh                       # regras + servidor completo com Supabase simulado
node crm/test/local-server.mjs 8787 &        # site + CRM localmente, imitando a Vercel
python3 crm/test/browser_test.py /tmp/shots  # roteiro no navegador (Playwright)
python3 crm/test/ciclo_test.py /tmp/shots    # ciclo comercial completo (reinicie o servidor local antes)
```

Ao editar `crm/*.mjs`, rode `node crm/build.mjs` para gerar `api/_lib/crm-core.mjs` de novo.
A pasta `crm/` não vai para o ar (`.vercelignore`).
