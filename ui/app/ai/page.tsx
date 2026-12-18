"use client";

import { useState, type FormEvent } from "react";
import { Integration } from "../components/Integration";

export default function AIPage() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<{question: string; answer: string}>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function send(event: FormEvent) {
    event.preventDefault();
    const message = input.trim();
    if (!message || pending) return;
    setPending(true);
    setError(false);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (typeof data.answer !== "string" || !data.answer.trim()) throw new Error();
      setResult({ question: message, answer: data.answer });
      setInput("");
    } catch { setError(true); }
    finally { setPending(false); }
  }

  return (
    <Integration app="ai" title="UW AI" description="Revise textos, organize ideias e esclareça dúvidas.">
      <div className="p-5 sm:p-7 space-y-5">
        <div aria-live="polite" className="space-y-4 text-sm leading-6 whitespace-pre-wrap wrap-anywhere">
          {result && <>
            <p className="p-4 rounded-xl bg-[var(--uw-surface-2)]">{result.question}</p>
            <p>{result.answer}</p>
            <button className="underline" onClick={() => setResult(undefined)}>Limpar resposta</button>
          </>}
          {pending && <p>Preparando resposta…</p>}
          {error && <p role="alert">Não foi possível responder. Confira seu acesso e tente novamente.</p>}
        </div>
        <form onSubmit={send} className="space-y-3">
          <label htmlFor="question" className="block font-semibold">Sua pergunta</label>
          <textarea id="question" value={input} rows={4} required maxLength={4000} disabled={pending}
            onChange={event => setInput(event.target.value)}
            className="block w-full rounded-xl p-4 border border-[var(--uw-border)] bg-[var(--uw-surface-2)] focus:outline-[var(--uw-blue)]" />
          <div className="flex flex-wrap gap-3 justify-between items-center">
            <p className="text-xs text-[var(--uw-text-2)]">Cada pergunta é independente. Evite incluir dados sensíveis.</p>
            <button disabled={!input.trim() || pending} className="uw-action">Enviar</button>
          </div>
        </form>
      </div>
    </Integration>
  );
}
