"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { APPS } from "../lib/catalog";
import { useAuth, logout, hasFullAccessDomain } from "../lib/auth";
import { ThemeToggle } from "./ThemeToggle";
import { SearchModal } from "./SearchModal";
import { MeetRoomProvider } from "./MeetRoomProvider";
import { FloatingRoomPlayer } from "./FloatingRoomPlayer";
import { FreeSessionLimit } from "./FreeSessionLimit";
import { LoginGate } from "./LoginGate";

type SidebarItem = { label: string; href: string; icon?: string; image?: string };

const NAV: SidebarItem[] = [
  { label: "Início", href: "/", image: "/icons/uw-inicio.svg" },
  { label: "Aplicativos", href: "/apps", image: "/icons/uw-app.svg" },
  { label: "Planos", href: "/planos", image: "/icons/uw-planos.svg" },
  ...APPS.map((app) => ({ label: app.fullName, href: app.route, image: app.icon })),
];

function Icon({ name, className = "w-5 h-5" }: { name: string; className?: string }) {
  const common = { className, fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (name) {
    case "home": return <svg {...common} viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>;
    case "grid": return <svg {...common} viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>;
    case "plan": return <svg {...common} viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/></svg>;
    case "mail": return <svg {...common} viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>;
    case "calendar": return <svg {...common} viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>;
    case "chat": return <svg {...common} viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;
    case "meet": return <svg {...common} viewBox="0 0 24 24"><rect x="2" y="7" width="14" height="10" rx="2"/><path d="m16 10 6-3v10l-6-3z"/></svg>;
    case "drive": return <img src="/icons/uw-drive.png" alt="" className={className + " object-contain rounded-md"} />;
    case "s3": return <svg {...common} viewBox="0 0 24 24"><path d="M4 7h16v10H4z"/><ellipse cx="12" cy="7" rx="8" ry="3"/><path d="M4 12c0 1.7 3.6 3 8 3"/></svg>;
    case "docs": return <svg {...common} viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/></svg>;
    case "tasks": return <svg {...common} viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><path d="m4 6 1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></svg>;
    case "ai": return <svg {...common} viewBox="0 0 24 24"><path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z"/><path d="M19 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z"/></svg>;
    case "admin": return <svg {...common} viewBox="0 0 24 24"><path d="M12 3 4 6v5c0 5.25 3.4 8.1 8 10 4.6-1.9 8-4.75 8-10V6l-8-3z"/><path d="m9 12 2 2 4-5"/></svg>;
    case "search": return <svg {...common} viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>;
    case "bell": return <svg {...common} viewBox="0 0 24 24"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>;
    case "menu": return <svg {...common} viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>;
    case "settings": return <svg {...common} viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1l2.1-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1l-.3-2.6h-4l-.3 2.6c-.6.2-1.2.6-1.7 1l-2.4-1-2 3.4L5.1 11a7 7 0 0 0 0 2l-2.1 1.6 2 3.4 2.4-1c.5.4 1.1.8 1.7 1l.3 2.6h4l.3-2.6c.6-.2 1.2-.6 1.7-1l2.4 1 2-3.4L18.9 13c.1-.3.1-.7.1-1z"/></svg>;
    default: return <svg {...common} viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/></svg>;
  }
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { user, loading, refresh } = useAuth();
  const [profile, setProfile] = useState<{ email?: string; displayName?: string; avatarURL?: string; avatarColor?: string; statusMessage?: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const loadProfile = () => fetch("/api/profile", { credentials: "same-origin" }).then((response) => response.ok ? response.json() : null).then((data) => { if (active && data) setProfile(data); }).catch(() => undefined);
    const onUpdated = (event: Event) => setProfile((event as CustomEvent).detail);
    void loadProfile();
    window.addEventListener("uw-profile-updated", onUpdated);
    return () => { active = false; window.removeEventListener("uw-profile-updated", onUpdated); };
  }, [user]);
  // App correspondente à rota atual (catálogo). Base para os gates de acesso.
  const currentApp = APPS.find((a) => pathname === a.route || pathname.startsWith(a.route + "/"));
  // Trava de acesso: TODO app exige conta criada + login. Os ícones seguem
  // visíveis (catálogo e menu), mas o app só abre para quem está logado.
  const needLogin = !!currentApp && !loading && !user;
  // Todos os apps são gratuitos. Contas @redeunifique.com.br não têm limite de
  // uso; as demais têm limite de 10 minutos por sessão (FreeSessionLimit).
  const isRedeunifique = hasFullAccessDomain(user?.email);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <MeetRoomProvider isFree={!isRedeunifique}>
    <div className="min-h-screen flex flex-col bg-[var(--uw-bg)] text-[var(--uw-text)]">
      <header className="sticky top-0 z-30 h-16 bg-[var(--uw-header)] text-white px-4 lg:px-6 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <button className="lg:hidden p-2 rounded-xl hover:bg-white/10 transition" onClick={() => setMobileOpen((v) => !v)} aria-label="Menu">
            <Icon name="menu" />
          </button>
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/icons/unifique-workspace.svg" alt="Unifique Workspace" className="w-9 h-9 rounded-xl ring-1 ring-white/20 shadow-sm shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="font-semibold text-[15px] tracking-tight">Unifique Workspace</span>
            </div>
          </Link>
          <div className="h-6 w-px bg-white/15 hidden md:block mx-1" />
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 text-xs font-medium">
            <span className="w-2 h-2 rounded-full bg-[var(--uw-cyan)]"></span>
            <span>Unifique</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button onClick={() => setSearchOpen(true)} className="hidden lg:flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs text-white/90 transition">
            <Icon name="search" className="w-4 h-4" />
            <span>Buscar no Workspace</span>
            <kbd className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-white/10 border border-white/10">Ctrl K</kbd>
          </button>
          <ThemeToggle />

          {/* Notificações: painel próprio, não leva ao Console */}
          <div className="relative hidden sm:block">
            <button
              onClick={() => { setNotifOpen((v) => !v); setUserMenuOpen(false); }}
              className="p-2 rounded-xl hover:bg-white/10 transition text-white/90"
              aria-label="Notificações"
            >
              <Icon name="bell" className="w-5 h-5" />
            </button>
            {notifOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                <div className="absolute right-0 mt-2 w-64 z-50 rounded-2xl bg-[var(--uw-surface)] border border-[var(--uw-border)] shadow-xl p-4 text-[var(--uw-text)]">
                  <p className="text-xs font-semibold mb-1">Notificações</p>
                  <p className="text-[11px] text-[var(--uw-muted)]">Nenhuma notificação nova.</p>
                </div>
              </>
            )}
          </div>

          {/* Área do usuário: Entrar/Criar conta (deslogado) ou menu da conta (logado) */}
          {loading ? (
            <div className="w-9 h-9 rounded-full bg-white/10 animate-pulse" />
          ) : user ? (
            <div className="relative">
              {(() => {
                const activeProfile = profile?.email === user.email ? profile : null;
                const visibleName = activeProfile?.displayName || user.name || user.email;
                const avatar = activeProfile?.avatarURL;
                const initials = visibleName.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
                return <button
                  onClick={() => { setUserMenuOpen((v) => !v); setNotifOpen(false); }}
                  className="flex items-center gap-2 rounded-xl py-1 pl-1 pr-2 transition hover:bg-white/10"
                  aria-label="Conta"
                >
                  <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full text-xs font-bold text-[var(--uw-indigo)]" style={{ backgroundColor: activeProfile?.avatarColor || "var(--uw-yellow)" }}>
                    {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : initials}
                  </span>
                  <span className="hidden max-w-[10rem] truncate text-xs text-white/90 md:block">{visibleName}</span>
                </button>;
              })()}
              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 z-50 rounded-2xl bg-[var(--uw-surface)] border border-[var(--uw-border)] shadow-xl py-2 text-[var(--uw-text)]">
                    <div className="px-4 py-2 border-b border-[var(--uw-border)]">
                      <p className="text-xs font-semibold truncate">{(profile?.email === user.email && profile.displayName) || user.name}</p>
                      <p className="text-[11px] text-[var(--uw-muted)] truncate">{user.email}</p>
                      {profile?.email === user.email && profile.statusMessage && <p className="mt-1 truncate text-[10px] text-[var(--uw-muted)]">{profile.statusMessage}</p>}
                    </div>
                    <Link href="/settings" className="block px-4 py-2 text-xs hover:bg-[var(--uw-surface-3)]" onClick={() => setUserMenuOpen(false)}>Configurações</Link>
                    <Link href="/admin" className="block px-4 py-2 text-xs hover:bg-[var(--uw-surface-3)]" onClick={() => setUserMenuOpen(false)}>Console</Link>
                    <button
                      onClick={async () => { setUserMenuOpen(false); await logout(); refresh(); }}
                      className="w-full text-left px-4 py-2 text-xs text-rose-500 hover:bg-[var(--uw-surface-3)]"
                    >
                      Sair
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className="px-3 py-2 rounded-xl text-xs font-semibold text-white/90 hover:bg-white/10 border border-white/15 transition">
                Entrar
              </Link>
              <Link href="/signup" className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--uw-cyan)] text-[var(--uw-indigo)] hover:opacity-90 transition">
                Criar conta
              </Link>
            </div>
          )}
        </div>
      </header>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      <div className="flex flex-1 relative">
        {mobileOpen && <div className="fixed inset-0 bg-slate-950/40 z-20 lg:hidden" onClick={() => setMobileOpen(false)} />}
        <aside className={`fixed lg:sticky top-16 left-0 z-20 h-[calc(100vh-4rem)] w-64 lg:w-[72px] hover:lg:w-60 group bg-[var(--uw-surface)] border-r border-[var(--uw-border)] flex flex-col justify-between py-3 px-2.5 transition-all duration-200 overflow-hidden shadow-lg lg:shadow-none ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
          <nav className="space-y-1 overflow-y-auto pr-0.5">
            {NAV.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  title={item.label}
                  aria-current={active ? "page" : undefined}
                  className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    active
                      ? "bg-[var(--uw-brand-soft)] text-[var(--uw-brand-text)] font-semibold"
                      : "text-[var(--uw-text-2)] hover:bg-[var(--uw-surface-3)] hover:text-[var(--uw-text)]"
                  }`}
                >
                  <span className={`shrink-0 flex h-6 w-6 items-center justify-center ${item.image ? "" : active ? "text-[var(--uw-brand-text)]" : "text-[var(--uw-muted)]"}`}>
                    {item.image ? <img src={item.image} alt="" width={24} height={24} loading="lazy" className="h-6 w-6 rounded-md object-contain" /> : <Icon name={item.icon ?? "grid"} />}
                  </span>
                  <span className="whitespace-nowrap lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-150">{item.label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="pt-2 border-t border-[var(--uw-border)] space-y-1">
            <Link href="/apps" className="w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-[var(--uw-text-2)] hover:bg-[var(--uw-surface-3)] transition text-sm font-medium">
              <span className="shrink-0 text-[var(--uw-accent)]"><Icon name="grid" /></span>
              <span className="whitespace-nowrap lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-150">Todos os Apps ({APPS.length})</span>
            </Link>
            <Link href="/settings" className="w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-[var(--uw-text-2)] hover:bg-[var(--uw-surface-3)] transition text-sm font-medium">
              <span className="shrink-0"><Icon name="settings" /></span>
              <span className="whitespace-nowrap lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-150">Configurações</span>
            </Link>
          </div>
        </aside>

        <main className="flex-1 min-w-0 flex flex-col justify-between">
          <div className={`w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 ${pathname === "/drive" || pathname === "/s3" ? "max-w-[1560px]" : "max-w-6xl"}`}>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {pathname !== "/drive" && pathname !== "/mail" && pathname !== "/s3" && <button onClick={() => setSearchOpen(true)} className="flex-1 flex items-center justify-between bg-[var(--uw-surface)] border border-[var(--uw-border)] hover:border-[var(--uw-accent)]/60 rounded-2xl px-4 py-3 shadow-[0_2px_10px_var(--uw-shadow-soft)] transition text-left group">
                <div className="flex items-center gap-3">
                  <span className="text-[var(--uw-muted-2)] group-hover:text-[var(--uw-accent)] transition"><Icon name="search" className="w-4 h-4" /></span>
                  <span className="text-sm text-[var(--uw-muted)]">Pesquisar no Workspace...</span>
                </div>
                <kbd className="text-xs font-medium text-[var(--uw-muted)] bg-[var(--uw-surface-3)] px-2 py-0.5 rounded-md border border-[var(--uw-border)]">Ctrl + K</kbd>
              </button>}
            </div>
            <div className="fade-in">
              {needLogin && currentApp ? <LoginGate appName={currentApp.fullName} next={pathname} /> : children}
            </div>
          </div>
          <footer className="py-5 px-4 text-center text-xs text-[var(--uw-muted)] border-t border-[var(--uw-border)] mt-8">
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
              <span>© 2026 Unifique Workspace • Infraestrutura Privada Unifique Cloud</span>
              <div className="flex items-center gap-4 text-[11px]">
                <Link href="/admin" className="hover:text-[var(--uw-accent)] transition">UW Console</Link>
                <Link href="/apps" className="hover:text-[var(--uw-accent)] transition">Catálogo Modular</Link>
              </div>
            </div>
          </footer>
        </main>
      </div>
    </div>
    <FloatingRoomPlayer />
    <FreeSessionLimit />
    </MeetRoomProvider>
  );
}
