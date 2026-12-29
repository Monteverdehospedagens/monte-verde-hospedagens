# Monte Verde Hospedagens — Sistema de gestão

Sistema de gestão da pousada Monte Verde Hospedagens (Itabirito/MG): painel
de reservas, calendário, financeiro, indicadores, hóspedes, site público de
reservas, integração com o Airbnb e avisos automáticos por WhatsApp/e-mail.

Site no ar: **https://monteverdehospedagens.com.br** (site público) e
**https://monteverdehospedagens.com.br/admin** (painel da pousada).

Este README serve pra caso um dia seja preciso recriar o sistema do zero
(outro computador, outra conta) ou entender como cada peça se conecta.

## O que já existe

Todas as 9 etapas do projeto estão prontas:

1. ✅ Estrutura, Supabase, autenticação, papéis e tema visual
2. ✅ Quartos, preços, reservas e calendário
3. ✅ Financeiro, importação da planilha e conferência
4. ✅ Hóspedes, frequência e ficha de cadastro
5. ✅ Painel e indicadores (com apresentação e previsão)
6. ✅ Site público e pré-reservas
7. ✅ Airbnb (iCal nos dois sentidos)
8. ✅ WhatsApp automático pro hóspede + avisos por e-mail pra pousada
9. ✅ Publicação na Vercel, domínio próprio e este README

## As contas por trás do sistema

| Conta | Pra que serve | Como entrar |
|---|---|---|
| **GitHub** (`Monteverdehospedagens`) | guarda todo o código, como um cofre | e-mail/senha, ou "Continuar com GitHub" |
| **Vercel** (projeto `monte-verde-gestao`) | pega o código do GitHub e publica o site | "Continuar com GitHub" |
| **Supabase** (projeto `Monte Verde Gestão`) | banco de dados: reservas, hóspedes, financeiro etc. | "Continuar com GitHub" |
| **Resend** (resend.com) | manda os e-mails de aviso pra pousada | Google, com `monteverde487@gmail.com` |
| **KingHost** | registro do domínio `monteverdehospedagens.com.br` e o DNS dele | login próprio criado no cadastro |

GitHub, Vercel e Supabase usam o mesmo login (GitHub da pousada). Resend e
KingHost têm senha própria.

## Passo a passo para recriar do zero

### 1. Supabase (banco de dados)

1. Crie uma conta gratuita em [supabase.com](https://supabase.com).
2. Crie um novo projeto. Guarde a senha do banco que ele pedir pra criar.
3. Em **Project Settings → API**, anote:
   - **Project URL**
   - **anon public key**
   - **service_role key** (secreta — nunca aparece no site, só em funções de
     servidor)
4. Em **SQL Editor → New query**, rode cada arquivo de
   `supabase/migrations/` **na ordem numérica** (0001, 0002, 0003...), um de
   cada vez, colando o conteúdo inteiro e clicando em **Run**:
   - `0001_perfis_config.sql`
   - `0002_quartos_reservas.sql`
   - `0003_financeiro.sql`
   - `0004_hospedes.sql`
   - `0005_site_publico.sql`
   - `0006_whatsapp.sql`
   - `0007_instrucoes_checkin.sql`
5. Em **Authentication → Users → Add user**, crie o primeiro usuário (e-mail
   e senha). Isso já cria um registro na tabela `perfis` sozinho.
6. No **SQL Editor**, rode (trocando o e-mail se precisar):

   ```sql
   update public.perfis
   set papel = 'admin'
   where id = (select id from auth.users where email = 'monteverde487@gmail.com');
   ```

### 2. Vercel (publicação do site)

1. Crie uma conta em [vercel.com](https://vercel.com) com "Continuar com
   GitHub".
2. Importe este repositório (`Monteverdehospedagens/monte-verde-hospedagens`)
   como um novo projeto.
3. Em **Settings → Environment Variables**, adicione (marcando todos os
   ambientes):
   - `VITE_SUPABASE_URL` — o Project URL do Supabase
   - `VITE_SUPABASE_ANON_KEY` — a anon public key do Supabase
   - `SUPABASE_SERVICE_ROLE_KEY` — a service_role key do Supabase (usada
     pelas funções de servidor em `/api`, nunca pelo navegador)
   - `CRON_SECRET` — uma senha qualquer, só pra autorizar as tarefas
     automáticas diárias (sincronizar Airbnb e mandar mensagens)
   - `RESEND_API_KEY` — a chave criada na conta da Resend (veja abaixo)
4. Clique em **Deploy**. Depois de qualquer mudança no código (um `git push`
   no GitHub), a Vercel publica uma versão nova sozinha, em 1 ou 2 minutos.

### 3. Resend (e-mails de aviso pra pousada)

1. Crie uma conta gratuita em [resend.com](https://resend.com) (dá pra
   entrar com o Google, usando `monteverde487@gmail.com`).
2. Em **API Keys → Add API key**, crie uma chave e copie.
3. Cole essa chave na Vercel como `RESEND_API_KEY` (passo acima) e faça um
   **Redeploy** pra ela valer.
4. Na tabela `config` do Supabase existe a chave `pousada_email` — é pra
   esse endereço que vão os avisos de pedido novo e o resumo diário. Pra
   trocar, edite o valor dessa linha na tabela.
5. Sem conta própria de domínio pra enviar e-mail, os avisos saem de
   `onboarding@resend.dev` e só chegam no e-mail que criou a conta da
   Resend — por isso ele tem que ser o mesmo da `pousada_email`.

### 4. Domínio próprio

O domínio `monteverdehospedagens.com.br` foi registrado na KingHost (que
revende domínios `.com.br`). Pra apontar um domínio pra Vercel:

1. Na Vercel, abra o projeto → **Settings → Domains** → **Add** → digite o
   domínio.
2. A Vercel mostra dois servidores de nome (algo como `ns1.vercel-dns.com`
   e `ns2.vercel-dns.com`).
3. No painel da empresa onde o domínio foi registrado (KingHost, ou
   registro.br), procure **Gerenciar DNS → Alterar servidor principal** (ou
   "Nameservers") e troque pelos dois endereços da Vercel.
4. Espera de alguns minutos a algumas horas pra internet toda reconhecer a
   mudança.

### 5. Airbnb (sincronização de calendário)

Pra cada quarto, dentro de **Quartos → editar quarto**:

- **Link deste quarto para colar no Airbnb**: um link que mostra pro Airbnb
  as reservas feitas no sistema (sem dados pessoais do hóspede). Cole esse
  link nas configurações de calendário daquele quarto, no Airbnb.
- **Link do calendário do Airbnb**: cole aqui o link que o próprio Airbnb dá
  (Exportar calendário), pra esse quarto. A sincronização roda sozinha uma
  vez por dia; também dá pra forçar na hora pelo botão "Sincronizar
  Airbnb".

### 6. WhatsApp (mensagens pro hóspede)

Hoje as mensagens pro hóspede (confirmação, boas-vindas, despedida) são
preparadas pelo sistema e abrem no WhatsApp com um clique ("Abrir no
WhatsApp"), sem custo e sem conta extra. Pra sair 100% sozinho, sem precisar
abrir manualmente, dá pra configurar uma API de WhatsApp de verdade
(`WHATSAPP_API_TOKEN` e `WHATSAPP_PHONE_NUMBER_ID` como variáveis de
ambiente) — ainda não configurado.

## Variáveis de ambiente (resumo)

Veja `.env.example` pras variáveis usadas pelo site (front-end). As usadas
só pelas funções de servidor (pasta `/api`) são configuradas direto na
Vercel, nunca em arquivo `.env` local nem no GitHub:

- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` — também usadas pelo
  front-end
- `SUPABASE_SERVICE_ROLE_KEY` — secreta, só servidor
- `CRON_SECRET` — secreta, autoriza as tarefas diárias
- `RESEND_API_KEY` — secreta, envio de e-mail
- `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` — ainda não usadas (ver
  seção WhatsApp acima)

Nunca envie o arquivo `.env` (com os valores reais) para o GitHub — ele já
está protegido pelo `.gitignore`.
