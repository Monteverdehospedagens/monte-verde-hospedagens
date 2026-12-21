# Monte Verde Hospedagens — Sistema de gestão

Sistema de gestão da pousada Monte Verde Hospedagens (Itabirito/MG): painel
de reservas, calendário, financeiro, indicadores, hóspedes e integração com
o calendário do Airbnb.

Este README vai sendo atualizado a cada etapa da construção. Por enquanto,
ele cobre apenas a Etapa 1.

## O que já existe (Etapa 1)

- Estrutura do projeto (React + Vite + TypeScript + Tailwind, como app
  instalável no celular — PWA).
- Conexão com o Supabase (banco de dados na nuvem).
- Tela de login (e-mail e senha).
- Papéis de acesso: **admin** (vê tudo) e **recepção** (não vê
  financeiro/indicadores).
- Tema visual com as cores e fontes da marca.
- Menu de navegação com os espaços: Painel, Calendário, Reservas,
  Indicadores, Hóspedes, Financeiro, Quartos e **Mapeamento** (guia de uso
  para a Brenda, dentro do próprio sistema).

As páginas de Painel, Calendário, Reservas, Indicadores, Hóspedes,
Financeiro e Quartos ainda estão "em construção" — cada uma será preenchida
na sua etapa (ver lista de etapas mais abaixo).

## Passo a passo para configurar o Supabase (banco de dados)

1. Crie uma conta gratuita em [supabase.com](https://supabase.com) (pode
   usar o e-mail `monteverde487@gmail.com`).
2. Crie um novo projeto (dê o nome que quiser, por exemplo
   `monte-verde-hospedagens`). Guarde a senha do banco de dados que o
   Supabase pedir para você criar.
3. Dentro do projeto, vá em **Project Settings -> API**. Lá tem dois
   valores que vamos precisar:
   - **Project URL**
   - **anon public key**
4. No computador onde o site será publicado (ou direto na Vercel, mais
   adiante), crie um arquivo chamado `.env` a partir do `.env.example` e
   cole esses dois valores.
5. Vá em **SQL Editor** (menu lateral do Supabase), clique em **New query**,
   cole todo o conteúdo do arquivo `supabase/migrations/0001_perfis_config.sql`
   deste repositório, e clique em **Run**. Isso cria as tabelas iniciais.
6. Vá em **Authentication -> Users -> Add user** e crie o primeiro usuário
   com o e-mail `monteverde487@gmail.com` e uma senha seguinte. Esse
   gatilho automático já cria um registro na tabela `perfis`.
7. Volte no **SQL Editor** e rode este comando para tornar esse usuário
   administrador (trocando o e-mail se precisar):

   ```sql
   update public.perfis
   set papel = 'admin'
   where id = (select id from auth.users where email = 'monteverde487@gmail.com');
   ```

## Variáveis de ambiente

Veja `.env.example`. Nunca envie o arquivo `.env` (com os valores reais)
para o GitHub — ele já está protegido pelo `.gitignore`.

## Etapas de construção

1. ✅ Estrutura, Supabase, autenticação, papéis e tema visual
2. Quartos, preços, reservas e calendário
3. Financeiro, importação da planilha e conferência
4. Hóspedes, frequência e ficha de cadastro
5. Painel e indicadores (com apresentação e previsão)
6. Site público e pré-reservas
7. Airbnb (iCal nos dois sentidos)
8. WhatsApp automático
9. Publicação na Vercel, domínio e instruções finais
