# Migração do conteúdo do backoffice para Supabase — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the backoffice content (testimonials, posts, categories, services, properties, partners) from browser `localStorage` to shared Supabase tables, so edits are visible to every visitor instead of only the browser that made them — this is the root cause documented in `docs/superpowers/specs/2026-07-04-supabase-content-migration-design.md`.

**Architecture:** The browser (public site and backoffice) talks directly to Supabase via `@supabase/supabase-js`, using the public anon key. Reads are open to everyone via RLS; writes require a Supabase Auth session. Uploaded images go to a public Supabase Storage bucket instead of being embedded as base64.

**Tech Stack:** React 18 + Vite + TypeScript (existing), `@supabase/supabase-js` (new dependency), Supabase Postgres + Auth + Storage (project `juxvfcmujivwnfupawqk`, already in use for the keepalive ping).

## Global Constraints

- No automated test framework exists in this repo (`package.json` has no `test` script). Every task's verification step is a manual check against the real Supabase project, run with `npm run dev` — this matches the decision already recorded in the approved spec's "Testes" section.
- Supabase project URL and anon key are public values (already committed in `api/keepalive.js`); do not introduce a service-role key or any other secret into client-side code.
- DB column names use `snake_case`; TypeScript fields stay `camelCase` exactly as defined today in `src/data/types.ts`. Every task that touches a table with mismatched naming (`posts`, `services`, `properties`) must map between the two — do not rename TS fields.
- The `services` table uses column name `description` (not `desc`) to avoid relying on `desc` being usable as an unquoted Postgres identifier. The TS field name `Service.desc` is unchanged; only the DB column differs.
- `kcasa_site_theme` stays in `localStorage` — out of scope, do not touch `getSiteTheme`/`setSiteTheme`/`applyTheme` in `src/data/store.ts`.
- Ordering for every collection is `order by created_at desc` (newest first), matching current behavior of prepending/appending new items in the local arrays.

---

### Task 1: Supabase project setup (schema, RLS, seed, storage, auth user)

This task is manual work in the Supabase dashboard — there is no service-role key or CLI link available in this environment to run it programmatically. The next tasks' code cannot be verified end-to-end until this is done, so do it first.

**Files:**
- Create: `supabase/schema.sql`
- Create: `supabase/seed.sql`

**Interfaces:**
- Produces: tables `public.categories`, `public.testimonials`, `public.posts`, `public.services`, `public.properties`, `public.partners`, each with public `select` and `authenticated`-only write, seeded with today's default content; a public Storage bucket `site-images`; one Supabase Auth user for the backoffice login.

- [ ] **Step 1: Write `supabase/schema.sql`**

```sql
-- Content tables for the backoffice, replacing localStorage.
-- Run once in the Supabase SQL Editor (Project → SQL Editor → New query).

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
  description text not null,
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

-- RLS: public read, authenticated write, on every table above.
do $$
declare
  t text;
begin
  for t in select unnest(array['categories', 'testimonials', 'posts', 'services', 'properties', 'partners'])
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%s_public_read" on public.%I for select using (true)', t, t);
    execute format('create policy "%s_authenticated_write" on public.%I for all using (auth.role() = ''authenticated'') with check (auth.role() = ''authenticated'')', t, t);
  end loop;
end $$;
```

- [ ] **Step 2: Run `supabase/schema.sql` in the Supabase SQL Editor**

Go to the Supabase dashboard for project `juxvfcmujivwnfupawqk` → SQL Editor → paste the contents of `supabase/schema.sql` → Run.

Expected: "Success. No rows returned." Verify by opening Table Editor and confirming the 6 tables exist, each showing a shield icon (RLS enabled).

- [ ] **Step 3: Write `supabase/seed.sql`**

Create `supabase/seed.sql` with this exact content (generated and verified against `src/data/store.ts`'s current `DEFAULT_*` arrays):

```sql
-- Seed data migrated from src/data/store.ts DEFAULT_* constants.
-- Run once in the Supabase SQL Editor, after schema.sql.

insert into public.categories (id, label) values
  ('credito', 'Crédito'),
  ('mercado', 'Mercado'),
  ('guias', 'Guia'),
  ('investimento', 'Investimento'),
  ('historias', 'História');

insert into public.testimonials (id, quote, name, role, avatar) values
  ('t1', 'O Fernando ajudou-me a encontrar as melhores condições de crédito habitação. Profissionalismo e dedicação excepcionais — tratou de tudo, eu só precisei de assinar.', 'Maria Silva', 'Cliente · 2022', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200&auto=format&fit=crop'),
  ('t2', 'Excelente acompanhamento na venda do meu imóvel. Sempre disponível e com soluções para tudo o que ia surgindo. Recomendo de olhos fechados.', 'João Santos', 'Cliente · 2021', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop'),
  ('t3', 'Consegui consolidar todos os meus créditos com condições muito melhores. Acabou um problema que arrastava há anos. Obrigada, Fernando.', 'Ana Costa', 'Cliente · 2023', 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=200&auto=format&fit=crop');

insert into public.posts (id, cat, cat_label, title, excerpt, date, read, img, featured, body, type, video_url) values
  ('p1', 'credito', 'Crédito', 'Taxas Euribor a descer: vale a pena transferir o crédito agora?', 'Em maio de 2026, com a Euribor a 12 meses abaixo dos 2,3%, muitos contratos antigos passaram a ser candidatos óbvios a refinanciamento. Mas nem todos.', '04 Mai 2026', '12 min', 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=85&w=1600&auto=format&fit=crop', true, 'A Euribor a 12 meses fechou abril de 2026 nos 2,28% — o valor mais baixo desde o início do ciclo de subidas em 2022. Para muita gente com crédito habitação a taxa variável, a prestação já baixou naturalmente. Mas há um grupo que ficou para trás: quem assinou contratos entre 2021 e 2023, quando os spreads eram altos e as condições gerais menos favoráveis.

Se o seu spread é igual ou superior a 1,2% e o capital em dívida está acima dos 80 000 €, há uma probabilidade elevada de a transferência compensar — mesmo depois de contar os custos de saída, que em muitos casos ficam nos 0,5% do capital.

O que olhar antes de decidir? Primeiro, o MTIC do novo contrato. Não o spread isolado — o MTIC (Montante Total Imputado ao Consumidor) conta tudo: juros, comissões, seguros obrigatórios. Dois bancos com spreads iguais podem ter MITCs muito diferentes consoante as condições dos seguros associados.

Segundo, o prazo remanescente. Transferir a 5 anos do fim raramente compensa: o esforço burocrático é o mesmo, mas a poupança em juros é pequena porque o crédito já está na fase em que a amortização pesa mais do que os juros.

Terceiro, o calendário de revisão do seu indexante. Se a sua Euribor revê em outubro, faz sentido comparar propostas agora — e ter o processo encaminhado antes do verão, quando os serviços dos bancos abrandam.

A minha recomendação: faça uma simulação comparativa com pelo menos dois bancos e compare o MTIC ponto a ponto. Se a diferença for superior a 3 000 € em valor atual líquido, o processo vale o esforço. Se não, espere — as taxas ainda têm margem para baixar ligeiramente no segundo semestre, e uma nova janela de oportunidade pode surgir.', 'text', ''),
  ('p2', 'credito', 'Crédito', 'Spread, TAEG, MTIC: o que olhar primeiro numa simulação', 'Três siglas que decidem quanto vai pagar a mais — e quase ninguém compara da forma certa.', '28 Abr 2026', '7 min', 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?q=85&w=900&auto=format&fit=crop', false, '', 'text', ''),
  ('p3', 'mercado', 'Mercado', 'O Porto em 2026: zonas que ainda não chegaram ao teto', 'Análise por freguesia: onde os preços por m² ainda têm folga e onde já estão saturados.', '22 Abr 2026', '10 min', 'https://images.unsplash.com/photo-1555881400-74d7acaacd8b?q=85&w=900&auto=format&fit=crop', false, '', 'text', ''),
  ('p4', 'guias', 'Guia', 'Primeira casa: o checklist completo antes da escritura', 'IMT, IMI, IS, certificado energético, vistoria. A ordem em que se trata de tudo, sem surpresas.', '15 Abr 2026', '14 min', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=85&w=900&auto=format&fit=crop', false, '', 'text', ''),
  ('p5', 'investimento', 'Investimento', 'Arrendamento de longa duração vs. alojamento local: a conta real', 'Comparei os dois cenários num T2 na Foz, 24 meses, todos os custos incluídos. O resultado surpreendeu-me.', '08 Abr 2026', '11 min', 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?q=85&w=900&auto=format&fit=crop', false, '', 'text', ''),
  ('p6', 'credito', 'Crédito', 'Taxa fixa, mista ou variável em 2026?', 'Com a Euribor a estabilizar, voltou a discussão de qual o melhor regime. Depende — eis o que olhar.', '02 Abr 2026', '8 min', 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?q=85&w=900&auto=format&fit=crop', false, '', 'text', ''),
  ('p7', 'historias', 'História', 'A casa que ninguém queria — e o cliente que viu o que faltava', 'Uma moradia em Gondomar parada há 18 meses. O que mudou em quatro semanas, com 1.200€ de obras.', '25 Mar 2026', '6 min', 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=85&w=900&auto=format&fit=crop', false, '', 'text', ''),
  ('p8', 'guias', 'Guia', 'Vender sem mediador: porque é (quase sempre) mais caro', 'A poupança aparente nos 5% de comissão raramente compensa o tempo, os erros e o desconto da urgência.', '18 Mar 2026', '9 min', 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?q=85&w=900&auto=format&fit=crop', false, '', 'text', ''),
  ('p9', 'mercado', 'Mercado', 'Habitação acessível em Vila Nova de Gaia: o que mudou', 'O programa municipal e o que significa, na prática, para quem procura primeira casa abaixo dos 200k€.', '10 Mar 2026', '5 min', 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=85&w=900&auto=format&fit=crop', false, '', 'text', ''),
  ('p10', 'investimento', 'Investimento', 'Cinco erros que destroem a rentabilidade de um T1', 'Comprei o imóvel certo. Errei tudo o resto. Lições de um caso real, com números abertos.', '03 Mar 2026', '8 min', 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=85&w=900&auto=format&fit=crop', false, '', 'text', '');

insert into public.services (id, icon_name, title, description, details, link, tag) values
  ('s1', 'Home', 'Crédito Habitação', 'Melhores condições junto dos principais bancos. Eu negoceio, você assina.', '', '', 'Popular'),
  ('s2', 'Key', 'Mediação Imobiliária', 'Comprar, vender ou arrendar — com avaliação rigorosa e marketing pensado para o seu imóvel.', '', '', ''),
  ('s3', 'Shield', 'Seguros', 'Proteção para si, família e património. Comparo o mercado por si.', '', '', ''),
  ('s4', 'ArrowLeftRight', 'Transferência de Crédito', 'Reveja o seu crédito atual. Se houver melhor, mudamos sem complicações.', '', '', ''),
  ('s5', 'Ruler', 'Avaliação de Imóveis', 'Avaliações independentes e transparentes do valor real do seu imóvel.', '', '', ''),
  ('s6', 'TrendingUp', 'Investimento', 'Rentabilidade pensada — onde comprar, a que preço, para que retorno.', '', '', '');

insert into public.properties (id, img, title, location, price, type, area, link, video_url) values
  ('i1', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=85&w=800&auto=format&fit=crop', 'Moradia T4', 'Foz do Douro, Porto', '€ 550.000', 'Moradia', '180m²', '', ''),
  ('i2', 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=85&w=800&auto=format&fit=crop', 'Apartamento T3', 'Boavista, Porto', '€ 320.000', 'Apartamento', '120m²', '', ''),
  ('i3', 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?q=85&w=800&auto=format&fit=crop', 'Moradia T5', 'Matosinhos, Porto', '€ 680.000', 'Moradia', '220m²', '', ''),
  ('i4', 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?q=85&w=800&auto=format&fit=crop', 'Apartamento T2', 'Cedofeita, Porto', '€ 245.000', 'Apartamento', '90m²', '', ''),
  ('i5', 'https://images.unsplash.com/photo-1600573472550-8090b5e0745e?q=85&w=800&auto=format&fit=crop', 'Moradia T3', 'Valongo, Porto', '€ 380.000', 'Moradia', '150m²', '', ''),
  ('i6', 'https://images.unsplash.com/photo-1600047509804-630b7553b168?q=85&w=800&auto=format&fit=crop', 'Apartamento T1', 'Ribeira, Porto', '€ 190.000', 'Apartamento', '65m²', '', ''),
  ('i7', 'https://images.unsplash.com/photo-1600585153490-76fb20a32601?q=85&w=800&auto=format&fit=crop', 'Moradia T6', 'Gaia, Porto', '€ 750.000', 'Moradia', '260m²', '', ''),
  ('i8', 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?q=85&w=800&auto=format&fit=crop', 'Apartamento T3', 'Paranhos, Porto', '€ 290.000', 'Apartamento', '105m²', '', '');

insert into public.partners (id, name, img) values
  ('pa1', 'Parceiro 1', '/partners/partner-1.png'),
  ('pa2', 'Parceiro 2', '/partners/partner-2.png'),
  ('pa3', 'Parceiro 3', '/partners/partner-3.png'),
  ('pa4', 'Parceiro 4', '/partners/partner-4.png'),
  ('pa5', 'Parceiro 5', '/partners/partner-5.png'),
  ('pa6', 'Parceiro 6', '/partners/partner-6.png'),
  ('pa7', 'Parceiro 7', '/partners/partner-7.png');
```

- [ ] **Step 4: Run `supabase/seed.sql` in the Supabase SQL Editor**

Same place as Step 2: SQL Editor → New query → paste → Run.

Expected: "Success. No rows returned." Verify in Table Editor: `posts` has 10 rows, `categories` has 5, `testimonials` has 3, `services` has 6, `properties` has 8, `partners` has 7.

- [ ] **Step 5: Create the Storage bucket**

Dashboard → Storage → New bucket → name `site-images` → toggle **Public bucket** on → Create.

Expected: bucket `site-images` appears in the Storage list, marked "Public".

Add an upload policy so authenticated users can write to it (bucket-public only covers reads): Storage → `site-images` → Policies → New policy → use the "For authenticated users only" template for `INSERT`, or run this in the SQL Editor:

```sql
create policy "site_images_authenticated_upload"
  on storage.objects for insert
  with check (bucket_id = 'site-images' and auth.role() = 'authenticated');
```

- [ ] **Step 6: Create the backoffice auth user**

Dashboard → Authentication → Users → Add user → Create new user. Set an email and password for the site owner (not `admin@admin` — a real email, since Supabase Auth requires one). **Auto Confirm User** must be checked (no email flow is being wired up).

Expected: one user appears in Authentication → Users with status "Confirmed". Save the email/password — it replaces the old `admin`/`admin` login used in Task 4.

- [ ] **Step 7: Commit the SQL files**

```bash
cd "/mnt/d/Fernando Oliveira"
git add supabase/schema.sql supabase/seed.sql
git commit -m "Add Supabase schema, RLS policies, and seed data for backoffice content"
```

---

### Task 2: Supabase client dependency and env scaffolding

**Files:**
- Modify: `package.json`
- Create: `.env.example`
- Create: `.env.local` (gitignored already via `.env.*` in `.gitignore` — verify, don't rely on assumption)
- Create: `src/lib/supabaseClient.ts`

**Interfaces:**
- Produces: `supabase` (a configured `SupabaseClient`), exported from `src/lib/supabaseClient.ts`, imported by `src/data/store.ts` in Task 3 and nowhere else.

- [ ] **Step 1: Install the dependency**

```bash
cd "/mnt/d/Fernando Oliveira"
npm install @supabase/supabase-js
```

Expected: `package.json` gains `"@supabase/supabase-js": "^2.x.x"` under `dependencies`, `package-lock.json` updates.

- [ ] **Step 2: Confirm `.gitignore` already excludes env files**

```bash
grep -n "\.env" "/mnt/d/Fernando Oliveira/.gitignore"
```

Expected output includes `.env` and `.env.*` (already present — no edit needed unless missing).

- [ ] **Step 3: Create `.env.example`**

```
VITE_SUPABASE_URL=https://juxvfcmujivwnfupawqk.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp1eHZmY211aml2d25mdXBhd3FrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAxNDkxNzEsImV4cCI6MjA5NTcyNTE3MX0.JCW6x6-kdcBXYaeOARcQPsmAgjkipNF0VAwiO01YCok
```

These are the same public URL and anon key already committed in `api/keepalive.js` — not a secret, safe to check into `.env.example`.

- [ ] **Step 4: Create `.env.local` with the same values**

```bash
cp "/mnt/d/Fernando Oliveira/.env.example" "/mnt/d/Fernando Oliveira/.env.local"
```

Expected: `.env.local` exists with the same two lines; `git status` does **not** list it (confirms the gitignore rule from Step 2 works).

- [ ] **Step 5: Create `src/lib/supabaseClient.ts`**

```ts
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY environment variables.");
}

export const supabase = createClient(url, anonKey);
```

- [ ] **Step 6: Verify it builds**

```bash
cd "/mnt/d/Fernando Oliveira"
npx tsc -b
```

Expected: no TypeScript errors (this file isn't imported anywhere yet, so this just checks it's syntactically/type valid on its own).

- [ ] **Step 7: Commit**

```bash
cd "/mnt/d/Fernando Oliveira"
git add package.json package-lock.json .env.example src/lib/supabaseClient.ts
git commit -m "Add Supabase client dependency and configuration"
```

Note: `.env.local` is intentionally not committed (gitignored) — remind whoever deploys this to set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as Environment Variables in the Vercel project settings (Project → Settings → Environment Variables) before the next deploy, otherwise the production build will throw the error from Step 5 at runtime. This is a manual dashboard step, not something to script here.

---

### Task 3: Rewrite `src/data/store.ts` — data and auth layer

This is the task every other task depends on. Get the exact function names and shapes right — Tasks 4–12 call these by name.

**Files:**
- Modify: `src/data/store.ts` (full rewrite of the persistence section; keep `applyTheme`/`getSiteTheme`/`setSiteTheme`/`newId` as-is)

**Interfaces:**
- Consumes: `supabase` from `src/lib/supabaseClient.ts` (Task 2).
- Produces (all async, all thrown errors propagate to the caller — no internal try/catch swallowing):
  - `store.getTestimonials(): Promise<Testimonial[]>`
  - `store.addTestimonial(t: Omit<Testimonial, "id">): Promise<Testimonial>`
  - `store.updateTestimonial(id: string, t: Omit<Testimonial, "id">): Promise<Testimonial>`
  - `store.deleteTestimonial(id: string): Promise<void>`
  - `store.getPartners(): Promise<Partner[]>`
  - `store.addPartner(p: Omit<Partner, "id">): Promise<Partner>`
  - `store.updatePartner(id: string, p: Omit<Partner, "id">): Promise<Partner>`
  - `store.deletePartner(id: string): Promise<void>`
  - `store.getServices(): Promise<Service[]>`
  - `store.addService(s: Omit<Service, "id">): Promise<Service>`
  - `store.updateService(id: string, s: Omit<Service, "id">): Promise<Service>`
  - `store.deleteService(id: string): Promise<void>`
  - `store.getProperties(): Promise<Property[]>`
  - `store.addProperty(p: Omit<Property, "id">): Promise<Property>`
  - `store.updateProperty(id: string, p: Omit<Property, "id">): Promise<Property>`
  - `store.deleteProperty(id: string): Promise<void>`
  - `store.getCategories(): Promise<Category[]>`
  - `store.addCategory(c: Category): Promise<Category>`
  - `store.deleteCategory(id: string): Promise<void>`
  - `store.getPosts(): Promise<Post[]>`
  - `store.addPost(p: Omit<Post, "id">): Promise<Post>`
  - `store.updatePost(id: string, p: Omit<Post, "id">): Promise<Post>`
  - `store.deletePost(id: string): Promise<void>`
  - `store.setPostFeatured(id: string, featured: boolean): Promise<void>`
  - `store.uploadImage(file: File): Promise<string>` (returns public URL)
  - `store.getSiteTheme()`, `store.setSiteTheme()` — unchanged, still sync, still on `localStorage`.
  - `newId()` — unchanged, still exported.
  - `auth.getSession(): Promise<boolean>`
  - `auth.login(email: string, password: string): Promise<{ ok: true } | { ok: false; error: string }>`
  - `auth.logout(): Promise<void>`

- [ ] **Step 1: Replace the full contents of `src/data/store.ts`**

```ts
import { supabase } from "../lib/supabaseClient";
import type { Testimonial, Post, Service, Property, Partner, Category } from "./types";

// ─── Row <-> app-type mapping ──────────────────────────────────────────────────
// DB columns are snake_case; app types stay camelCase as defined in ./types.

type PostRow = {
  id: string; cat: string; cat_label: string; title: string; excerpt: string;
  date: string; read: string; img: string; featured: boolean; body: string;
  type: "text" | "video"; video_url: string;
};

function mapPost(row: PostRow): Post {
  return {
    id: row.id, cat: row.cat, catLabel: row.cat_label, title: row.title,
    excerpt: row.excerpt, date: row.date, read: row.read, img: row.img,
    featured: row.featured, body: row.body, type: row.type, videoUrl: row.video_url,
  };
}

function postToRow(p: Omit<Post, "id">) {
  return {
    cat: p.cat, cat_label: p.catLabel, title: p.title, excerpt: p.excerpt,
    date: p.date, read: p.read, img: p.img, featured: p.featured ?? false,
    body: p.body ?? "", type: p.type ?? "text", video_url: p.videoUrl ?? "",
  };
}

type ServiceRow = {
  id: string; icon_name: string; title: string; description: string;
  details: string; link: string; tag: string;
};

function mapService(row: ServiceRow): Service {
  return {
    id: row.id, iconName: row.icon_name, title: row.title, desc: row.description,
    details: row.details, link: row.link, tag: row.tag,
  };
}

function serviceToRow(s: Omit<Service, "id">) {
  return {
    icon_name: s.iconName, title: s.title, description: s.desc,
    details: s.details ?? "", link: s.link ?? "", tag: s.tag ?? "",
  };
}

type PropertyRow = {
  id: string; img: string; title: string; location: string; price: string;
  type: string; area: string; link: string; video_url: string;
};

function mapProperty(row: PropertyRow): Property {
  return {
    id: row.id, img: row.img, title: row.title, location: row.location,
    price: row.price, type: row.type, area: row.area, link: row.link,
    videoUrl: row.video_url,
  };
}

function propertyToRow(p: Omit<Property, "id">) {
  return {
    img: p.img, title: p.title, location: p.location, price: p.price,
    type: p.type, area: p.area, link: p.link ?? "", video_url: p.videoUrl ?? "",
  };
}

// Testimonial, Partner, Category have no naming mismatch — used as-is.

function assertNoError<T>(data: T | null, error: { message: string } | null): T {
  if (error) throw new Error(error.message);
  return data as T;
}

// ─── Store ──────────────────────────────────────────────────────────────────────

export const store = {
  // Testimonials
  getTestimonials: async (): Promise<Testimonial[]> => {
    const { data, error } = await supabase.from("testimonials").select("*").order("created_at", { ascending: false });
    return assertNoError(data, error) as Testimonial[];
  },
  addTestimonial: async (t: Omit<Testimonial, "id">): Promise<Testimonial> => {
    const { data, error } = await supabase.from("testimonials").insert({ id: newId(), ...t }).select().single();
    return assertNoError(data, error) as Testimonial;
  },
  updateTestimonial: async (id: string, t: Omit<Testimonial, "id">): Promise<Testimonial> => {
    const { data, error } = await supabase.from("testimonials").update(t).eq("id", id).select().single();
    return assertNoError(data, error) as Testimonial;
  },
  deleteTestimonial: async (id: string): Promise<void> => {
    const { error } = await supabase.from("testimonials").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  // Partners
  getPartners: async (): Promise<Partner[]> => {
    const { data, error } = await supabase.from("partners").select("*").order("created_at", { ascending: false });
    return assertNoError(data, error) as Partner[];
  },
  addPartner: async (p: Omit<Partner, "id">): Promise<Partner> => {
    const { data, error } = await supabase.from("partners").insert({ id: newId(), ...p }).select().single();
    return assertNoError(data, error) as Partner;
  },
  updatePartner: async (id: string, p: Omit<Partner, "id">): Promise<Partner> => {
    const { data, error } = await supabase.from("partners").update(p).eq("id", id).select().single();
    return assertNoError(data, error) as Partner;
  },
  deletePartner: async (id: string): Promise<void> => {
    const { error } = await supabase.from("partners").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  // Services
  getServices: async (): Promise<Service[]> => {
    const { data, error } = await supabase.from("services").select("*").order("created_at", { ascending: false });
    return (assertNoError(data, error) as ServiceRow[]).map(mapService);
  },
  addService: async (s: Omit<Service, "id">): Promise<Service> => {
    const { data, error } = await supabase.from("services").insert({ id: newId(), ...serviceToRow(s) }).select().single();
    return mapService(assertNoError(data, error) as ServiceRow);
  },
  updateService: async (id: string, s: Omit<Service, "id">): Promise<Service> => {
    const { data, error } = await supabase.from("services").update(serviceToRow(s)).eq("id", id).select().single();
    return mapService(assertNoError(data, error) as ServiceRow);
  },
  deleteService: async (id: string): Promise<void> => {
    const { error } = await supabase.from("services").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  // Properties
  getProperties: async (): Promise<Property[]> => {
    const { data, error } = await supabase.from("properties").select("*").order("created_at", { ascending: false });
    return (assertNoError(data, error) as PropertyRow[]).map(mapProperty);
  },
  addProperty: async (p: Omit<Property, "id">): Promise<Property> => {
    const { data, error } = await supabase.from("properties").insert({ id: newId(), ...propertyToRow(p) }).select().single();
    return mapProperty(assertNoError(data, error) as PropertyRow);
  },
  updateProperty: async (id: string, p: Omit<Property, "id">): Promise<Property> => {
    const { data, error } = await supabase.from("properties").update(propertyToRow(p)).eq("id", id).select().single();
    return mapProperty(assertNoError(data, error) as PropertyRow);
  },
  deleteProperty: async (id: string): Promise<void> => {
    const { error } = await supabase.from("properties").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  // Categories
  getCategories: async (): Promise<Category[]> => {
    const { data, error } = await supabase.from("categories").select("*");
    return assertNoError(data, error) as Category[];
  },
  addCategory: async (c: Category): Promise<Category> => {
    const { data, error } = await supabase.from("categories").insert(c).select().single();
    return assertNoError(data, error) as Category;
  },
  deleteCategory: async (id: string): Promise<void> => {
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  // Posts
  getPosts: async (): Promise<Post[]> => {
    const { data, error } = await supabase.from("posts").select("*").order("created_at", { ascending: false });
    return (assertNoError(data, error) as PostRow[]).map(mapPost);
  },
  addPost: async (p: Omit<Post, "id">): Promise<Post> => {
    const { data, error } = await supabase.from("posts").insert({ id: newId(), ...postToRow(p) }).select().single();
    return mapPost(assertNoError(data, error) as PostRow);
  },
  updatePost: async (id: string, p: Omit<Post, "id">): Promise<Post> => {
    const { data, error } = await supabase.from("posts").update(postToRow(p)).eq("id", id).select().single();
    return mapPost(assertNoError(data, error) as PostRow);
  },
  deletePost: async (id: string): Promise<void> => {
    const { error } = await supabase.from("posts").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },
  setPostFeatured: async (id: string, featured: boolean): Promise<void> => {
    const { error } = await supabase.from("posts").update({ featured }).eq("id", id);
    if (error) throw new Error(error.message);
  },

  // Images
  uploadImage: async (file: File): Promise<string> => {
    const ext = file.name.split(".").pop() || "bin";
    const path = `${newId()}.${ext}`;
    const { error } = await supabase.storage.from("site-images").upload(path, file);
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from("site-images").getPublicUrl(path);
    return data.publicUrl;
  },

  // Site theme (unchanged — client-only preference, not backoffice content)
  getSiteTheme: (): "dark" | "light" => localStorage.getItem("kcasa_site_theme") === "light" ? "light" : "dark",
  setSiteTheme: (v: "dark" | "light") => {
    localStorage.setItem("kcasa_site_theme", v);
    applyTheme(v);
  },
};

export function applyTheme(t: "dark" | "light") {
  if (t === "light") document.documentElement.setAttribute("data-theme", "light");
  else document.documentElement.removeAttribute("data-theme");
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const auth = {
  getSession: async (): Promise<boolean> => {
    const { data } = await supabase.auth.getSession();
    return !!data.session;
  },
  login: async (email: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },
  logout: async (): Promise<void> => {
    await supabase.auth.signOut();
  },
};

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}
```

- [ ] **Step 2: Verify it type-checks in isolation**

```bash
cd "/mnt/d/Fernando Oliveira"
npx tsc -b
```

Expected: errors from every file that still calls the old sync API (`Login.tsx`, `Layout.tsx`, `ImageInput.tsx`, `App.tsx`, `Blog.tsx`, `BlogPost.tsx`, all 5 admin CRUD pages, `Dashboard.tsx`) — this is expected at this point; those are fixed in Tasks 4–12. Confirm the errors are all about *callers*, not about `store.ts` itself (no error reported at a line inside `src/data/store.ts`).

- [ ] **Step 3: Commit**

```bash
cd "/mnt/d/Fernando Oliveira"
git add src/data/store.ts
git commit -m "Rewrite data store to read/write Supabase instead of localStorage"
```

---

### Task 4: Auth wiring — `Login.tsx` and `Layout.tsx`

**Files:**
- Modify: `src/admin/Login.tsx`
- Modify: `src/admin/Layout.tsx`

**Interfaces:**
- Consumes: `auth.login`, `auth.getSession`, `auth.logout` from Task 3.

- [ ] **Step 1: Update `src/admin/Login.tsx`**

Replace the form's `onSubmit` handler and the user/password fields (Supabase Auth needs an email, not an arbitrary username):

```tsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../data/store";
import { Wordmark } from "../shared";
import { useTheme } from "./theme";

export default function Login() {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const nav = useNavigate();
  const T = useTheme();

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "12px 16px", borderRadius: 10, boxSizing: "border-box",
    background: T.raised, border: `1px solid ${T.border}`,
    color: T.text, fontSize: 14, fontFamily: "inherit", outline: "none",
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSubmitting(true);
    const result = await auth.login(email, pw);
    setSubmitting(false);
    if (result.ok) nav("/admin");
    else setErr(result.error);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: T.bg }}>
      <div
        style={{
          width: 380, padding: "40px 36px", borderRadius: 20,
          background: T.surface, border: `1px solid ${T.border}`,
          boxShadow: T.mode === "light" ? "0 8px 40px oklch(0.4 0.01 250 / 0.12)" : "0 24px 64px oklch(0.1 0.01 250 / 0.5)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <Wordmark textColor={T.text} />
          <p style={{ marginTop: 8, fontSize: 10, letterSpacing: "0.28em", textTransform: "uppercase", color: T.faint }}>
            Backoffice
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label style={{ display: "block", fontSize: 10, letterSpacing: "0.24em", textTransform: "uppercase", color: T.faint, marginBottom: 6 }}>
              Email
            </label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" style={inputStyle}
              onFocus={(e) => (e.currentTarget.style.borderColor = T.accent)}
              onBlur={(e) => (e.currentTarget.style.borderColor = T.border)}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 10, letterSpacing: "0.24em", textTransform: "uppercase", color: T.faint, marginBottom: 6 }}>
              Palavra-passe
            </label>
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required autoComplete="current-password" style={inputStyle}
              onFocus={(e) => (e.currentTarget.style.borderColor = T.accent)}
              onBlur={(e) => (e.currentTarget.style.borderColor = T.border)}
            />
          </div>
          {err && <p style={{ fontSize: 12, color: T.danger, margin: 0 }}>{err}</p>}
          <button
            type="submit"
            disabled={submitting}
            style={{
              marginTop: 8, padding: "13px 0", borderRadius: 10, border: 0,
              background: `linear-gradient(135deg, ${T.accentDeep}, ${T.accent})`,
              color: "white", fontSize: 13, fontWeight: 600, cursor: submitting ? "default" : "pointer", fontFamily: "inherit",
              opacity: submitting ? 0.7 : 1,
            }}
          >
            {submitting ? "A entrar…" : "Entrar →"}
          </button>
        </form>

        <p style={{ marginTop: 20, textAlign: "center", fontSize: 11, color: T.faint }}>
          Modo: <button onClick={T.toggle} style={{ background: "none", border: 0, color: T.accent, fontSize: 11, cursor: "pointer", fontFamily: "inherit", padding: 0 }}>
            {T.mode === "dark" ? "☀ Claro" : "☾ Escuro"}
          </button>
        </p>
      </div>

    </div>
  );
}
```

- [ ] **Step 2: Update `AdminGuard` in `src/admin/Layout.tsx`**

Replace lines 1–10 (imports and `AdminGuard`):

```tsx
import { useEffect, useState } from "react";
import { Navigate, Outlet, NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, MessageSquare, FileText, Briefcase, Building, Handshake, LogOut, Sun, Moon, Globe } from "lucide-react";
import { auth, store, applyTheme } from "../data/store";
import { Wordmark } from "../shared";
import { useTheme } from "./theme";

export function AdminGuard() {
  const [status, setStatus] = useState<"checking" | "in" | "out">("checking");

  useEffect(() => {
    auth.getSession().then((ok) => setStatus(ok ? "in" : "out"));
  }, []);

  if (status === "checking") return null;
  return status === "in" ? <Outlet /> : <Navigate to="/admin/login" replace />;
}
```

- [ ] **Step 3: Update the logout button in `src/admin/Layout.tsx`**

Find this block (currently around line 106):

```tsx
          <button
            onClick={() => { auth.logout(); nav("/admin/login"); }}
```

Replace with:

```tsx
          <button
            onClick={() => { auth.logout().then(() => nav("/admin/login")); }}
```

- [ ] **Step 4: Manual verification**

```bash
cd "/mnt/d/Fernando Oliveira"
npm run dev
```

Open `http://localhost:5173/admin` in a browser. Expected: redirected to `/admin/login` (no session yet). Log in with the email/password created in Task 1, Step 6. Expected: redirected to `/admin`, dashboard loads (will still error on `store.getTestimonials()`/`store.getPosts()` calls until Task 12 — that's expected, not a regression from this task). Reload the page. Expected: still logged in (session persisted by `supabase-js` in `localStorage` under its own key — this is Supabase's session token, unrelated to the app content this migration removes from `localStorage`). Click "Sair". Expected: redirected to `/admin/login`, and reloading `/admin` afterwards redirects to login again.

Try logging in with a wrong password. Expected: the error message from Supabase (e.g. "Invalid login credentials") appears under the form.

- [ ] **Step 5: Commit**

```bash
cd "/mnt/d/Fernando Oliveira"
git add src/admin/Login.tsx src/admin/Layout.tsx
git commit -m "Switch backoffice login to Supabase Auth"
```

---

### Task 5: Image upload — `ImageInput.tsx`

**Files:**
- Modify: `src/admin/ImageInput.tsx`

**Interfaces:**
- Consumes: `store.uploadImage(file: File): Promise<string>` from Task 3.

- [ ] **Step 1: Replace the file-upload handler**

Add the import and replace `handleFile`:

```tsx
import { useRef, useState } from "react";
import { Upload, Link as LinkIcon } from "lucide-react";
import { useTheme } from "./theme";
import { store } from "../data/store";
```

```tsx
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await store.uploadImage(file);
      onChange(url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Falha no upload da imagem.");
    } finally {
      setUploading(false);
    }
  };
```

- [ ] **Step 2: Update the mode detection and button label**

The `mode` state used `value.startsWith("data:")` to detect an uploaded image; that's no longer how uploads are represented (uploads now produce a normal `https://` Storage URL, indistinguishable by prefix from a pasted URL). Replace:

```tsx
  const [mode, setMode] = useState<"url" | "upload">(value.startsWith("data:") ? "upload" : "url");
```

with:

```tsx
  const [mode, setMode] = useState<"url" | "upload">("url");
```

And replace the two remaining `value.startsWith("data:")` checks in the upload-mode button and the URL input:

```tsx
      {mode === "url" ? (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://..."
          style={inputStyle}
          onFocus={(e) => (e.currentTarget.style.borderColor = T.accent)}
          onBlur={(e) => (e.currentTarget.style.borderColor = T.border)}
        />
      ) : (
        <>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} style={{ display: "none" }} />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            style={{ ...inputStyle, cursor: uploading ? "default" : "pointer", textAlign: "left", color: T.faint, display: "flex", alignItems: "center", gap: 8 }}
          >
            <Upload size={14} style={{ color: T.accent, flexShrink: 0 }} />
            {uploading ? "A carregar…" : "Escolher ficheiro…"}
          </button>
        </>
      )}
```

- [ ] **Step 3: Manual verification**

```bash
cd "/mnt/d/Fernando Oliveira"
npm run dev
```

Log into `/admin` (Task 4 must be done and Task 1's storage bucket must exist). Open any form that uses `ImageInput` (e.g. `/admin/partners` → Adicionar) — this will still fail end-to-end until Task 8 makes `Partners.tsx` async, so for this task's own verification, test the upload directly: open the browser console on any admin page and run:

```js
const input = document.createElement("input");
input.type = "file";
document.body.appendChild(input);
```

then manually pick a small image via the actual UI once Task 8 is done — **defer full manual verification of this task to Task 8's verification step**, since `ImageInput` has no standalone page. Note that dependency in the task itself: this task's code change is verified together with Task 8.

- [ ] **Step 4: Commit**

```bash
cd "/mnt/d/Fernando Oliveira"
git add src/admin/ImageInput.tsx
git commit -m "Upload images to Supabase Storage instead of embedding base64"
```

---

### Task 6: Public pages — async data fetching

**Files:**
- Modify: `src/App.tsx` (4 sections: `ServicesSection`, `PropertiesSection`, `PartnersSection`, `TestimonialsSection`)
- Modify: `src/Blog.tsx` (`Blog` root component)
- Modify: `src/BlogPost.tsx`

**Interfaces:**
- Consumes: `store.getServices`, `store.getProperties`, `store.getPartners`, `store.getTestimonials`, `store.getPosts`, `store.getCategories` from Task 3.

- [ ] **Step 1: `src/App.tsx` — `ServicesSection` (around line 312)**

Replace:

```tsx
  const [services] = useState<Service[]>(store.getServices);
```

with:

```tsx
  const [services, setServices] = useState<Service[]>([]);
  useEffect(() => { store.getServices().then(setServices); }, []);
```

- [ ] **Step 2: `src/App.tsx` — `PropertiesSection` (around line 632)**

Replace:

```tsx
  const [properties] = useState<Property[]>(store.getProperties);
```

with:

```tsx
  const [properties, setProperties] = useState<Property[]>([]);
  useEffect(() => { store.getProperties().then(setProperties); }, []);
```

- [ ] **Step 3: `src/App.tsx` — `PartnersSection` (around line 676)**

Replace:

```tsx
  const [partners] = useState<Partner[]>(store.getPartners);
```

with:

```tsx
  const [partners, setPartners] = useState<Partner[]>([]);
  useEffect(() => { store.getPartners().then(setPartners); }, []);
```

- [ ] **Step 4: `src/App.tsx` — `TestimonialsSection` (around line 800)**

Replace:

```tsx
  const [testimonials] = useState<Testimonial[]>(store.getTestimonials);
```

with:

```tsx
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  useEffect(() => { store.getTestimonials().then(setTestimonials); }, []);
```

(`useEffect` is already imported at the top of `App.tsx` — no import changes needed in this file.)

- [ ] **Step 5: `src/Blog.tsx` — add `useEffect` import and fetch posts/categories**

Replace the import line:

```tsx
import { useState } from "react";
```

with:

```tsx
import { useState, useEffect } from "react";
```

Replace (around line 362–364):

```tsx
  const [filter, setFilter] = useState("all");
  const [posts] = useState<Post[]>(store.getPosts);
  const [cats] = useState<Category[]>(store.getCategories);
```

with:

```tsx
  const [filter, setFilter] = useState("all");
  const [posts, setPosts] = useState<Post[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  useEffect(() => { store.getPosts().then(setPosts); store.getCategories().then(setCats); }, []);
```

- [ ] **Step 6: `src/BlogPost.tsx` — fetch posts asynchronously with a loading gate**

Replace the full file's top section (imports and the start of the component, through the `if (!post)` block) — lines 1–49:

```tsx
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Clock, Calendar } from "lucide-react";
import { motion } from "framer-motion";
import { C, ScrollProgress, Header, Footer } from "./shared";
import { getYoutubeEmbedUrl } from "@/lib/utils";
import { store } from "./data/store";
import type { Post } from "./data/types";

function BodyContent({ body }: { body: string }) {
  const paragraphs = body.split(/\n\n+/).filter(Boolean);
  return (
    <>
      {paragraphs.map((p, i) => (
        <p
          key={i}
          style={{
            fontSize: 17,
            lineHeight: 1.8,
            color: C.dimS,
            marginBottom: 28,
          }}
        >
          {p}
        </p>
      ))}
    </>
  );
}

export default function BlogPost() {
  const { id } = useParams<{ id: string }>();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    store.getPosts().then((p) => { setPosts(p); setLoading(false); });
  }, []);

  const post = posts.find((p) => p.id === id);

  if (loading) return null;

  if (!post) {
    return (
      <div style={{ minHeight: "100vh", background: C.bg, display: "flex", flexDirection: "column" }}>
        <Header />
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: '"Instrument Serif", serif', fontSize: 96, color: C.gold, lineHeight: 1 }}>404</div>
            <p style={{ color: C.dimS, fontSize: 16, marginTop: 12, marginBottom: 28 }}>Artigo não encontrado.</p>
            <Link to="/blog" style={{ color: C.gold, fontSize: 14, fontWeight: 500 }}>← Voltar ao blogue</Link>
          </div>
        </div>
        <Footer compact />
      </div>
    );
  }
```

Leave the rest of the file (everything after line 49 in the original) untouched — it already consumes `post` the same way.

- [ ] **Step 7: Verify it type-checks**

```bash
cd "/mnt/d/Fernando Oliveira"
npx tsc -b
```

Expected: no errors referencing `App.tsx`, `Blog.tsx`, or `BlogPost.tsx` anymore (errors may remain for the still-unconverted admin pages — that's expected until Tasks 7–12).

- [ ] **Step 8: Manual verification**

```bash
cd "/mnt/d/Fernando Oliveira"
npm run dev
```

Open `http://localhost:5173/` (requires Task 1 done, so real data exists). Expected: services, properties, partners, and testimonials sections render the seeded content (same as what used to be hardcoded `DEFAULT_*`). Open `http://localhost:5173/blog`. Expected: 10 seeded posts render, one as the featured post. Click into a post. Expected: the post detail page renders its body; visiting a non-existent post id (e.g. `/blog/does-not-exist`) shows the 404 view after a brief blank moment (not immediately, since `loading` gates it).

- [ ] **Step 9: Commit**

```bash
cd "/mnt/d/Fernando Oliveira"
git add src/App.tsx src/Blog.tsx src/BlogPost.tsx
git commit -m "Fetch public site content from Supabase instead of localStorage"
```

---

### Task 7: Admin — `Testimonials.tsx` async CRUD

**Files:**
- Modify: `src/admin/Testimonials.tsx`

**Interfaces:**
- Consumes: `store.getTestimonials`, `store.addTestimonial`, `store.updateTestimonial`, `store.deleteTestimonial` from Task 3.

- [ ] **Step 1: Add `useEffect` to the import and replace the component's state/handlers**

Replace the import line:

```tsx
import { useState } from "react";
```

with:

```tsx
import { useState, useEffect } from "react";
```

Replace lines 74–89 (the `Testimonials` component body up to `handleDelete`):

```tsx
export default function Testimonials() {
  const T = useTheme();
  const [items, setItems] = useState<Testimonial[]>([]);
  const [modal, setModal] = useState<{ mode: "add" } | { mode: "edit"; item: Testimonial } | null>(null);

  useEffect(() => { store.getTestimonials().then(setItems); }, []);

  const handleSave = async (data: Omit<Testimonial, "id">) => {
    try {
      if (modal?.mode === "add") {
        const created = await store.addTestimonial(data);
        setItems((prev) => [created, ...prev]);
      } else if (modal?.mode === "edit") {
        const updated = await store.updateTestimonial(modal.item.id, data);
        setItems((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      }
      setModal(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Falha ao guardar o testemunho.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Eliminar este testemunho?")) return;
    try {
      await store.deleteTestimonial(id);
      setItems((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Falha ao eliminar o testemunho.");
    }
  };
```

- [ ] **Step 2: Verify it type-checks**

```bash
cd "/mnt/d/Fernando Oliveira"
npx tsc -b
```

Expected: no errors referencing `src/admin/Testimonials.tsx`.

- [ ] **Step 3: Manual verification**

```bash
cd "/mnt/d/Fernando Oliveira"
npm run dev
```

Log into `/admin/testimonials`. Expected: the 3 seeded testimonials render. Click "Adicionar", fill the form, save. Expected: new testimonial appears in the list immediately, and reappears after a full page reload (proving it persisted to Supabase, not just local state). Edit one, save. Expected: change reflected immediately and after reload. Delete one. Expected: removed immediately and after reload. Open the same URL in a private/incognito window: expected to see the same current list (this is the actual fix for the reported bug — verify it explicitly here).

- [ ] **Step 4: Commit**

```bash
cd "/mnt/d/Fernando Oliveira"
git add src/admin/Testimonials.tsx
git commit -m "Make Testimonials admin page read/write Supabase"
```

---

### Task 8: Admin — `Partners.tsx` async CRUD (and full `ImageInput` verification)

**Files:**
- Modify: `src/admin/Partners.tsx`

**Interfaces:**
- Consumes: `store.getPartners`, `store.addPartner`, `store.updatePartner`, `store.deletePartner` from Task 3; exercises `ImageInput` from Task 5.

- [ ] **Step 1: Add `useEffect` to the import and replace the component's state/handlers**

Replace the import line:

```tsx
import { useState } from "react";
```

with:

```tsx
import { useState, useEffect } from "react";
```

Replace lines 66–81 (the `Partners` component body up to `handleDelete`):

```tsx
export default function Partners() {
  const T = useTheme();
  const [items, setItems] = useState<Partner[]>([]);
  const [modal, setModal] = useState<{ mode: "add" } | { mode: "edit"; item: Partner } | null>(null);

  useEffect(() => { store.getPartners().then(setItems); }, []);

  const handleSave = async (data: Omit<Partner, "id">) => {
    try {
      if (modal?.mode === "add") {
        const created = await store.addPartner(data);
        setItems((prev) => [created, ...prev]);
      } else if (modal?.mode === "edit") {
        const updated = await store.updatePartner(modal.item.id, data);
        setItems((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      }
      setModal(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Falha ao guardar o parceiro.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Eliminar este parceiro?")) return;
    try {
      await store.deletePartner(id);
      setItems((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Falha ao eliminar o parceiro.");
    }
  };
```

- [ ] **Step 2: Verify it type-checks**

```bash
cd "/mnt/d/Fernando Oliveira"
npx tsc -b
```

Expected: no errors referencing `src/admin/Partners.tsx`.

- [ ] **Step 3: Manual verification (also closes out Task 5's deferred check)**

```bash
cd "/mnt/d/Fernando Oliveira"
npm run dev
```

Log into `/admin/partners`. Expected: 7 seeded partners render. Click "Adicionar", switch the image field to "Upload", pick a small local image file. Expected: "A carregar…" shows briefly, then a thumbnail preview appears with a Supabase Storage URL (starts with the project URL, e.g. `https://juxvfcmujivwnfupawqk.supabase.co/storage/v1/object/public/site-images/...`) — inspect the `<img>` `src` in devtools to confirm. Save. Expected: new partner appears with that image, persists after reload. Delete it.

- [ ] **Step 4: Commit**

```bash
cd "/mnt/d/Fernando Oliveira"
git add src/admin/Partners.tsx
git commit -m "Make Partners admin page read/write Supabase"
```

---

### Task 9: Admin — `Services.tsx` async CRUD

**Files:**
- Modify: `src/admin/Services.tsx:1,248-261` (imports and the component body containing `items`/`persist`/`handleSave`/`handleDelete` — exact surrounding lines depend on the icon list length already in the file; anchor on the `useState<Service[]>(store.getServices)` line found by `grep -n "useState<Service" src/admin/Services.tsx`)

**Interfaces:**
- Consumes: `store.getServices`, `store.addService`, `store.updateService`, `store.deleteService` from Task 3.

- [ ] **Step 1: Confirm current line numbers before editing**

```bash
cd "/mnt/d/Fernando Oliveira"
grep -n "^import { useState }\|useState<Service>\|useState<Service\[\]>\|const persist\|handleSave\|handleDelete" src/admin/Services.tsx
```

Use the reported line numbers to locate the exact block — the code below is what that block's contents must become, regardless of its line numbers.

- [ ] **Step 2: Add `useEffect` to the import**

Replace:

```tsx
import { useState } from "react";
```

with:

```tsx
import { useState, useEffect } from "react";
```

- [ ] **Step 3: Replace the state and handlers**

Find (matches the pattern confirmed in Step 1):

```tsx
  const [items, setItems] = useState<Service[]>(store.getServices);
```
```tsx
  const persist = (next: Service[]) => { setItems(next); store.setServices(next); };
```
```tsx
    if (modal?.mode === "add") persist([...items, { id: newId(), ...data }]);
    else if (modal?.mode === "edit") persist(items.map((s) => (s.id === modal.item.id ? { ...modal.item, ...data } : s)));
```
```tsx
    if (confirm("Eliminar este serviço?")) persist(items.filter((s) => s.id !== id));
```

Replace this whole group with:

```tsx
  const [items, setItems] = useState<Service[]>([]);

  useEffect(() => { store.getServices().then(setItems); }, []);

  const handleSave = async (data: Omit<Service, "id">) => {
    try {
      if (modal?.mode === "add") {
        const created = await store.addService(data);
        setItems((prev) => [created, ...prev]);
      } else if (modal?.mode === "edit") {
        const updated = await store.updateService(modal.item.id, data);
        setItems((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      }
      setModal(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Falha ao guardar o serviço.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Eliminar este serviço?")) return;
    try {
      await store.deleteService(id);
      setItems((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Falha ao eliminar o serviço.");
    }
  };
```

Keep whatever code sits between `handleSave`'s old definition and `handleDelete` (e.g. `modal` state declaration) exactly where it already is — only the 4 quoted fragments above are replaced; do not reorder surrounding code. `newId` import can be dropped from `src/admin/Services.tsx` only if nothing else in the file still calls it — check with `grep -n "newId" src/admin/Services.tsx` after this edit and remove the now-unused import if the only match left is the import line itself.

- [ ] **Step 4: Verify it type-checks**

```bash
cd "/mnt/d/Fernando Oliveira"
npx tsc -b
```

Expected: no errors referencing `src/admin/Services.tsx`.

- [ ] **Step 5: Manual verification**

```bash
cd "/mnt/d/Fernando Oliveira"
npm run dev
```

Log into `/admin/services`. Expected: 6 seeded services render. Add, edit, and delete one, confirming each persists across a full page reload and is visible from a private/incognito window.

- [ ] **Step 6: Commit**

```bash
cd "/mnt/d/Fernando Oliveira"
git add src/admin/Services.tsx
git commit -m "Make Services admin page read/write Supabase"
```

---

### Task 10: Admin — `Properties.tsx` async CRUD

**Files:**
- Modify: `src/admin/Properties.tsx` (same pattern as Task 9; anchor on `useState<Property[]>(store.getProperties)` at line 100 and the surrounding block at lines 100–112 confirmed earlier)

**Interfaces:**
- Consumes: `store.getProperties`, `store.addProperty`, `store.updateProperty`, `store.deleteProperty` from Task 3.

- [ ] **Step 1: Add `useEffect` to the import**

```bash
cd "/mnt/d/Fernando Oliveira"
grep -n "^import { useState }" src/admin/Properties.tsx
```

Replace that line:

```tsx
import { useState } from "react";
```

with:

```tsx
import { useState, useEffect } from "react";
```

- [ ] **Step 2: Replace the state and handlers (lines 100–112 as read during planning)**

Find:

```tsx
  const [items, setItems] = useState<Property[]>(store.getProperties);
```
```tsx
  const persist = (next: Property[]) => { setItems(next); store.setProperties(next); };
```
```tsx
    if (modal?.mode === "add") persist([...items, { id: newId(), ...data }]);
    else if (modal?.mode === "edit") persist(items.map((p) => (p.id === modal.item.id ? { ...modal.item, ...data } : p)));
```
```tsx
    if (confirm("Eliminar este imóvel?")) persist(items.filter((p) => p.id !== id));
```

Replace this group with:

```tsx
  const [items, setItems] = useState<Property[]>([]);

  useEffect(() => { store.getProperties().then(setItems); }, []);

  const handleSave = async (data: Omit<Property, "id">) => {
    try {
      if (modal?.mode === "add") {
        const created = await store.addProperty(data);
        setItems((prev) => [created, ...prev]);
      } else if (modal?.mode === "edit") {
        const updated = await store.updateProperty(modal.item.id, data);
        setItems((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      }
      setModal(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Falha ao guardar o imóvel.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Eliminar este imóvel?")) return;
    try {
      await store.deleteProperty(id);
      setItems((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Falha ao eliminar o imóvel.");
    }
  };
```

As in Task 9, drop the `newId` import only if `grep -n "newId" src/admin/Properties.tsx` shows no remaining call sites after this edit.

- [ ] **Step 3: Verify it type-checks**

```bash
cd "/mnt/d/Fernando Oliveira"
npx tsc -b
```

Expected: no errors referencing `src/admin/Properties.tsx`.

- [ ] **Step 4: Manual verification**

```bash
cd "/mnt/d/Fernando Oliveira"
npm run dev
```

Log into `/admin/properties`. Expected: 8 seeded properties render. Add, edit, and delete one, confirming persistence across reload and visibility from a private/incognito window.

- [ ] **Step 5: Commit**

```bash
cd "/mnt/d/Fernando Oliveira"
git add src/admin/Properties.tsx
git commit -m "Make Properties admin page read/write Supabase"
```

---

### Task 11: Admin — `Posts.tsx` async CRUD (including categories)

**Files:**
- Modify: `src/admin/Posts.tsx`

**Interfaces:**
- Consumes: `store.getPosts`, `store.addPost`, `store.updatePost`, `store.deletePost`, `store.setPostFeatured`, `store.getCategories`, `store.addCategory`, `store.deleteCategory` from Task 3.

- [ ] **Step 1: Add `useEffect` to the import**

Replace:

```tsx
import { useState } from "react";
```

with:

```tsx
import { useState, useEffect } from "react";
```

- [ ] **Step 2: Replace `CatsModal`'s state and persist logic (lines 21–35)**

Find:

```tsx
function CatsModal({ onClose, onChanged }: { onClose: () => void; onChanged: (c: Category[]) => void }) {
  const T = useTheme();
  const [cats, setCats] = useState<Category[]>(store.getCategories());
  const [input, setInput] = useState("");

  const persist = (next: Category[]) => { setCats(next); store.setCategories(next); onChanged(next); };

  const add = () => {
    const label = input.trim();
    if (!label) return;
    const id = label.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
    if (cats.some((c) => c.id === id)) return;
    persist([...cats, { id, label }]);
    setInput("");
  };
```

Replace with:

```tsx
function CatsModal({ cats: initialCats, onClose, onChanged }: { cats: Category[]; onClose: () => void; onChanged: (c: Category[]) => void }) {
  const T = useTheme();
  const [cats, setCats] = useState<Category[]>(initialCats);
  const [input, setInput] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);

  useEffect(() => { store.getPosts().then(setPosts); }, []);

  const add = async () => {
    const label = input.trim();
    if (!label) return;
    const id = label.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
    if (cats.some((c) => c.id === id)) return;
    try {
      const created = await store.addCategory({ id, label });
      const next = [...cats, created];
      setCats(next);
      onChanged(next);
      setInput("");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Falha ao criar a categoria.");
    }
  };
```

This drops the `CatsModal`'s own `store.getPosts()` call used only to count posts per category (previously synchronous) in favor of a `useEffect`-fetched `posts` list, since counting requires the posts data and that call was already reading the same source. It also takes `cats` as a prop now instead of re-reading `store.getCategories()` itself, since the parent (`Posts`) already holds the current list — avoids two components independently fetching and risking staleness between them.

- [ ] **Step 3: Update the category delete button inside `CatsModal`**

Find (inside the `cats.map` block):

```tsx
                <button onClick={() => {
                  const n = store.getPosts().filter((p) => p.cat === c.id).length;
                  if (n > 0 && !confirm(`Esta categoria tem ${n} artigo(s). Eliminar mesmo assim?`)) return;
                  persist(cats.filter((x) => x.id !== c.id));
                }} style={{ background: "none", border: 0, cursor: "pointer", color: T.faint, padding: 4 }}
```

Replace with:

```tsx
                <button onClick={async () => {
                  const n = posts.filter((p) => p.cat === c.id).length;
                  if (n > 0 && !confirm(`Esta categoria tem ${n} artigo(s). Eliminar mesmo assim?`)) return;
                  try {
                    await store.deleteCategory(c.id);
                    const next = cats.filter((x) => x.id !== c.id);
                    setCats(next);
                    onChanged(next);
                  } catch (err) {
                    alert(err instanceof Error ? err.message : "Falha ao eliminar a categoria.");
                  }
                }} style={{ background: "none", border: 0, cursor: "pointer", color: T.faint, padding: 4 }}
```

Also update the count line inside the render (a few lines above, in the `cats.map`):

```tsx
            const count = store.getPosts().filter((p) => p.cat === c.id).length;
```

Replace with:

```tsx
            const count = posts.filter((p) => p.cat === c.id).length;
```

- [ ] **Step 4: Replace the `Posts` component's state and handlers (originally lines 193–209)**

Find:

```tsx
export default function Posts() {
  const T = useTheme();
  const [cats, setCats] = useState<Category[]>(store.getCategories);
  const [items, setItems] = useState<Post[]>(store.getPosts);
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState<{ mode: "add" } | { mode: "edit"; item: Post } | null>(null);
  const [showCats, setShowCats] = useState(false);

  const persist = (next: Post[]) => { setItems(next); store.setPosts(next); };
  const handleSave = (data: PostForm) => {
    if (modal?.mode === "add") persist([{ id: newId(), ...data }, ...items]);
    else if (modal?.mode === "edit") persist(items.map((p) => (p.id === modal.item.id ? { ...modal.item, ...data } : p)));
    setModal(null);
  };
  const handleDelete = (id: string) => { if (confirm("Eliminar este artigo?")) persist(items.filter((p) => p.id !== id)); };
  const toggleFeatured = (id: string) => persist(items.map((p) => ({ ...p, featured: p.id === id ? !p.featured : p.featured })));
  const visible = filter === "all" ? items : items.filter((p) => p.cat === filter);
```

Replace with:

```tsx
export default function Posts() {
  const T = useTheme();
  const [cats, setCats] = useState<Category[]>([]);
  const [items, setItems] = useState<Post[]>([]);
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState<{ mode: "add" } | { mode: "edit"; item: Post } | null>(null);
  const [showCats, setShowCats] = useState(false);

  useEffect(() => {
    store.getCategories().then(setCats);
    store.getPosts().then(setItems);
  }, []);

  const handleSave = async (data: PostForm) => {
    try {
      if (modal?.mode === "add") {
        const created = await store.addPost(data);
        setItems((prev) => [created, ...prev]);
      } else if (modal?.mode === "edit") {
        const updated = await store.updatePost(modal.item.id, data);
        setItems((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      }
      setModal(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Falha ao guardar o artigo.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Eliminar este artigo?")) return;
    try {
      await store.deletePost(id);
      setItems((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Falha ao eliminar o artigo.");
    }
  };

  const toggleFeatured = async (id: string) => {
    const current = items.find((p) => p.id === id);
    if (!current) return;
    try {
      await store.setPostFeatured(id, !current.featured);
      setItems((prev) => prev.map((p) => (p.id === id ? { ...p, featured: !p.featured } : p)));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Falha ao atualizar o destaque.");
    }
  };

  const visible = filter === "all" ? items : items.filter((p) => p.cat === filter);
```

- [ ] **Step 5: Update the `CatsModal` usage at the bottom of the file**

Find:

```tsx
      {showCats && <CatsModal onClose={() => setShowCats(false)} onChanged={(next) => { setCats(next); setFilter("all"); }} />}
```

Replace with:

```tsx
      {showCats && <CatsModal cats={cats} onClose={() => setShowCats(false)} onChanged={(next) => { setCats(next); setFilter("all"); }} />}
```

- [ ] **Step 6: Remove the now-unused `newId` import if nothing else in the file calls it**

```bash
cd "/mnt/d/Fernando Oliveira"
grep -n "newId" src/admin/Posts.tsx
```

If the only remaining match is the `import { store, newId } from "../data/store";` line itself, change it to `import { store } from "../data/store";`.

- [ ] **Step 7: Verify it type-checks**

```bash
cd "/mnt/d/Fernando Oliveira"
npx tsc -b
```

Expected: no errors referencing `src/admin/Posts.tsx`.

- [ ] **Step 8: Manual verification**

```bash
cd "/mnt/d/Fernando Oliveira"
npm run dev
```

Log into `/admin/posts`. Expected: 10 seeded posts render. Add a post, edit one, toggle its "destaque" star, delete one — confirm each persists across reload and is visible from a private/incognito window. Open "Categorias", add a new category, confirm it appears in the post form's category dropdown after closing the modal; delete a category that has 0 posts (should delete immediately) and one that has posts (should show the confirm prompt with the correct count).

- [ ] **Step 9: Commit**

```bash
cd "/mnt/d/Fernando Oliveira"
git add src/admin/Posts.tsx
git commit -m "Make Posts admin page (and categories) read/write Supabase"
```

---

### Task 12: Admin — `Dashboard.tsx` async stats

**Files:**
- Modify: `src/admin/Dashboard.tsx`

**Interfaces:**
- Consumes: `store.getTestimonials`, `store.getPosts` from Task 3.

- [ ] **Step 1: Replace the imports and the synchronous data reads**

Replace:

```tsx
import { Link } from "react-router-dom";
import { MessageSquare, FileText, Star, Tag } from "lucide-react";
import { store } from "../data/store";
import { useTheme } from "./theme";

export default function Dashboard() {
  const T = useTheme();
  const testimonials = store.getTestimonials();
  const posts = store.getPosts();
  const featured = posts.filter((p) => p.featured).length;
```

with:

```tsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MessageSquare, FileText, Star, Tag } from "lucide-react";
import { store } from "../data/store";
import type { Testimonial, Post } from "../data/types";
import { useTheme } from "./theme";

export default function Dashboard() {
  const T = useTheme();
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);

  useEffect(() => {
    store.getTestimonials().then(setTestimonials);
    store.getPosts().then(setPosts);
  }, []);

  const featured = posts.filter((p) => p.featured).length;
```

The rest of the component (the `stats` array, `catCounts` reduce, and JSX) already reads `testimonials`/`posts`/`featured` as plain arrays/numbers — no other changes needed; with both starting as `[]`, the stat cards simply show `0` until the fetch resolves, then update.

- [ ] **Step 2: Verify it type-checks**

```bash
cd "/mnt/d/Fernando Oliveira"
npx tsc -b
```

Expected: no TypeScript errors anywhere in the project — this is the last file that referenced the old synchronous `store` API, so this should be a clean, error-free build.

- [ ] **Step 3: Manual verification**

```bash
cd "/mnt/d/Fernando Oliveira"
npm run dev
```

Log into `/admin`. Expected: the dashboard briefly shows 0s, then updates to the real counts (3 testimonials, 10 posts, 1 featured) within a fraction of a second. Category counts under "Artigos por categoria" match the seeded posts' categories.

- [ ] **Step 4: Commit**

```bash
cd "/mnt/d/Fernando Oliveira"
git add src/admin/Dashboard.tsx
git commit -m "Make Dashboard admin page read Supabase stats"
```

---

### Task 13: Full build check, cross-browser verification, and cleanup

**Files:** none new — this task only verifies and, if needed, deletes now-dead code.

- [ ] **Step 1: Full type-check and production build**

```bash
cd "/mnt/d/Fernando Oliveira"
npm run build
```

Expected: builds cleanly (`tsc -b && vite build`), no TypeScript errors, no Vite warnings about missing exports.

- [ ] **Step 2: Confirm no remaining references to the old localStorage content API**

```bash
cd "/mnt/d/Fernando Oliveira"
grep -rn "kcasa_testimonials\|kcasa_posts\|kcasa_services\|kcasa_properties\|kcasa_partners\|kcasa_categories\|kcasa_admin" src
```

Expected: no matches (all of these were the old `localStorage` keys for content + the old fixed-login flag; `kcasa_site_theme` is intentionally not in this list and should still appear in `src/data/store.ts` — confirm separately with `grep -n kcasa_site_theme src/data/store.ts`, expected one match).

- [ ] **Step 3: Cross-browser verification of the original bug report**

```bash
cd "/mnt/d/Fernando Oliveira"
npm run dev
```

In Browser A: log into `/admin`, add a new testimonial. In Browser B (or a private/incognito window) with no prior session: open the public homepage. Expected: the new testimonial from Browser A appears in Browser B. This is the exact scenario reported by the site owner's friend — confirm it now works before considering the migration done.

- [ ] **Step 4: Deploy environment variables reminder**

This step is a manual action outside this repo, not something to run: before deploying, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the Vercel project's Environment Variables (Project → Settings → Environment Variables, for Production/Preview/Development as applicable), using the same values as `.env.example`. Without this, the production build will build successfully but throw the error from `src/lib/supabaseClient.ts` at runtime in the browser.

- [ ] **Step 5: Commit any cleanup from Step 2 (only if something needed removing)**

```bash
cd "/mnt/d/Fernando Oliveira"
git status
```

If Step 2 required deleting dead code, `git add` the affected files and commit with a message describing what was removed. If nothing needed removing (expected, since Tasks 3–12 already did the rewrite in place), skip this step — there is nothing to commit.
