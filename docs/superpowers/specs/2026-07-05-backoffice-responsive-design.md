# Backoffice responsive revamp — design spec

## Problem

The admin backoffice (`src/admin/*`) does not work on mobile. It was built entirely
with inline styles and fixed pixel dimensions (no media queries): a 232px sidebar
that's always visible, fixed-width modals (420–520px), 3-column grids, and
horizontally-unwrapping list rows. On a phone the layout overflows, the sidebar
eats the whole screen, and forms/modals are unusable.

The user needs **full editing capability on mobile** — not just viewing the
dashboard, but creating/editing properties, posts, services, testimonials, and
partners, including image upload, while on a phone.

## Scope

All files under `src/admin/`:
- `Layout.tsx` — sidebar/nav shell
- `Dashboard.tsx` — stat cards + category tags
- `Testimonials.tsx`, `Posts.tsx`, `Services.tsx`, `Properties.tsx`, `Partners.tsx`
  — each has an identical shape: page header + "Adicionar" button, a flex-row
  list of items (thumbnail + text + action buttons), and a centered fixed-width
  modal with a form inside.
- `Login.tsx` — standalone centered card.
- `ImageInput.tsx` — used inside every modal form; not expected to need layout
  changes beyond inheriting the mobile modal width.

Out of scope: the public-facing site (`src/App.tsx`, `Blog.tsx`, `BlogPost.tsx`),
which already uses Tailwind responsive classes and is not part of this complaint.

## Approach

Tailwind utility classes (already configured in this project via
`@tailwindcss/vite`) drive all responsive **structural** changes: widths, grids,
flex-direction, padding, column counts. The existing `theme.tsx` JS color-token
system (`T.bg`, `T.surface`, `T.accent`, etc., consumed via inline `style={{ }}`)
is left completely untouched — colors, gradients, shadows, and the dark/light
toggle keep working exactly as they do today. This mixed approach (Tailwind
classes for layout + inline styles for theme colors) already exists in the
codebase in a couple of places (e.g. `Properties.tsx`'s
`className="grid grid-cols-2 gap-3"`), so this extends an established pattern
rather than introducing a new one.

Single breakpoint: Tailwind's `md` (768px). Below it is "mobile" and gets the
stacked/drawer treatment described below; `md:` and up keeps the current
desktop layout unchanged. No intermediate tablet tier.

## Design

### 1. App shell / navigation (`Layout.tsx`)

- **Desktop (≥768px):** unchanged. Sticky 232px sidebar, always visible.
- **Mobile (<768px):** the sidebar becomes a slide-in drawer:
  - Hidden by default, toggled by a hamburger icon button in a new slim mobile
    top bar (shows the wordmark + hamburger). The top bar only renders below
    `md`.
  - Drawer is `fixed` positioned, full height, slides in via `translate-x`
    transition, sits above a semi-transparent backdrop that closes it on tap.
  - Tapping any nav link closes the drawer (so the user lands on the page
    instead of staring at the open menu).
  - Body scroll is locked (e.g. `overflow: hidden` on `<body>` or a wrapper)
    while the drawer is open, so the page behind doesn't scroll.
- `<main>` padding: `40px 48px` on desktop → reduced (e.g. `16px`–`20px`) on
  mobile via Tailwind responsive padding classes, replacing the current fixed
  inline `padding: "40px 48px"`.

### 2. Content pages (Dashboard + the 5 CRUD pages)

- **Page header row** (title block + "Adicionar" button): `flex-row
  justify-between` on desktop → `flex-col` (stacked, button full-width) on
  mobile, so the button doesn't get squeezed onto the title's line.
- **Dashboard stat cards**: `grid-cols-3` → `grid-cols-1` under `md`.
- **List rows** (shared shape across Testimonials/Posts/Services/
  Properties/Partners: thumbnail + text block + action buttons in one flex
  row): switch to `flex-col` on mobile — thumbnail scales down or stays at
  top, text block below, and action buttons in their own row at the bottom
  (kept large enough to tap comfortably, min ~40px touch target).

### 3. Modals & forms

- Modal container: fixed `width: 420–520px` centered dialog on desktop →
  full-screen sheet on mobile (`inset: 0` or near-full width/height, no
  `maxHeight: 90vh` clipping since it now uses the full viewport height with
  internal scroll).
- Form field grids (e.g. Properties' `grid-cols-2` for Título/Tipo/Preço/Área):
  collapse to `grid-cols-1` on mobile so text inputs get full width instead of
  being squeezed to ~45% width.
- Services' icon picker grid (`repeat(6, 1fr)`): reduces to fewer columns
  (e.g. 4) on mobile.

### 4. Login page

Minor fix only: add `maxWidth: calc(100vw - 32px)` (matching the pattern
already used in Partners/Properties modals) to the login card so it doesn't
overflow on very narrow screens. No structural redesign needed here.

## Testing / verification

No automated UI test suite exists for the admin section. Verification is
manual: run `npm run dev`, use browser dev-tools device emulation at a common
phone width (~375–390px) to walk through:
login → dashboard → each of the 5 CRUD pages → open add/edit modal → confirm
no horizontal overflow and all controls are comfortably tappable. Also spot
check desktop widths afterward to confirm no regression to the existing
layout.
