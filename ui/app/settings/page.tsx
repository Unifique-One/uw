"use client";

import { useEffect, useRef, useState } from "react";

type Theme = "light" | "dark" | "ocean";
type Profile = { email: string; displayName: string; statusMessage: string; avatarColor: string; avatarURL: string };

const THEME_OPTIONS: { id: Theme; label: string; desc: string; swatch: string }[] = [
  { id: "light", label: "Claro", desc: "Fundo claro, padrão do Workspace", swatch: "linear-gradient(135deg,#F7F9FC,#e8edf5)" },
  { id: "dark", label: "Escuro", desc: "Fundo escuro para menor cansaço visual", swatch: "linear-gradient(135deg,#0B0F1A,#1e293b)" },
  { id: "ocean", label: "Oceano", desc: "Azul marinho e ciano", swatch: "linear-gradient(135deg,#04121f,#0e3a56)" },
];
const AVATAR_COLORS = ["#FFDB00", "#1C1085", "#08CFE8", "#06A9EC", "#138A72", "#D94670"];

export default function SettingsPage() {
  const [theme, setTheme] = useState<Theme>("light");
  const [profile, setProfile] = useState<Profile>({ email: "", displayName: "", statusMessage: "", avatarColor: "#FFDB00", avatarURL: "" });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draggingAvatar, setDraggingAvatar] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const themeTimer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem("uw-theme") as Theme | null;
        if (saved && ["light", "dark", "ocean"].includes(saved)) setTheme(saved);
      } catch { /* armazenamento local opcional */ }
    }, 0);
    void fetch("/api/profile", { credentials: "same-origin" }).then(async (response) => {
      if (!response.ok) throw new Error("Não foi possível carregar o perfil.");
      setProfile(await response.json());
    }).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Não foi possível carregar o perfil."));
    return () => window.clearTimeout(themeTimer);
  }, []);

  useEffect(() => () => { if (preview.startsWith("blob:")) URL.revokeObjectURL(preview); }, [preview]);

  function applyTheme(value: Theme) {
    setTheme(value);
    try { localStorage.setItem("uw-theme", value); } catch { /* armazenamento local opcional */ }
    document.documentElement.setAttribute("data-theme", value);
  }

  function chooseFile(selected?: File) {
    setError("");
    setNotice("");
    if (!selected) return;
    if (!["image/png", "image/jpeg", "image/gif"].includes(selected.type)) {
      setError("Use uma imagem PNG, JPEG ou GIF.");
      return;
    }
    if (selected.size > 2 * 1024 * 1024) {
      setError("A imagem deve ter no máximo 2 MB.");
      return;
    }
    // Evita acumular URLs temporárias quando o usuário testa mais de uma foto.
    if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    if (fileInput.current) fileInput.current.value = "";
  }

  function cancelAvatarChange() {
    setFile(null);
    if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    setPreview("");
    if (fileInput.current) fileInput.current.value = "";
    setError("");
    setNotice("Alteração do avatar cancelada.");
  }

  async function saveProfile() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      let avatarData = "";
      if (file) {
        avatarData = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Falha ao ler a imagem."));
          reader.onerror = () => reject(new Error("Falha ao ler a imagem."));
          reader.readAsDataURL(file);
        });
      }
      const response = await fetch("/api/profile", {
        method: "PUT", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: profile.displayName, statusMessage: profile.statusMessage, avatarColor: profile.avatarColor, avatarData: avatarData || undefined }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Não foi possível salvar as configurações.");
      setProfile(data);
      setFile(null);
      setPreview("");
      setNotice("Perfil atualizado.");
      window.dispatchEvent(new CustomEvent("uw-profile-updated", { detail: data }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível salvar as configurações.");
    } finally {
      setBusy(false);
    }
  }

  async function removeAvatar() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/profile/avatar", { method: "DELETE", credentials: "same-origin" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Não foi possível remover o avatar.");
      setProfile(data);
      setFile(null);
      setPreview("");
      if (fileInput.current) fileInput.current.value = "";
      setNotice("Avatar removido. Suas iniciais serão exibidas.");
      window.dispatchEvent(new CustomEvent("uw-profile-updated", { detail: data }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível remover o avatar.");
    } finally {
      setBusy(false);
    }
  }

  const avatar = preview || profile.avatarURL;
  const initials = (profile.displayName.trim() || profile.email).split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "U";

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <header className="uw-card flex items-center gap-4 rounded-2xl p-6">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--uw-surface-3)]"><svg className="h-6 w-6 text-[var(--uw-brand-text)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></div>
        <div><h1 className="text-xl font-bold text-[var(--uw-brand-text)]">Configurações</h1><p className="mt-0.5 text-xs text-[var(--uw-muted)]">Personalize seu perfil e o Workspace</p></div>
      </header>

      {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-600">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700">{notice}</p>}

      <section className="uw-card space-y-5 rounded-2xl p-6">
        <div><h2 className="text-sm font-bold text-[var(--uw-brand-text)]">Seu perfil</h2><p className="mt-1 text-xs text-[var(--uw-muted)]">Essas informações aparecem na sua conta do Workspace.</p></div>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-[var(--uw-surface)] text-2xl font-bold text-[var(--uw-indigo)] shadow-lg" style={{ backgroundColor: profile.avatarColor }}>{avatar ? <img src={avatar} alt="Prévia do avatar" className="h-full w-full object-cover" /> : initials}</div>
          <div className="min-w-0 flex-1 space-y-3">
            <div
              onDragEnter={(event) => { event.preventDefault(); setDraggingAvatar(true); }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDraggingAvatar(false); }}
              onDrop={(event) => { event.preventDefault(); setDraggingAvatar(false); chooseFile(event.dataTransfer.files?.[0]); }}
              className={`rounded-2xl border border-dashed p-4 transition ${draggingAvatar ? "border-[var(--uw-accent)] bg-[var(--uw-accent)]/10" : "border-[var(--uw-border)] bg-[var(--uw-surface-2)]"}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => fileInput.current?.click()} className="rounded-xl bg-[var(--uw-brand)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90">Escolher foto ou GIF</button>
                {file && <button type="button" onClick={cancelAvatarChange} disabled={busy} className="rounded-xl border border-[var(--uw-border)] px-3 py-2.5 text-xs font-semibold text-[var(--uw-text-2)] hover:bg-[var(--uw-surface-3)] disabled:opacity-50">Cancelar alteração</button>}
                {!file && profile.avatarURL && <button type="button" onClick={() => void removeAvatar()} disabled={busy} className="rounded-xl border border-[var(--uw-border)] px-3 py-2.5 text-xs font-semibold text-[var(--uw-text-2)] hover:bg-[var(--uw-surface-3)] disabled:opacity-50">Remover avatar</button>}
              </div>
              <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/gif,.png,.jpg,.jpeg,.gif" className="sr-only" aria-label="Escolher foto ou GIF para o avatar" onChange={(event) => chooseFile(event.target.files?.[0])}/>
              <p className="mt-3 text-xs text-[var(--uw-muted)]">Arraste uma imagem até aqui ou escolha um arquivo. PNG, JPEG e GIF animado, até 2 MB.</p>
              {file && <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--uw-text-2)]"><span className="max-w-full truncate font-semibold">{file.name}</span><span>{(file.size / 1024).toFixed(0)} KB</span><span>{file.type === "image/gif" ? "GIF animado preservado" : file.type === "image/png" ? "PNG" : "JPEG"}</span><span>Prévia ainda não salva</span></div>}
            </div>
            <div><p className="mb-2 text-[11px] font-semibold text-[var(--uw-text-2)]">Cor das iniciais</p><div className="flex gap-2">{AVATAR_COLORS.map((color) => <button key={color} type="button" onClick={() => setProfile((current) => ({ ...current, avatarColor: color }))} aria-label={`Selecionar cor ${color}`} aria-pressed={profile.avatarColor === color} className={`h-7 w-7 rounded-full border-2 ${profile.avatarColor === color ? "border-[var(--uw-text)] ring-2 ring-[var(--uw-accent)]" : "border-transparent"}`} style={{ backgroundColor: color }} />)}</div></div>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1.5"><span className="text-xs font-semibold text-[var(--uw-text-2)]">Nome de exibição</span><input maxLength={80} value={profile.displayName} onChange={(event) => setProfile((current) => ({ ...current, displayName: event.target.value }))} className="w-full rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-3 py-2.5 text-sm text-[var(--uw-text)] outline-none focus:border-[var(--uw-accent)]" placeholder="Como as pessoas verão seu nome" /></label><label className="space-y-1.5"><span className="text-xs font-semibold text-[var(--uw-text-2)]">E-mail da conta</span><input value={profile.email} readOnly className="w-full rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-3)] px-3 py-2.5 text-sm text-[var(--uw-muted)]" /></label></div>
        <label className="block space-y-1.5"><span className="text-xs font-semibold text-[var(--uw-text-2)]">Status</span><input maxLength={120} value={profile.statusMessage} onChange={(event) => setProfile((current) => ({ ...current, statusMessage: event.target.value }))} className="w-full rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-3 py-2.5 text-sm text-[var(--uw-text)] outline-none focus:border-[var(--uw-accent)]" placeholder="Compartilhe uma mensagem curta"/><span className="block text-right text-[10px] text-[var(--uw-muted)]">{profile.statusMessage.length}/120</span></label>
        <div className="flex justify-end border-t border-[var(--uw-border)] pt-4"><button onClick={() => void saveProfile()} disabled={busy} className="rounded-xl bg-[var(--uw-brand)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">{busy ? "Salvando…" : "Salvar perfil"}</button></div>
      </section>

      <section className="uw-card rounded-2xl p-6"><h2 className="text-sm font-bold text-[var(--uw-brand-text)]">Aparência</h2><p className="mt-1 text-xs text-[var(--uw-muted)]">A preferência de tema fica salva neste dispositivo.</p><div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">{THEME_OPTIONS.map((option) => { const active = theme === option.id; return <button key={option.id} onClick={() => applyTheme(option.id)} aria-pressed={active} className={`rounded-2xl border-2 p-3 text-left transition ${active ? "border-[var(--uw-accent)]" : "border-[var(--uw-border)] hover:border-[var(--uw-accent)]/50"}`}><div className="mb-3 h-16 rounded-xl border border-[var(--uw-border)]" style={{ background: option.swatch }}/><div className="flex items-center justify-between"><span className="text-sm font-semibold text-[var(--uw-brand-text)]">{option.label}</span><span className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${active ? "border-[var(--uw-accent)]" : "border-[var(--uw-border)]"}`}>{active && <span className="h-2 w-2 rounded-full bg-[var(--uw-accent)]"/>}</span></div><p className="mt-1 text-[11px] text-[var(--uw-muted)]">{option.desc}</p></button>; })}</div></section>

      <section className="uw-card rounded-2xl p-6"><h2 className="text-sm font-bold text-[var(--uw-brand-text)]">Conta e acesso</h2><p className="mt-1 text-xs text-[var(--uw-muted)]">O acesso ao Workspace é gerenciado pela sua organização Unifique.</p><div className="mt-4 flex items-start gap-3 rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] p-4"><span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--uw-cyan)]"/><div><p className="text-xs font-semibold text-[var(--uw-text)]">Entrada única (SSO) da organização</p><p className="mt-0.5 text-[11px] text-[var(--uw-muted)]">Seu endereço de e-mail é administrado pelo provedor de identidade e não pode ser alterado nesta tela.</p></div></div></section>

      <section className="uw-card rounded-2xl p-6"><h2 className="text-sm font-bold text-[var(--uw-brand-text)]">Workspace</h2><div className="mt-3 divide-y divide-[var(--uw-border)] text-sm"><div className="flex items-center justify-between py-2.5"><span className="text-[var(--uw-muted)]">Ambiente</span><span className="text-xs font-medium text-[var(--uw-text)]">Produção</span></div><div className="flex items-center justify-between py-2.5"><span className="text-[var(--uw-muted)]">Idioma</span><span className="text-xs font-medium text-[var(--uw-text)]">Português (Brasil)</span></div></div></section>
    </div>
  );
}
