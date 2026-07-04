# Migração do conteúdo do backoffice para Supabase

Data: 2026-07-04

## Problema

O site (`foliveira-sage.vercel.app`, repo `Captixy/foliveira`, branch `foliveira`) tem um backoffice em `/admin` que permite editar testemunhos, artigos, serviços, imóveis e parceiros. Hoje, `src/data/store.ts` guarda tudo em `localStorage` do browser. Não existe nenhuma base de dados nem API por trás do conteúdo.

Consequência: as edições feitas no backoffice só existem no browser onde foram feitas. Qualquer visitante (ou o próprio dono a partir de outro browser/dispositivo) vê sempre os dados `DEFAULT_*` hardcoded no código, nunca as edições. Este spec desenha a migração desse conteúdo para o Supabase (o projeto já existe e é usado hoje só para um ping de keepalive — ver `supabase/keepalive.sql`), para que o backoffice passe a escrever num sítio partilhado e o site público passe a lê-lo de lá.

## Objetivo

- Escrita no backoffice fica visível para qualquer visitante do site, em qualquer browser/dispositivo, sem depender de `localStorage`.
- Autenticação do backoffice deixa de ser um utilizador/password fixo verificado só no cliente, e passa a ser uma conta real, com a escrita protegida por RLS no Supabase.
- Upload de imagens deixa de gerar base64 gigante embutido no registo e passa a usar Supabase Storage.

## Fora de âmbito

- Múltiplos utilizadores/permissões granulares no backoffice (fica só a conta única do dono do site).
- Atualizações em tempo real no site público sem refresh de página (fetch ao carregar a página é suficiente para resolver o problema relatado).
- Reordenação manual de itens (não existe hoje, não é adicionada agora).
- Alterar o mecanismo de keepalive existente (`supabase/keepalive.sql`, `.github/workflows/keepalive.yml`, `api/keepalive.js`) — passa a ser redundante uma vez que o site vai gerar tráfego real de BD, mas não faz parte deste spec decidir se se remove.
- Preferência de tema claro/escuro do site (`kcasa_site_theme`) — é preferência de UI por visitante, continua em `localStorage`.

## Arquitetura

O browser (site público e backoffice) fala diretamente com o Supabase através do SDK `@supabase/supabase-js`, usando a chave `anon` pública — sem função serverless intermediária. A segurança da escrita fica inteiramente a cargo das políticas de Row Level Security (RLS):

- **Leitura** (`select`): aberta a todos (`anon` e `authenticated`), em todas as tabelas de conteúdo.
- **Escrita** (`insert`/`update`/`delete`): restrita a `authenticated`.

Isto é o padrão recomendado pelo Supabase para uma app cliente-only, e evita ter de manter uma camada de API própria só para isto.

## Autenticação

- Substitui o login fixo `admin`/`admin` (`src/admin/Login.tsx`, `src/data/store.ts` → `auth`) por Supabase Auth com email/password.
- É criada uma única conta (email do dono do site) diretamente no painel do Supabase — não há fluxo de registo público no site.
- `Login.tsx` passa a chamar `supabase.auth.signInWithPassword({ email, password })`.
- `AdminGuard` (`src/admin/Layout.tsx`) passa a verificar `supabase.auth.getSession()` (com subscrição a `onAuthStateChange` para reagir a logout/expiração) em vez de `sessionStorage.getItem("kcasa_admin")`.
- Logout chama `supabase.auth.signOut()`.
- O ecrã de login mantém o mesmo aspeto visual; só a validação muda.

## Storage de imagens

- Um bucket público (`site-images`) no Supabase Storage.
- `ImageInput.tsx`: o modo "Upload" deixa de ler o ficheiro para base64 (`FileReader.readAsDataURL`) e passa a fazer `supabase.storage.from("site-images").upload(...)`, devolvendo o URL público (`getPublicUrl`) para o campo `img`/`avatar`.
- O modo "URL" (colar um link externo) mantém-se inalterado.
- Imagens já guardadas como base64 (se existirem em produção no momento da troca) não são migradas automaticamente — o dono do site terá de as re-carregar pelo novo fluxo se quiser trocá-las por um URL de Storage; ficam a funcionar como estão (base64 continua a ser um valor válido para a coluna `img`, que é texto livre).

## Modelo de dados

Uma tabela por coleção, espelhando as interfaces existentes em `src/data/types.ts`. Todas as tabelas têm `created_at timestamptz default now()`; a ordenação em todas as listagens passa a ser `order by created_at desc` (mais recente primeiro), que reproduz o comportamento atual (novos itens aparecem primeiro).

```sql
create table public.categories (
  id text primary key,
  label text not null
);

create table public.testimonials (
  id text primary key,
  quote text not null,
  name text not null,
  role text not null,
  avatar text not null default '',
  created_at timestamptz not null default now()
);

create table public.posts (
  id text primary key,
  cat text not null references public.categories(id) on delete restrict,
  cat_label text not null,
  title text not null,
  excerpt text not null,
  date text not null,
  read text not null,
  img text not null default '',
  featured boolean not null default false,
  body text not null default '',
  type text not null default 'text' check (type in ('text', 'video')),
  video_url text not null default '',
  created_at timestamptz not null default now()
);

create table public.services (
  id text primary key,
  icon_name text not null,
  title text not null,
  desc text not null,
  details text not null default '',
  link text not null default '',
  tag text not null default '',
  created_at timestamptz not null default now()
);

create table public.properties (
  id text primary key,
  img text not null default '',
  title text not null,
  location text not null,
  price text not null,
  type text not null,
  area text not null,
  link text not null default '',
  video_url text not null default '',
  created_at timestamptz not null default now()
);

create table public.partners (
  id text primary key,
  name text not null,
  img text not null default '',
  created_at timestamptz not null default now()
);
```

`cat_label` fica desnormalizado na tabela `posts` (tal como já está no tipo `Post` atual) para evitar um join na leitura pública; é reescrito sempre que a categoria é escolhida/editada no formulário, exatamente como o código cliente faz hoje.

### RLS

Para cada tabela acima:

```sql
alter table public.<tabela> enable row level security;

create policy "<tabela>_public_read" on public.<tabela>
  for select using (true);

create policy "<tabela>_authenticated_write" on public.<tabela>
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
```

### Seed

Um script SQL insere os valores `DEFAULT_TESTIMONIALS`, `DEFAULT_POSTS`, `DEFAULT_SERVICES`, `DEFAULT_PROPERTIES`, `DEFAULT_PARTNERS` e `DEFAULT_CATS` (hoje hardcoded em `src/data/store.ts`) nas tabelas correspondentes, para o site mostrar exatamente o mesmo conteúdo no momento da troca. Corre uma vez, manualmente, no SQL Editor do Supabase (mesmo fluxo usado para `supabase/keepalive.sql`).

## Alterações no frontend

- **`src/data/store.ts`**: deixa de ler/escrever `localStorage` para conteúdo. Passa a exportar um cliente Supabase (`createClient` com URL + anon key, seguindo o padrão já usado em `api/keepalive.js`) e funções assíncronas: `getTestimonials(): Promise<Testimonial[]>`, `setTestimonials` vira operações granulares (`addTestimonial`, `updateTestimonial`, `deleteTestimonial`), e o mesmo para as restantes coleções — porque com uma tabela partilhada não faz sentido substituir a lista inteira a cada escrita (risco de condição de corrida entre edições concorrentes); cada operação do backoffice passa a mapear para um `insert`/`update`/`delete` pontual. `DEFAULT_*` deixam de ser necessários no bundle do cliente (ficam só no script de seed) — remover depois da migração para não haver duas fontes de verdade.
  - `getSiteTheme`/`setSiteTheme` mantêm-se sobre `localStorage`, sem alterações.
- **Páginas públicas** (`src/App.tsx`, `src/Blog.tsx`, `src/BlogPost.tsx`): os `useState(store.getX)` síncronos passam a `useState<X[]>([])` + `useEffect` que chama `store.getX()` assíncrono. Enquanto o array está vazio (antes do fetch resolver), a secção correspondente simplesmente não renderiza os seus itens — sem skeleton nem spinner, dado que o fetch é rápido e a secção já lida hoje com listas vazias (ex.: filtro de categoria sem resultados).
- **Backoffice** (`Posts.tsx`, `Services.tsx`, `Properties.tsx`, `Partners.tsx`, `Testimonials.tsx`, `Dashboard.tsx`): os handlers `persist`/`handleSave`/`handleDelete`/`toggleFeatured` passam a `async` e a chamar as novas funções granulares do `store`, com tratamento de erro mínimo (alerta simples se a escrita falhar, o suficiente para o utilizador perceber que não gravou). O carregamento inicial de cada página (`useState(store.getX)`) passa a `useEffect` assíncrono, com um estado de loading.
  - `CatsModal` (dentro de `Posts.tsx`): mesma lógica, `store.getCategories`/`addCategory`/`deleteCategory` assíncronos.
- **`src/admin/Login.tsx`** e **`src/admin/Layout.tsx`**: ver secção de Autenticação acima.
- **`src/admin/ImageInput.tsx`**: ver secção de Storage acima.
- Nova dependência: `@supabase/supabase-js` (ainda não está em `package.json`).
- Variáveis de ambiente: `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (o prefixo `VITE_` é necessário para o Vite expor a variável ao código do cliente), configuradas no Vercel e em `.env.local` para desenvolvimento — não reutilizar as constantes hardcoded de `api/keepalive.js` diretamente no cliente, para manter as duas superfícies (cron serverless vs. app cliente) independentes uma da outra.

## Migração/rollout

1. Criar as tabelas + RLS no Supabase (SQL Editor, tal como o keepalive).
2. Correr o script de seed com os dados `DEFAULT_*` atuais.
3. Criar a conta de autenticação do dono do site no painel do Supabase (Authentication → Users).
4. Criar o bucket `site-images` (público, só leitura pública + escrita autenticada).
5. Implementar as alterações de código descritas acima.
6. Testar localmente contra o projeto Supabase real (não há ambiente de staging separado neste projeto).
7. Deploy. Verificar em dois browsers diferentes (ou um normal + uma janela anónima) que uma edição feita num aparece no outro — este é o teste que reproduz e fecha o bug original.

## Testes

Não há suite de testes automatizados neste projeto (`package.json` não tem `test` script nem framework instalado). A verificação é manual, seguindo o passo 7 acima para cada uma das 5 coleções: criar, editar, apagar um item no backoffice num browser, confirmar que aparece/desaparece no site público aberto noutro browser.
