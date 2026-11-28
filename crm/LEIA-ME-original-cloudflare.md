# Área da Diretoria da DURAR

## Para quem integra o site institucional

No menu institucional “Acesso da equipe”, incluir o CRM na mesma aba: `<a href="/diretoria/">Área da Diretoria</a>`. O pacote inclui a página de login, o CRM, as logos oficiais e o servidor. O navegador permanece no domínio da DURAR. A autenticação de e-mail e senha é feita entre o servidor e o Supabase Auth.

## Hospedagem considerada

A configuração fornecida usa Cloudflare Workers para atender somente /diretoria e /diretoria/* e um bucket privado R2 para os registros e anexos. O restante do site continua servido pela hospedagem institucional. Conferir primeiro se durarengenharia.com.br está em uma zona Cloudflare ativa e se o registro do domínio passa pelo proxy dessa zona. Se a hospedagem usa outro provedor de DNS, integrar pelo proxy da hospedagem atual ou adaptar o servidor ao ambiente dela. O frontend sozinho não implementa o controle de acesso. A aplicação utiliza HTTPS.

## Configurar na infraestrutura da DURAR

1. Habilitar e-mail e senha em um projeto Supabase dedicado à DURAR. Desabilitar cadastro público e configurar o SMTP de produção e o remetente da DURAR. Em Authentication > Email Templates > Invite user, usar o link abaixo. Configurar a duração dos convites na política de tokens de e-mail do projeto. Para o primeiro acesso, o responsável técnico convida somente casanova@durarengenharia.com.br pelo painel Supabase e copia o UUID do usuário criado para FELIPE_AUTH_UID antes de Felipe abrir o convite. Felipe escolhe a senha na própria página, entra e usa Gerenciar acessos para convidar Diego ou Luma. O servidor só aceita os e-mails previstos para cada sócio. Configurar LUMA_EMAIL apenas quando a DURAR confirmar o endereço. Em instalações anteriores com usuários já criados, conferir pessoalmente o UUID de cada conta antes de migrar: para os sócios já autorizados, gravar o UUID exato como texto no objeto privado invited/diego ou invited/luma do bucket. Não redefinir senhas de usuários existentes para migrar.
2. Na conta Cloudflare da empresa, habilitar R2 e criar o bucket privado durar-diretoria. Para instalação via CLI usar Node.js 22 ou superior e Wrangler 4 autenticado na conta correta. Na pasta do projeto, executar `npx wrangler@4 r2 bucket create durar-diretoria` caso o bucket ainda não exista.
3. Executar `node access.test.mjs`, `node build.mjs` e `node login.test.mjs`. Configurar no Worker as variáveis SUPABASE_URL (https://ID-DO-PROJETO.supabase.co) e SUPABASE_PUBLISHABLE_KEY (chave pública do projeto), usando o painel Cloudflare ou `npx wrangler@4 secret put NOME_DA_VARIAVEL`. Configurar FELIPE_AUTH_UID e SUPABASE_SERVICE_ROLE_KEY como secrets do Worker. A chave service_role (JWT) é estritamente de servidor e só é usada para enviar convites. Nunca incluí-la em public/, no repositório ou no navegador. LUMA_EMAIL é opcional.
4. Revisar as duas rotas de wrangler.toml antes de executar `npx wrangler@4 deploy`. Em uma hospedagem que usa www como endereço canônico, ajustar ambas as rotas para o hostname correto e apontar o menu para a rota local. Um erro de configuração da autenticação deixa a API indisponível até a correção.
5. Testar em dois navegadores com contas distintas. Criar um cliente com Felipe, criar dois serviços e selecionar Diego somente em um deles. Com Diego, conferir a carteira particular e abrir apenas o serviço compartilhado. Remover Diego dos participantes e atualizar a página para conferir a revogação. Encerrar a sessão ao terminar. A sessão dura até uma hora, de acordo com a validade do token do provedor.

## Dados e continuidade

A instalação começa com carteiras vazias e sem dados de demonstração. A regra de parceria fica no serviço; apenas o titular escolhe os participantes. A API compartilha os dados de contato daquele serviço e mantém a prospecção particular. Para aproveitar registros já cadastrados em outra instalação, planejar uma migração separada com a DURAR, preservando IDs, titulares e anexos. Não reutilizar registros de vinculação de identidades do sistema antigo. O bucket não deve ser disponibilizado publicamente.

## Mensagem de convite

No modelo **Invite user** do Supabase, usar o endereço canônico do CRM:

```html
<p>A diretoria da DURAR convidou você para acessar o CRM. Abra o link para escolher sua senha individual.</p>
<a href="https://durarengenharia.com.br/diretoria/#convite={{ .TokenHash }}">Ativar meu acesso</a>
```

O token é consumido quando o destinatário envia o formulário. Não compartilhar nem encaminhar o link. Se expirar antes da ativação, emitir um novo convite no painel de gestão. Para conta já ativada, tratar redefinição de senha pelo administrador do provedor. O primeiro envio real deve ser validado após configurar SMTP, domínio, secrets e o modelo. Manter as configurações de cadastro público fechado e desligar rastreamento de links que altere o endereço do convite.

## Menu do site público

Usar o trecho de menu-acesso.html como referência no cabeçalho institucional, inclusive no menu móvel. “CRM da diretoria” leva ao login em /diretoria/. “Webmail” abre a caixa da Locaweb diretamente, mesmo com o CRM desconectado. Confirmar o endereço de webmail usado pela equipe antes de publicar. O site institucional atual usa “Diretoria” para apresentar os profissionais; sugerimos manter essa apresentação com o nome “Equipe técnica”.
