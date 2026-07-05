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
