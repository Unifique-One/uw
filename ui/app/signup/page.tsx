"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PLANS, formatBRL } from "../lib/plans";

type Form = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  orgName: string;
  subdomain: string;
  teamSize: string;
  plan: string;
  billing: "monthly" | "annual";
  terms: boolean;
};

const STEPS = ["Conta", "Organização", "Plano", "Revisão"];
const TEAM_SIZES = ["1 a 5 usuários", "6 a 20 usuários", "21 a 50 usuários", "51 a 200 usuários", "Mais de 200 usuários"];

function passwordStrength(pw: string): { score: number; label: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const labels = ["Muito fraca", "Fraca", "Razoável", "Boa", "Forte", "Excelente"];
  return { score, label: labels[score] };
}

function Field({
  label, hint, error, children,
}: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold text-[var(--uw-text-2)]">{label}</span>
        {hint && <span className="text-[10px] text-[var(--uw-muted-2)]">{hint}</span>}
      </span>
      {children}
      {error && <span className="block mt-1.5 text-[11px] text-rose-500">{error}</span>}
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-4 py-2.5 text-sm text-[var(--uw-text)] placeholder-[var(--uw-muted-2)] outline-none transition focus:border-[var(--uw-accent)] focus:ring-2 focus:ring-[var(--uw-accent)]/20";

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState<Form>({
    fullName: "", email: "", password: "", confirmPassword: "",
    orgName: "", subdomain: "", teamSize: "", plan: "gratuito", billing: "annual", terms: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Pre-seleciona o plano vindo dos CTAs (/signup?plano=profissional&cobranca=annual)
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      const p = q.get("plano");
      if (p && PLANS.some((pl) => pl.id === p)) {
        const billing = q.get("cobranca");
        setForm((f) => ({
          ...f,
          plan: p,
          billing: billing === "monthly" || billing === "annual" ? billing : f.billing,
        }));
      }
    } catch {
      /* ignora URL indisponível */
    }
  }, []);

  const set = (k: keyof Form, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));
  const strength = useMemo(() => passwordStrength(form.password), [form.password]);
  const selectedPlan = PLANS.find((p) => p.id === form.plan);

  function validate(s: number): boolean {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (form.fullName.trim().length < 3) e.fullName = "Informe seu nome completo.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Informe um e-mail válido.";
      if (form.password.length < 8) e.password = "A senha deve ter no mínimo 8 caracteres.";
      else if (strength.score < 3) e.password = "Senha muito fraca. Use letras, números e símbolos.";
      if (form.password !== form.confirmPassword) e.confirmPassword = "As senhas não coincidem.";
    } else if (s === 1) {
      if (form.orgName.trim().length < 2) e.orgName = "Informe o nome da organização.";
      if (!/^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/.test(form.subdomain)) e.subdomain = "Endereço inválido. Use letras minúsculas, números e hífens.";
      if (!form.teamSize) e.teamSize = "Selecione o número de usuários.";
    } else if (s === 2) {
      if (!form.plan) e.plan = "Escolha um plano.";
    } else if (s === 3) {
      if (!form.terms) e.terms = "É necessário aceitar os termos.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function next() {
    if (validate(step)) setStep((s) => Math.min(s + 1, 3));
  }
  function back() {
    setErrors({});
    setStep((s) => Math.max(s - 1, 0));
  }

  async function submit() {
    if (!validate(3)) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.fullName.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          organization: form.orgName.trim(),
          subdomain: form.subdomain.trim(),
          teamSize: form.teamSize,
          plan: form.plan,
          billing: form.billing,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || data?.message || `Erro ${res.status}`);
      setDone(true);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Não foi possível criar a conta. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  // ---------- Success screen ----------
  if (done) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[var(--uw-bg)] relative overflow-hidden">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-[var(--uw-cyan)]/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-[var(--uw-blue)]/10 blur-3xl pointer-events-none" />
        <div className="uw-card uw-card-elevated rounded-3xl p-8 sm:p-10 max-w-lg w-full text-center relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 flex items-center justify-center mx-auto mb-5">
            <svg className="w-8 h-8 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 13 4 4L19 7" /></svg>
          </div>
          <h1 className="text-2xl font-bold text-[var(--uw-brand-text)]">Conta criada com sucesso!</h1>
          <p className="text-sm text-[var(--uw-muted)] mt-2">
            Bem-vindo(a) ao Unifique Workspace, {form.fullName.split(" ")[0]}. Seu ambiente está pronto.
          </p>
          <div className="mt-6 rounded-2xl bg-[var(--uw-surface-2)] border border-[var(--uw-border)] p-4 text-left space-y-2.5">
            <div className="flex justify-between text-sm"><span className="text-[var(--uw-muted)]">Organização</span><span className="font-semibold text-[var(--uw-text)]">{form.orgName}</span></div>
            <div className="flex justify-between text-sm"><span className="text-[var(--uw-muted)]">Plano</span><span className="font-semibold text-[var(--uw-brand-text)]">{selectedPlan?.name}</span></div>
            <div className="flex justify-between text-sm"><span className="text-[var(--uw-muted)]">Endereço</span><span className="font-mono text-xs text-[var(--uw-accent)]">{form.subdomain}.unifique.cloud</span></div>
          </div>
          <button
            onClick={() => {
              // Volta ao app que originou o cadastro (?next=), se interno.
              const q = new URLSearchParams(window.location.search);
              const raw = q.get("next") || q.get("redirect") || "/";
              const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
              router.push(next);
              router.refresh();
            }}
            className="mt-6 w-full px-5 py-3 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white font-semibold text-sm transition shadow-sm"
          >
            Ir para o workspace
          </button>
          <p className="mt-4 text-[11px] text-[var(--uw-muted-2)]">Sessão iniciada automaticamente para {form.email}.</p>
        </div>
      </div>
        );
      }

  // ---------- Wizard ----------
  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-[var(--uw-brand)]">
      {/* decorative background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 -right-40 w-[32rem] h-[32rem] rounded-full bg-[var(--uw-blue)]/25 blur-3xl" />
        <div className="absolute top-1/3 -left-40 w-[28rem] h-[28rem] rounded-full bg-[var(--uw-cyan)]/20 blur-3xl" />
        <div className="absolute -bottom-40 right-1/4 w-[26rem] h-[26rem] rounded-full bg-[var(--uw-yellow)]/10 blur-3xl" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-4 sm:p-6">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-3 mb-6 group">
          <img src="/icons/unifique-workspace.svg" alt="Unifique Workspace" className="w-11 h-11 rounded-2xl ring-1 ring-white/20 shadow-lg" />
          <div className="text-left">
            <p className="text-white font-bold text-lg leading-tight tracking-tight">Unifique Workspace</p>
          </div>
        </Link>

        <div className="uw-card rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden">
          {/* Stepper */}
          <div className="px-6 sm:px-8 pt-6">
            <div className="flex items-center">
              {STEPS.map((label, i) => (
                <div key={label} className="flex items-center flex-1 last:flex-none">
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
                        i < step
                          ? "bg-emerald-500 text-white"
                          : i === step
                            ? "bg-[var(--uw-brand)] text-white ring-4 ring-[var(--uw-brand)]/15"
                            : "bg-[var(--uw-surface-3)] text-[var(--uw-muted)]"
                      }`}
                    >
                      {i < step ? (
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 13 4 4L19 7" /></svg>
                      ) : (
                        i + 1
                      )}
                    </div>
                    <span className={`text-[10px] font-medium hidden sm:block ${i === step ? "text-[var(--uw-brand-text)]" : "text-[var(--uw-muted)]"}`}>{label}</span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 -mt-5 sm:-mt-5 rounded transition ${i < step ? "bg-emerald-500" : "bg-[var(--uw-border)]"}`} />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 sm:p-8">
            {/* STEP 0: Account */}
            {step === 0 && (
              <div className="fade-in space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-[var(--uw-brand-text)]">Crie sua conta</h2>
                  <p className="text-sm text-[var(--uw-muted)] mt-1">Comece grátis por 14 dias. Não requer cartão de crédito.</p>
                </div>
                <Field label="Nome completo" error={errors.fullName}>
                  <input className={inputCls} value={form.fullName} onChange={(e) => set("fullName", e.target.value)} placeholder="Ex.: Ranlens Denck" autoComplete="name" />
                </Field>
                <Field label="E-mail corporativo" error={errors.email}>
                  <input className={inputCls} type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="voce@suaempresa.com.br" autoComplete="email" />
                </Field>
                <Field label="Senha" hint="mín. 8 caracteres" error={errors.password}>
                  <input className={inputCls} type="password" value={form.password} onChange={(e) => set("password", e.target.value)} placeholder="••••••••" autoComplete="new-password" />
                  {form.password && (
                    <div className="mt-2">
                      <div className="flex gap-1">
                        {[0, 1, 2, 3, 4].map((i) => (
                          <div key={i} className={`h-1.5 flex-1 rounded-full transition ${i < strength.score ? (strength.score <= 2 ? "bg-rose-400" : strength.score <= 3 ? "bg-amber-400" : "bg-emerald-500") : "bg-[var(--uw-border)]"}`} />
                        ))}
                      </div>
                      <p className="mt-1 text-[10px] text-[var(--uw-muted)]">Força da senha: {strength.label}</p>
                    </div>
                  )}
                </Field>
                <Field label="Confirmar senha" error={errors.confirmPassword}>
                  <input className={inputCls} type="password" value={form.confirmPassword} onChange={(e) => set("confirmPassword", e.target.value)} placeholder="••••••••" autoComplete="new-password" />
                </Field>
              </div>
            )}

            {/* STEP 1: Organization */}
            {step === 1 && (
              <div className="fade-in space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-[var(--uw-brand-text)]">Sua organização</h2>
                  <p className="text-sm text-[var(--uw-muted)] mt-1">Conte um pouco sobre sua empresa para configurarmos o workspace.</p>
                </div>
                <Field label="Nome da organização" error={errors.orgName}>
                  <input className={inputCls} value={form.orgName} onChange={(e) => set("orgName", e.target.value)} placeholder="Ex.: Unifique Telecom" />
                </Field>
                <Field label="Endereço do workspace" hint="subdomínio exclusivo" error={errors.subdomain}>
                  <div className="flex items-stretch">
                    <input className={`${inputCls} rounded-r-none`} value={form.subdomain} onChange={(e) => set("subdomain", e.target.value.toLowerCase())} placeholder="suaempresa" />
                    <span className="inline-flex items-center rounded-r-xl border border-l-0 border-[var(--uw-border)] bg-[var(--uw-surface-3)] px-3 text-xs text-[var(--uw-muted)]">.unifique.cloud</span>
                  </div>
                </Field>
                <Field label="Número de usuários" error={errors.teamSize}>
                  <select className={inputCls} value={form.teamSize} onChange={(e) => set("teamSize", e.target.value)}>
                    <option value="">Selecione...</option>
                    {TEAM_SIZES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </Field>
              </div>
            )}

            {/* STEP 2: Plan */}
            {step === 2 && (
              <div className="fade-in space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <h2 className="text-xl font-bold text-[var(--uw-brand-text)]">Escolha seu plano</h2>
                    <p className="text-sm text-[var(--uw-muted)] mt-1">Os aplicativos são liberados conforme o plano.</p>
                  </div>
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--uw-surface-3)] border border-[var(--uw-border)]">
                    <button onClick={() => set("billing", "monthly")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${form.billing === "monthly" ? "bg-[var(--uw-surface)] text-[var(--uw-brand-text)] shadow-sm" : "text-[var(--uw-muted)]"}`}>Mensal</button>
                    <button onClick={() => set("billing", "annual")} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${form.billing === "annual" ? "bg-[var(--uw-surface)] text-[var(--uw-brand-text)] shadow-sm" : "text-[var(--uw-muted)]"}`}>Anual</button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PLANS.map((p) => {
                    const price = form.billing === "annual" ? p.annual : p.monthly;
                    const active = form.plan === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => set("plan", p.id)}
                        className={`text-left rounded-2xl border-2 p-4 transition relative ${active ? "border-[var(--uw-accent)] bg-[var(--uw-accent)]/5" : "border-[var(--uw-border)] hover:border-[var(--uw-accent)]/50"}`}
                      >
                        {p.featured && (
                          <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full bg-[var(--uw-indigo)] text-white text-[9px] font-bold uppercase">Popular</span>
                        )}
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-bold text-[var(--uw-brand-text)]">{p.name}</p>
                          <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${active ? "border-[var(--uw-accent)]" : "border-[var(--uw-border)]"}`}>
                            {active && <span className="w-2 h-2 rounded-full bg-[var(--uw-accent)]" />}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--uw-muted)] mt-0.5">{p.tagline}</p>
                        <p className="mt-2 text-[var(--uw-text)]">
                          {price !== null ? (
                            <><span className="text-lg font-bold">R$ {formatBRL(price)}</span><span className="text-[10px] text-[var(--uw-muted)]">/usuário/mês</span></>
                          ) : (
                            <span className="text-sm font-semibold">Sob consulta</span>
                          )}
                        </p>
                        <p className="text-[10px] text-[var(--uw-accent)] font-medium mt-1">{p.highlight}</p>
                      </button>
                    );
                  })}
                </div>
                {errors.plan && <p className="text-[11px] text-rose-500">{errors.plan}</p>}
              </div>
            )}

            {/* STEP 3: Review */}
            {step === 3 && (
              <div className="fade-in space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-[var(--uw-brand-text)]">Revisão e confirmação</h2>
                  <p className="text-sm text-[var(--uw-muted)] mt-1">Confira os dados e finalize a criação da sua conta.</p>
                </div>
                <div className="rounded-2xl border border-[var(--uw-border)] divide-y divide-[var(--uw-border)] overflow-hidden">
                  {[
                    ["Responsável", form.fullName],
                    ["E-mail", form.email],
                    ["Organização", form.orgName],
                    ["Workspace", `${form.subdomain}.unifique.cloud`],
                    ["Usuários", form.teamSize],
                    ["Plano", selectedPlan?.name || "—"],
                    ["Cobrança", form.billing === "annual" ? "Anual (-20%)" : "Mensal"],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between px-4 py-2.5 text-sm">
                      <span className="text-[var(--uw-muted)]">{k}</span>
                      <span className="font-semibold text-[var(--uw-text)] text-right">{v}</span>
                    </div>
                  ))}
                  {selectedPlan && selectedPlan.annual !== null && (
                    <div className="flex items-center justify-between px-4 py-2.5 text-sm bg-[var(--uw-surface-2)]">
                      <span className="text-[var(--uw-muted)]">Investimento</span>
                      <span className="font-bold text-[var(--uw-brand-text)]">R$ {formatBRL(form.billing === "annual" ? selectedPlan.annual : selectedPlan.monthly!)} /usuário/mês</span>
                    </div>
                  )}
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={form.terms} onChange={(e) => set("terms", e.target.checked)} className="mt-0.5 w-4 h-4 accent-[var(--uw-brand)] rounded" />
                  <span className="text-xs text-[var(--uw-text-2)]">
                    Li e aceito os <span className="text-[var(--uw-accent)] font-medium">Termos de Serviço</span> e a <span className="text-[var(--uw-accent)] font-medium">Política de Privacidade</span> do Unifique Workspace.
                  </span>
                </label>
                {errors.terms && <p className="text-[11px] text-rose-500">{errors.terms}</p>}

                {submitError && (
                  <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-500">{submitError}</div>
                )}
              </div>
            )}

            {/* Nav buttons */}
            <div className="flex items-center justify-between gap-3 mt-7">
              {step > 0 ? (
                <button onClick={back} className="px-4 py-2.5 rounded-xl border border-[var(--uw-border)] text-xs font-semibold text-[var(--uw-text-2)] hover:bg-[var(--uw-surface-3)] transition">
                  ← Voltar
                </button>
              ) : (
                <Link href="/planos" className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[var(--uw-muted)] hover:text-[var(--uw-accent)] transition">
                  Ver planos
                </Link>
              )}

              {step < 3 ? (
                <button onClick={next} className="px-6 py-2.5 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white text-xs font-semibold transition shadow-sm">
                  Continuar →
                </button>
              ) : (
                <button onClick={submit} disabled={submitting} className="px-6 py-2.5 rounded-xl bg-[var(--uw-indigo)] hover:opacity-90 disabled:opacity-60 text-white text-xs font-semibold transition shadow-sm">
                  {submitting ? "Criando conta..." : "Criar conta"}
                </button>
              )}
            </div>
          </div>
        </div>

        <p className="mt-5 text-[11px] text-white/60">
          Já tem conta?{" "}
          <Link href="/login" className="text-[var(--uw-cyan)] font-medium hover:underline">Entrar</Link>
        </p>
      </div>
    </div>
  );
}
