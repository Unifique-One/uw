"use client";

import { useRef, useState } from "react";
import { Integration } from "../components/Integration";

type SDK = { configure(options: {
  instanceUrl: string; jwtToken: string; prefix: string; embedding: { containerId: string };
}): Promise<{ status?: string } | void> };

async function loadSDK() {
  const host = window as Window & { activepieces?: SDK };
  if (!host.activepieces) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/vendor/activepieces/0.17.0.js";
      script.async = false;
      script.onload = () => resolve();
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
  if (!host.activepieces) throw new Error();
  return host.activepieces;
}

export default function AutomatePage() {
  const container = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "loading" | "open" | "error">("idle");
  async function open() {
    setState("loading");
    try {
      const sdk = await loadSDK();
      if (!container.current) return;
      const res = await fetch("/api/automate/session", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
      });
      if (!res.ok) throw new Error();
      const { instanceUrl, jwtToken } = await res.json();
      if (!instanceUrl || !jwtToken || !container.current) throw new Error();
      const result = await sdk.configure({ instanceUrl, jwtToken, prefix: "/automate",
        embedding: { containerId: container.current.id } });
      if (result?.status === "error" || result?.status === "failed") throw new Error();
      setState("open");
    } catch { setState("error"); }
  }
  return (
    <Integration app="automate" title="UW Automate" description="Conecte aplicativos e organize seus fluxos de trabalho.">
      {state !== "open" && <div className="p-6 space-y-4">
        {state === "error" && <p role="alert">Não foi possível abrir o editor de automações.</p>}
        <button className="uw-action" disabled={state === "loading"} onClick={open}>
          {state === "loading" ? "Abrindo editor…" : "Abrir minhas automações"}
        </button>
      </div>}
      <div id="uw-automate-editor" ref={container} className={state === "open" ? "h-[72vh]" : "h-0 overflow-hidden"} />
    </Integration>
  );
}
