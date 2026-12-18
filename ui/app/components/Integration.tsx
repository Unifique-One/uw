"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

export function Integration({ app, title, description, children }: {
  app: "ai" | "automate"; title: string; description: string; children: ReactNode;
}) {
  const [state, setState] = useState<"loading" | "ready" | "unavailable" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/integrations", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const flags = await response.json();
        if (!controller.signal.aborted) setState(flags[app] === true ? "ready" : "unavailable");
      })
      .catch(() => { if (!controller.signal.aborted) setState("error"); });
    return () => controller.abort();
  }, [app, attempt]);

  return (
    <section className="uw-card rounded-2xl overflow-hidden">
      <header className="bg-[var(--uw-indigo)] text-white p-5 sm:p-7 flex gap-4 items-center border-b-4 border-[var(--uw-cyan)]">
        <Image src={"/icons/uw-" + app + ".svg"} width={52} height={52} className="p-2.5 bg-white rounded-2xl" alt="" />
        <div>
          <h1 className="font-bold text-xl">{title}</h1>
          <p className="text-sm text-white/90 mt-1">{description}</p>
        </div>
      </header>
      {state === "ready" ? children : (
        <div className="p-6 sm:p-9 space-y-4">
          <p role="status" className="font-semibold text-[var(--uw-brand-text)]">
            {state === "loading" ? "Verificando disponibilidade…" : state === "error" ?
              "Não foi possível verificar o acesso." : title + " ainda não está disponível para sua conta."}
          </p>
          {state === "error" && <button className="uw-action" onClick={() => {
            setState("loading"); setAttempt(n => n + 1);
          }}>Tentar novamente</button>}
          {state === "unavailable" && <Link href="/apps" className="uw-action">Ver aplicativos</Link>}
        </div>
      )}
    </section>
  );
}
