# Backoffice Responsive Revamp Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the whole admin backoffice (`src/admin/*`) usable and visually correct on mobile phones (<768px), including full CRUD editing, without touching the public site.

**Architecture:** Tailwind utility classes (already configured via `@tailwindcss/vite`) drive every responsive *structural* change — widths, grids, flex-direction, padding, position. The existing `theme.tsx` JS color-token system (`T.bg`, `T.surface`, `T.accent`, etc.) is left untouched and continues to be consumed via inline `style={{ }}`. Wherever a Tailwind class takes over a structural property (`display`, `position`, `width`, `gridTemplateColumns`, `flexDirection`, `padding`, `alignItems`, `justifyContent`, `gap`, `borderRadius` when it needs to change per breakpoint), that same property **must be deleted from the inline `style` object** — inline styles always win over CSS classes, so leaving both in place silently defeats the new class.

**Tech Stack:** React 18 + TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), react-router-dom v7, lucide-react icons. No test framework is configured in this repo.

## Global Constraints

- Single breakpoint: Tailwind's `md:` (768px). Below it is "mobile" (stacked/drawer layout); `md:` and up is unchanged from today's desktop layout. Do not introduce `sm:` or `lg:` tiers.
- Tailwind v4 arbitrary-value syntax (e.g. `w-[520px]`, `grid-cols-[1fr_120px_100px_80px_80px]`) is available and already used elsewhere in the repo (`Properties.tsx` already has `className="grid grid-cols-2 gap-3"`).
- Do not modify `src/admin/theme.tsx` or any `T.xxx` token value — colors/gradients/shadows/dark-light toggle behavior must be pixel-for-pixel identical to today.
- Do not touch `src/App.tsx`, `src/Blog.tsx`, `src/BlogPost.tsx`, or anything outside `src/admin/` — the public site is out of scope.
- No automated test suite exists for this project. The verification gate for every task is: `npm run build` succeeds (this runs `tsc -b && vite build`, so it catches both TypeScript errors and invalid Tailwind/CSS build issues).
- Commit after every task with `git add` scoped to the exact files touched in that task (never `git add -A`).

---

### Task 1: Mobile drawer navigation shell (`Layout.tsx`)

**Files:**
- Modify: `src/admin/Layout.tsx`

**Interfaces:**
- Consumes: `useTheme()` from `./theme` (existing `AdminTheme` shape — unchanged), `Wordmark` from `../shared` (existing `{ scale?: number; textColor?: string }` props — unchanged).
- Produces: no new exports; `AdminLayout` default export keeps its existing signature (no props), still rendered by the same route as before.

- [ ] **Step 1: Add mobile drawer state, a mobile top bar, a backdrop, and convert the sidebar to a slide-in drawer below `md:`**

Replace the full contents of `src/admin/Layout.tsx` with:

```tsx
import { useEffect, useState } from "react";
import { Navigate, Outlet, NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, MessageSquare, FileText, Briefcase, Building, Handshake, LogOut, Sun, Moon, Globe, Menu, X } from "lucide-react";
import { auth, store, applyTheme } from "../data/store";
import { Wordmark } from "../shared";
import { useTheme } from "./theme";

export function AdminGuard() {
  return auth.check() ? <Outlet /> : <Navigate to="/admin/login" replace />;
}

const NAV = [
  { to: "/admin",              label: "Dashboard",   icon: LayoutDashboard, end: true },
  { to: "/admin/testimonials", label: "Testemunhos", icon: MessageSquare,   end: false },
  { to: "/admin/posts",        label: "Artigos",     icon: FileText,        end: false },
  { to: "/admin/services",     label: "Serviços",    icon: Briefcase,       end: false },
  { to: "/admin/properties",   label: "Imóveis",     icon: Building,        end: false },
  { to: "/admin/partners",     label: "Parceiros",   icon: Handshake,       end: false },
];

export default function AdminLayout() {
  const nav = useNavigate();
  const T = useTheme();
  const [siteTheme, setSiteThemeState] = useState<"dark" | "light">(store.getSiteTheme);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const toggleSiteTheme = () => {
    const next: "dark" | "light" = siteTheme === "dark" ? "light" : "dark";
    store.setSiteTheme(next);
    setSiteThemeState(next);
    applyTheme(next);
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: T.bg }}>
      {/* Mobile top bar */}
      <header
        className="fixed inset-x-0 top-0 z-50 flex h-14 items-center justify-between px-4 md:hidden"
        style={{ background: T.surface, borderBottom: `1px solid ${T.border}` }}
      >
        <Wordmark scale={0.7} textColor={T.text} />
        <button
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
          className="p-2"
          style={{ color: T.text, background: "none", border: 0, cursor: "pointer" }}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 md:hidden"
          style={{ background: "oklch(0.1 0.01 250 / 0.6)" }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-14 z-40 flex h-[calc(100vh-56px)] w-[232px] flex-shrink-0 flex-col transition-transform duration-300 ease-out md:sticky md:top-0 md:h-screen md:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
        style={{
          background: T.surface,
          borderRight: `1px solid ${T.border}`,
          boxShadow: T.mode === "light" ? "2px 0 8px oklch(0.4 0.01 250 / 0.06)" : "none",
        }}
      >
        <div style={{ padding: "28px 24px 20px", borderBottom: `1px solid ${T.border}` }}>
          <Wordmark scale={0.82} textColor={T.text} />
          <span style={{ display: "block", marginTop: 6, fontSize: 9, letterSpacing: "0.3em", textTransform: "uppercase", color: T.faint }}>
            Backoffice
          </span>
        </div>

        <nav style={{ flex: 1, padding: "16px 12px" }}>
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileOpen(false)}
              style={({ isActive }) => ({
                display: "flex", alignItems: "center", gap: 10,
                padding: "10px 14px", borderRadius: 10, marginBottom: 4,
                fontSize: 13, fontWeight: 500, textDecoration: "none",
                color: isActive ? T.accent : T.muted,
                background: isActive ? T.accentBg : "transparent",
                transition: "all 200ms",
              })}
            >
              <Icon size={15} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div style={{ padding: "12px", borderTop: `1px solid ${T.border}` }}>
          {/* Site theme toggle */}
          <div style={{ fontSize: 9, letterSpacing: "0.26em", textTransform: "uppercase", color: T.faint, padding: "4px 14px 2px", marginBottom: 2 }}>
            Site público
          </div>
          <button
            onClick={toggleSiteTheme}
            style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "9px 14px", borderRadius: 10, border: 0, background: "transparent", cursor: "pointer", fontSize: 13, fontWeight: 500, color: T.muted, fontFamily: "inherit", marginBottom: 8 }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = T.raised; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
          >
            {siteTheme === "dark"
              ? <><Globe size={13} style={{ color: T.accent }} /><Sun size={13} style={{ color: T.accent }} /> Activar modo claro</>
              : <><Globe size={13} style={{ color: T.accent }} /><Moon size={13} style={{ color: T.accent }} /> Activar modo escuro</>
            }
          </button>

          {/* Admin UI theme toggle */}
          <div style={{ fontSize: 9, letterSpacing: "0.26em", textTransform: "uppercase", color: T.faint, padding: "4px 14px 2px", marginBottom: 2 }}>
            Interface
          </div>
          <button
            onClick={T.toggle}
            style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "9px 14px", borderRadius: 10, border: 0, background: "transparent", cursor: "pointer", fontSize: 13, fontWeight: 500, color: T.muted, fontFamily: "inherit", marginBottom: 8 }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = T.raised; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
          >
            {T.mode === "dark"
              ? <><Sun size={15} style={{ color: T.accent }} /> Modo claro</>
              : <><Moon size={15} style={{ color: T.accent }} /> Modo escuro</>
            }
          </button>

          <button
            onClick={() => { auth.logout(); nav("/admin/login"); }}
            style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "9px 14px", borderRadius: 10, border: 0, background: "transparent", cursor: "pointer", fontSize: 13, fontWeight: 500, color: T.muted, fontFamily: "inherit" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = T.danger; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = T.muted; }}
          >
            <LogOut size={15} />
            Sair
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 px-4 pb-6 pt-[72px] md:px-12 md:pb-10 md:pt-10">
        <Outlet />
      </main>
    </div>
  );
}
```

- [ ] **Step 2: Verify it builds**

Run: `npm run build`
Expected: exits 0, no TypeScript errors, `dist/` is regenerated.

- [ ] **Step 3: Commit**

```bash
git add src/admin/Layout.tsx
git commit -m "Add mobile drawer navigation to admin layout"
```

---

### Task 2: Dashboard responsive stat grid (`Dashboard.tsx`)

**Files:**
- Modify: `src/admin/Dashboard.tsx:37`, `src/admin/Dashboard.tsx:77`

**Interfaces:**
- Consumes: `useTheme()` (unchanged), `store.getTestimonials()` / `store.getPosts()` (unchanged).
- Produces: nothing new.

- [ ] **Step 1: Make the 3-column stat grid single-column on mobile**

In `src/admin/Dashboard.tsx`, find:

```tsx
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 40 }}>
```

Replace with:

```tsx
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
```

(`gap-4` = 16px and `mb-10` = 40px match the removed inline values exactly, so desktop spacing is unchanged.)

- [ ] **Step 2: Let the quick-action pills wrap instead of overflowing on narrow screens**

Find:

```tsx
      <div style={{ marginTop: 24, display: "flex", gap: 12 }}>
```

Replace with:

```tsx
      <div style={{ marginTop: 24, display: "flex", gap: 12, flexWrap: "wrap" }}>
```

- [ ] **Step 3: Verify it builds**

Run: `npm run build`
Expected: exits 0, no errors.

- [ ] **Step 4: Commit**

```bash
git add src/admin/Dashboard.tsx
git commit -m "Make dashboard stat grid responsive"
```

---

### Task 3: Testimonials responsive header, list rows, and modal (`Testimonials.tsx`)

**Files:**
- Modify: `src/admin/Testimonials.tsx`

**Interfaces:**
- Consumes: `ImageInput` from `./ImageInput` (existing `{ label, value, onChange, aspectRatio? }` props — unchanged, used as-is).
- Produces: nothing new; `Testimonials` default export keeps its existing signature.

- [ ] **Step 1: Full-screen the modal on mobile**

Find (inside the `Modal` function):

```tsx
      <div style={{ width: 520, background: T.surface, borderRadius: 18, border: `1px solid ${T.border}`, padding: "32px 32px 28px", boxShadow: T.mode === "light" ? "0 16px 48px oklch(0.4 0.01 250 / 0.15)" : "none" }}>
```

Replace with:

```tsx
      <div
        className="w-full md:w-[520px] min-h-full md:min-h-0 md:max-h-[90vh] overflow-y-auto rounded-none md:rounded-[18px]"
        style={{ background: T.surface, border: `1px solid ${T.border}`, padding: "32px 32px 28px", boxShadow: T.mode === "light" ? "0 16px 48px oklch(0.4 0.01 250 / 0.15)" : "none" }}
      >
```

And find the overlay div right above it:

```tsx
    <div
      style={{ position: "fixed", inset: 0, background: "oklch(0.1 0.01 250 / 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
```

Replace with:

```tsx
    <div
      className="p-0 md:p-4"
      style={{ position: "fixed", inset: 0, background: "oklch(0.1 0.01 250 / 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
```

- [ ] **Step 2: Stack the page header (title + "Adicionar" button) on mobile**

Find:

```tsx
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32 }}>
        <div>
          <h1 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 36, color: T.text, marginBottom: 4, letterSpacing: "-0.02em" }}>Testemunhos</h1>
          <p style={{ color: T.faint, fontSize: 13 }}>{items.length} testemunho{items.length !== 1 ? "s" : ""}</p>
        </div>
        <button onClick={() => setModal({ mode: "add" })}
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", borderRadius: 999, border: 0, cursor: "pointer", fontFamily: "inherit", background: `linear-gradient(135deg, ${T.accentDeep}, ${T.accent})`, color: "white", fontSize: 13, fontWeight: 600 }}>
          <Plus size={14} /> Adicionar
        </button>
      </div>
```

Replace with:

```tsx
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-3 md:gap-0 mb-8">
        <div>
          <h1 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 36, color: T.text, marginBottom: 4, letterSpacing: "-0.02em" }}>Testemunhos</h1>
          <p style={{ color: T.faint, fontSize: 13 }}>{items.length} testemunho{items.length !== 1 ? "s" : ""}</p>
        </div>
        <button onClick={() => setModal({ mode: "add" })}
          className="w-full md:w-auto justify-center"
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", borderRadius: 999, border: 0, cursor: "pointer", fontFamily: "inherit", background: `linear-gradient(135deg, ${T.accentDeep}, ${T.accent})`, color: "white", fontSize: 13, fontWeight: 600 }}>
          <Plus size={14} /> Adicionar
        </button>
      </div>
```

- [ ] **Step 3: Stack each list row on mobile**

Find:

```tsx
          <div key={t.id} style={{ display: "flex", alignItems: "flex-start", gap: 16, padding: "20px 24px", background: T.surface, borderRadius: 14, border: `1px solid ${T.border}`, boxShadow: T.shadow }}>
```

Replace with:

```tsx
          <div key={t.id} className="flex flex-col md:flex-row items-start gap-4 md:gap-4" style={{ padding: "20px 24px", background: T.surface, borderRadius: 14, border: `1px solid ${T.border}`, boxShadow: T.shadow }}>
```

Find the name/role row so it wraps instead of overflowing:

```tsx
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
```

Replace with:

```tsx
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
```

Find the action-buttons container:

```tsx
            <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
```

Replace with:

```tsx
            <div className="w-full md:w-auto justify-end" style={{ display: "flex", gap: 6, flexShrink: 0 }}>
```

- [ ] **Step 4: Verify it builds**

Run: `npm run build`
Expected: exits 0, no errors.

- [ ] **Step 5: Commit**

```bash
git add src/admin/Testimonials.tsx
git commit -m "Make testimonials page responsive"
```

---

### Task 4: Partners responsive header, list rows, and modal (`Partners.tsx`)

**Files:**
- Modify: `src/admin/Partners.tsx`

**Interfaces:**
- Consumes: `ImageInput` (unchanged).
- Produces: nothing new.

- [ ] **Step 1: Full-screen the modal on mobile**

Find:

```tsx
    <div
      style={{ position: "fixed", inset: 0, background: "oklch(0.1 0.01 250 / 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{ width: 480, maxWidth: "calc(100vw - 32px)", maxHeight: "90vh", overflowY: "auto", background: T.surface, borderRadius: 18, border: `1px solid ${T.border}`, padding: "32px 32px 28px", boxShadow: T.mode === "light" ? "0 16px 48px oklch(0.4 0.01 250 / 0.15)" : "none" }}>
```

Replace with:

```tsx
    <div
      className="p-0 md:p-4"
      style={{ position: "fixed", inset: 0, background: "oklch(0.1 0.01 250 / 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full md:w-[480px] min-h-full md:min-h-0 md:max-h-[90vh] overflow-y-auto rounded-none md:rounded-[18px]"
        style={{ background: T.surface, border: `1px solid ${T.border}`, padding: "32px 32px 28px", boxShadow: T.mode === "light" ? "0 16px 48px oklch(0.4 0.01 250 / 0.15)" : "none" }}
      >
```

- [ ] **Step 2: Stack the page header on mobile**

Find:

```tsx
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32 }}>
        <div>
          <h1 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 36, color: T.text, marginBottom: 4, letterSpacing: "-0.02em" }}>Parceiros</h1>
          <p style={{ color: T.faint, fontSize: 13 }}>{items.length} parceiro{items.length !== 1 ? "s" : ""}</p>
        </div>
        <button onClick={() => setModal({ mode: "add" })}
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", borderRadius: 999, border: 0, cursor: "pointer", fontFamily: "inherit", background: `linear-gradient(135deg, ${T.accentDeep}, ${T.accent})`, color: "white", fontSize: 13, fontWeight: 600 }}>
          <Plus size={14} /> Adicionar
        </button>
      </div>
```

Replace with:

```tsx
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-3 md:gap-0 mb-8">
        <div>
          <h1 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 36, color: T.text, marginBottom: 4, letterSpacing: "-0.02em" }}>Parceiros</h1>
          <p style={{ color: T.faint, fontSize: 13 }}>{items.length} parceiro{items.length !== 1 ? "s" : ""}</p>
        </div>
        <button onClick={() => setModal({ mode: "add" })}
          className="w-full md:w-auto justify-center"
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", borderRadius: 999, border: 0, cursor: "pointer", fontFamily: "inherit", background: `linear-gradient(135deg, ${T.accentDeep}, ${T.accent})`, color: "white", fontSize: 13, fontWeight: 600 }}>
          <Plus size={14} /> Adicionar
        </button>
      </div>
```

- [ ] **Step 3: Stack each list row on mobile**

Find:

```tsx
          <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 24px", background: T.surface, borderRadius: 14, border: `1px solid ${T.border}`, boxShadow: T.shadow }}>
```

Replace with:

```tsx
          <div key={p.id} className="flex flex-col md:flex-row items-start md:items-center gap-4" style={{ padding: "16px 24px", background: T.surface, borderRadius: 14, border: `1px solid ${T.border}`, boxShadow: T.shadow }}>
```

Find the action-buttons container:

```tsx
            <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
```

Replace with:

```tsx
            <div className="w-full md:w-auto justify-end" style={{ display: "flex", gap: 6, flexShrink: 0 }}>
```

- [ ] **Step 4: Verify it builds**

Run: `npm run build`
Expected: exits 0, no errors.

- [ ] **Step 5: Commit**

```bash
git add src/admin/Partners.tsx
git commit -m "Make partners page responsive"
```

---

### Task 5: Services responsive header, list rows, modal, and icon picker (`Services.tsx`)

**Files:**
- Modify: `src/admin/Services.tsx`

**Interfaces:**
- Consumes: nothing external beyond existing imports.
- Produces: nothing new.

- [ ] **Step 1: Make the icon-picker grid narrower on mobile**

Find:

```tsx
            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6, overflowY: "auto", flex: 1 }}>
```

Replace with:

```tsx
            <div className="grid grid-cols-4 md:grid-cols-6 gap-1.5 overflow-y-auto flex-1">
```

- [ ] **Step 2: Full-screen the modal on mobile**

Find:

```tsx
    <div
      style={{ position: "fixed", inset: 0, background: "oklch(0.1 0.01 250 / 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{ width: 520, maxWidth: "calc(100vw - 32px)", maxHeight: "90vh", overflowY: "auto", background: T.surface, borderRadius: 18, border: `1px solid ${T.border}`, padding: "32px 32px 28px", boxShadow: T.mode === "light" ? "0 16px 48px oklch(0.4 0.01 250 / 0.15)" : "none" }}>
```

Replace with:

```tsx
    <div
      className="p-0 md:p-4"
      style={{ position: "fixed", inset: 0, background: "oklch(0.1 0.01 250 / 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full md:w-[520px] min-h-full md:min-h-0 md:max-h-[90vh] overflow-y-auto rounded-none md:rounded-[18px]"
        style={{ background: T.surface, border: `1px solid ${T.border}`, padding: "32px 32px 28px", boxShadow: T.mode === "light" ? "0 16px 48px oklch(0.4 0.01 250 / 0.15)" : "none" }}
      >
```

- [ ] **Step 3: Stack the page header on mobile**

Find:

```tsx
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32 }}>
        <div>
          <h1 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 36, color: T.text, marginBottom: 4, letterSpacing: "-0.02em" }}>Serviços</h1>
          <p style={{ color: T.faint, fontSize: 13 }}>{items.length} serviço{items.length !== 1 ? "s" : ""}</p>
        </div>
        <button onClick={() => setModal({ mode: "add" })}
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", borderRadius: 999, border: 0, cursor: "pointer", fontFamily: "inherit", background: `linear-gradient(135deg, ${T.accentDeep}, ${T.accent})`, color: "white", fontSize: 13, fontWeight: 600 }}>
          <Plus size={14} /> Adicionar
        </button>
      </div>
```

Replace with:

```tsx
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-3 md:gap-0 mb-8">
        <div>
          <h1 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 36, color: T.text, marginBottom: 4, letterSpacing: "-0.02em" }}>Serviços</h1>
          <p style={{ color: T.faint, fontSize: 13 }}>{items.length} serviço{items.length !== 1 ? "s" : ""}</p>
        </div>
        <button onClick={() => setModal({ mode: "add" })}
          className="w-full md:w-auto justify-center"
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", borderRadius: 999, border: 0, cursor: "pointer", fontFamily: "inherit", background: `linear-gradient(135deg, ${T.accentDeep}, ${T.accent})`, color: "white", fontSize: 13, fontWeight: 600 }}>
          <Plus size={14} /> Adicionar
        </button>
      </div>
```

- [ ] **Step 4: Stack each list row on mobile**

Find:

```tsx
          <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 16, padding: "20px 24px", background: T.surface, borderRadius: 14, border: `1px solid ${T.border}`, boxShadow: T.shadow }}>
```

Replace with:

```tsx
          <div key={s.id} className="flex flex-col md:flex-row items-start md:items-center gap-4" style={{ padding: "20px 24px", background: T.surface, borderRadius: 14, border: `1px solid ${T.border}`, boxShadow: T.shadow }}>
```

Find the title/tag row so it wraps:

```tsx
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
```

Replace with:

```tsx
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
```

Find the action-buttons container:

```tsx
            <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
```

Replace with:

```tsx
            <div className="w-full md:w-auto justify-end" style={{ display: "flex", gap: 6, flexShrink: 0 }}>
```

- [ ] **Step 5: Verify it builds**

Run: `npm run build`
Expected: exits 0, no errors.

- [ ] **Step 6: Commit**

```bash
git add src/admin/Services.tsx
git commit -m "Make services page responsive"
```

---

### Task 6: Properties responsive header, list rows, modal, and form grid (`Properties.tsx`)

**Files:**
- Modify: `src/admin/Properties.tsx`

**Interfaces:**
- Consumes: `ImageInput` (unchanged).
- Produces: nothing new.

- [ ] **Step 1: Full-screen the modal on mobile**

Find:

```tsx
    <div
      style={{ position: "fixed", inset: 0, background: "oklch(0.1 0.01 250 / 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{ width: 520, maxWidth: "calc(100vw - 32px)", maxHeight: "90vh", overflowY: "auto", background: T.surface, borderRadius: 18, border: `1px solid ${T.border}`, padding: "32px 32px 28px", boxShadow: T.mode === "light" ? "0 16px 48px oklch(0.4 0.01 250 / 0.15)" : "none" }}>
```

Replace with:

```tsx
    <div
      className="p-0 md:p-4"
      style={{ position: "fixed", inset: 0, background: "oklch(0.1 0.01 250 / 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full md:w-[520px] min-h-full md:min-h-0 md:max-h-[90vh] overflow-y-auto rounded-none md:rounded-[18px]"
        style={{ background: T.surface, border: `1px solid ${T.border}`, padding: "32px 32px 28px", boxShadow: T.mode === "light" ? "0 16px 48px oklch(0.4 0.01 250 / 0.15)" : "none" }}
      >
```

- [ ] **Step 2: Collapse the paired-field form grid to one column on mobile**

Find:

```tsx
          <div className="grid grid-cols-2 gap-3">
```

Replace with:

```tsx
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
```

- [ ] **Step 3: Stack the page header on mobile**

Find:

```tsx
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32 }}>
        <div>
          <h1 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 36, color: T.text, marginBottom: 4, letterSpacing: "-0.02em" }}>Imóveis</h1>
          <p style={{ color: T.faint, fontSize: 13 }}>{items.length} imóve{items.length !== 1 ? "is" : "l"}</p>
        </div>
        <button onClick={() => setModal({ mode: "add" })}
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", borderRadius: 999, border: 0, cursor: "pointer", fontFamily: "inherit", background: `linear-gradient(135deg, ${T.accentDeep}, ${T.accent})`, color: "white", fontSize: 13, fontWeight: 600 }}>
          <Plus size={14} /> Adicionar
        </button>
      </div>
```

Replace with:

```tsx
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-3 md:gap-0 mb-8">
        <div>
          <h1 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 36, color: T.text, marginBottom: 4, letterSpacing: "-0.02em" }}>Imóveis</h1>
          <p style={{ color: T.faint, fontSize: 13 }}>{items.length} imóve{items.length !== 1 ? "is" : "l"}</p>
        </div>
        <button onClick={() => setModal({ mode: "add" })}
          className="w-full md:w-auto justify-center"
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", borderRadius: 999, border: 0, cursor: "pointer", fontFamily: "inherit", background: `linear-gradient(135deg, ${T.accentDeep}, ${T.accent})`, color: "white", fontSize: 13, fontWeight: 600 }}>
          <Plus size={14} /> Adicionar
        </button>
      </div>
```

- [ ] **Step 4: Stack each list row on mobile**

Find:

```tsx
          <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 24px", background: T.surface, borderRadius: 14, border: `1px solid ${T.border}`, boxShadow: T.shadow }}>
```

Replace with:

```tsx
          <div key={p.id} className="flex flex-col md:flex-row items-start md:items-center gap-4" style={{ padding: "16px 24px", background: T.surface, borderRadius: 14, border: `1px solid ${T.border}`, boxShadow: T.shadow }}>
```

Find the title/type row so it wraps:

```tsx
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                <span style={{ fontSize: 14, fontWeight: 500, color: T.text }}>{p.title}</span>
                <span style={{ fontSize: 11, color: T.faint, letterSpacing: "0.06em" }}>{p.type} · {p.area}</span>
              </div>
```

Replace with:

```tsx
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
                <span style={{ fontSize: 14, fontWeight: 500, color: T.text }}>{p.title}</span>
                <span style={{ fontSize: 11, color: T.faint, letterSpacing: "0.06em" }}>{p.type} · {p.area}</span>
              </div>
```

Find the action-buttons container:

```tsx
            <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
```

Replace with:

```tsx
            <div className="w-full md:w-auto justify-end" style={{ display: "flex", gap: 6, flexShrink: 0 }}>
```

- [ ] **Step 5: Verify it builds**

Run: `npm run build`
Expected: exits 0, no errors.

- [ ] **Step 6: Commit**

```bash
git add src/admin/Properties.tsx
git commit -m "Make properties page responsive"
```

---

### Task 7: Posts responsive header, table-to-card list, category modal, and post modal (`Posts.tsx`)

**Files:**
- Modify: `src/admin/Posts.tsx`

**Interfaces:**
- Consumes: `ImageInput` (unchanged).
- Produces: nothing new.

- [ ] **Step 1: Full-screen the category modal on mobile**

Find:

```tsx
    <div style={{ position: "fixed", inset: 0, background: "oklch(0.1 0.01 250 / 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ width: 420, background: T.surface, borderRadius: 18, border: `1px solid ${T.border}`, padding: "32px 32px 28px", boxShadow: T.mode === "light" ? "0 16px 48px oklch(0.4 0.01 250 / 0.15)" : "none" }}>
```

Replace with:

```tsx
    <div className="p-0 md:p-4" style={{ position: "fixed", inset: 0, background: "oklch(0.1 0.01 250 / 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        className="w-full md:w-[420px] min-h-full md:min-h-0 md:max-h-[90vh] overflow-y-auto rounded-none md:rounded-[18px]"
        style={{ background: T.surface, border: `1px solid ${T.border}`, padding: "32px 32px 28px", boxShadow: T.mode === "light" ? "0 16px 48px oklch(0.4 0.01 250 / 0.15)" : "none" }}
      >
```

- [ ] **Step 2: Full-screen the post modal on mobile**

Find:

```tsx
    <div style={{ position: "fixed", inset: 0, background: "oklch(0.1 0.01 250 / 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)", overflowY: "auto", padding: "40px 0" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ width: 560, background: T.surface, borderRadius: 18, border: `1px solid ${T.border}`, padding: "32px 32px 28px", boxShadow: T.mode === "light" ? "0 16px 48px oklch(0.4 0.01 250 / 0.15)" : "none" }}>
```

Replace with:

```tsx
    <div className="py-0 md:py-10" style={{ position: "fixed", inset: 0, background: "oklch(0.1 0.01 250 / 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)", overflowY: "auto" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        className="w-full md:w-[560px] min-h-full md:min-h-0 rounded-none md:rounded-[18px]"
        style={{ background: T.surface, border: `1px solid ${T.border}`, padding: "32px 32px 28px", boxShadow: T.mode === "light" ? "0 16px 48px oklch(0.4 0.01 250 / 0.15)" : "none" }}
      >
```

- [ ] **Step 3: Collapse the date/read-time form grid to one column on mobile**

Find:

```tsx
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
```

Replace with:

```tsx
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
```

- [ ] **Step 4: Stack the page header and button group on mobile**

Find:

```tsx
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 28 }}>
        <div>
          <h1 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 36, color: T.text, marginBottom: 4, letterSpacing: "-0.02em" }}>Artigos</h1>
          <p style={{ color: T.faint, fontSize: 13 }}>{items.length} artigo{items.length !== 1 ? "s" : ""}</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={() => setShowCats(true)} style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 16px", borderRadius: 999, border: `1px solid ${T.border}`, cursor: "pointer", background: "transparent", color: T.muted, fontSize: 13, fontFamily: "inherit" }}>
            <Tag size={13} /> Categorias
          </button>
          <button onClick={() => setModal({ mode: "add" })} style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", borderRadius: 999, border: 0, cursor: "pointer", fontFamily: "inherit", background: `linear-gradient(135deg, ${T.accentDeep}, ${T.accent})`, color: "white", fontSize: 13, fontWeight: 600 }}>
            <Plus size={14} /> Novo artigo
          </button>
        </div>
      </div>
```

Replace with:

```tsx
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-3 md:gap-0 mb-7">
        <div>
          <h1 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 36, color: T.text, marginBottom: 4, letterSpacing: "-0.02em" }}>Artigos</h1>
          <p style={{ color: T.faint, fontSize: 13 }}>{items.length} artigo{items.length !== 1 ? "s" : ""}</p>
        </div>
        <div className="flex gap-2.5 w-full md:w-auto">
          <button onClick={() => setShowCats(true)} className="flex-1 md:flex-none justify-center" style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 16px", borderRadius: 999, border: `1px solid ${T.border}`, cursor: "pointer", background: "transparent", color: T.muted, fontSize: 13, fontFamily: "inherit" }}>
            <Tag size={13} /> Categorias
          </button>
          <button onClick={() => setModal({ mode: "add" })} className="flex-1 md:flex-none justify-center" style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", borderRadius: 999, border: 0, cursor: "pointer", fontFamily: "inherit", background: `linear-gradient(135deg, ${T.accentDeep}, ${T.accent})`, color: "white", fontSize: 13, fontWeight: 600 }}>
            <Plus size={14} /> Novo artigo
          </button>
        </div>
      </div>
```

- [ ] **Step 5: Turn the table into stacked cards on mobile**

The table header row and each data row use the same 5-column grid (`1fr 120px 100px 80px 80px`: Título, Categoria, Data, Destaque, Ações). Switching to a single column on mobile makes each of the 5 cells stack into its own full-width line automatically — no markup reordering needed, since each column is already an independent element in DOM order.

Find:

```tsx
        <div style={{ display: "grid", gridTemplateColumns: "1fr 120px 100px 80px 80px", padding: "10px 20px", borderBottom: `1px solid ${T.border}`, fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: T.faint, fontWeight: 500 }}>
```

Replace with:

```tsx
        <div className="hidden md:grid md:grid-cols-[1fr_120px_100px_80px_80px]" style={{ padding: "10px 20px", borderBottom: `1px solid ${T.border}`, fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: T.faint, fontWeight: 500 }}>
```

Find:

```tsx
          <div key={p.id} style={{ display: "grid", gridTemplateColumns: "1fr 120px 100px 80px 80px", padding: "14px 20px", alignItems: "center", borderBottom: i < visible.length - 1 ? `1px solid ${T.border}` : undefined }}>
```

Replace with:

```tsx
          <div key={p.id} className="grid grid-cols-1 gap-2 items-start md:grid-cols-[1fr_120px_100px_80px_80px] md:gap-0 md:items-center" style={{ padding: "14px 20px", borderBottom: i < visible.length - 1 ? `1px solid ${T.border}` : undefined }}>
```

- [ ] **Step 6: Verify it builds**

Run: `npm run build`
Expected: exits 0, no errors.

- [ ] **Step 7: Commit**

```bash
git add src/admin/Posts.tsx
git commit -m "Make posts page responsive"
```

---

### Task 8: Login card overflow fix (`Login.tsx`)

**Files:**
- Modify: `src/admin/Login.tsx:23-29`

**Interfaces:**
- Consumes: `auth` from `../data/store`, `Wordmark` from `../shared` (unchanged).
- Produces: nothing new.

- [ ] **Step 1: Clamp the login card's max width so it never overflows a narrow viewport**

Find:

```tsx
      <div
        style={{
          width: 380, padding: "40px 36px", borderRadius: 20,
          background: T.surface, border: `1px solid ${T.border}`,
          boxShadow: T.mode === "light" ? "0 8px 40px oklch(0.4 0.01 250 / 0.12)" : "0 24px 64px oklch(0.1 0.01 250 / 0.5)",
        }}
      >
```

Replace with:

```tsx
      <div
        style={{
          width: 380, maxWidth: "calc(100vw - 32px)", padding: "40px 36px", borderRadius: 20,
          background: T.surface, border: `1px solid ${T.border}`,
          boxShadow: T.mode === "light" ? "0 8px 40px oklch(0.4 0.01 250 / 0.12)" : "0 24px 64px oklch(0.1 0.01 250 / 0.5)",
        }}
      >
```

- [ ] **Step 2: Verify it builds**

Run: `npm run build`
Expected: exits 0, no errors.

- [ ] **Step 3: Commit**

```bash
git add src/admin/Login.tsx
git commit -m "Fix login card overflow on narrow screens"
```

---

### Task 9: Manual cross-page verification

**Files:** none (verification only).

**Interfaces:** none.

- [ ] **Step 1: Start the dev server**

Run: `npm run dev`
Expected: Vite prints a local URL (e.g. `http://localhost:5173`).

- [ ] **Step 2: Walk through every admin page at a phone width (375px)**

Open the dev server URL in a browser, switch dev tools to device emulation at 375×667 (iPhone SE) or similar, and check each of the following, confirming no horizontal scrollbar appears and every button/input is comfortably tappable:

1. `/admin/login` — card fits with margin on both sides, form is usable.
2. `/admin` (Dashboard) — hamburger opens/closes the drawer, tapping a nav link closes it and navigates, stat cards stack in one column.
3. `/admin/testimonials` — list rows stack (avatar, text, then buttons), "Adicionar" opens a full-screen modal, form is usable, close button works.
4. `/admin/posts` — table becomes stacked cards (no header row shown), filter chips wrap, "Categorias" and "Novo artigo" buttons sit side by side and fit, post modal is full-screen and the date/read-time fields stack to one column, category modal is full-screen.
5. `/admin/services` — list rows stack, icon picker shows 4 columns instead of 6, modal is full-screen.
6. `/admin/properties` — list rows stack, form's 2-column fields (Título/Tipo/Preço/Área) collapse to one column, modal is full-screen.
7. `/admin/partners` — list rows stack, modal is full-screen.

- [ ] **Step 3: Confirm no desktop regression**

Resize the emulated viewport back to ≥1024px wide (or open in a normal desktop browser window) and re-check each of the 7 pages above — confirm the sidebar is back to being permanently visible (no hamburger, no drawer), grids/rows are back to their original multi-column/single-row layout, and modals are back to their original fixed-width centered dialogs.

- [ ] **Step 4: Stop the dev server**

Stop the process started in Step 1 (e.g. Ctrl+C).
