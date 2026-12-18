"use client";
import { useEffect, useState } from "react";

type Theme = "light" | "dark" | "ocean";
const THEMES: Theme[] = ["light", "dark", "ocean"];

const LABELS: Record<Theme, string> = {
  light: "Claro",
  dark: "Escuro",
  ocean: "Oceano",
};

function applyTheme(theme: Theme) {
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", theme);
  }
  try {
    localStorage.setItem("uw-theme", theme);
  } catch {
    /* ignore */
  }
}

function ThemeIcon({ theme }: { theme: Theme }) {
  const common = { className: "w-4 h-4", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (theme === "light")
    return (
      <svg {...common} viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    );
  if (theme === "dark")
    return (
      <svg {...common} viewBox="0 0 24 24">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    );
  return (
    <svg {...common} viewBox="0 0 24 24">
      <path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 1.3 0 1.9-.5 2.5-1M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 1.3 0 1.9-.5 2.5-1M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 1.3 0 1.9-.5 2.5-1" />
    </svg>
  );
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    let initial: Theme = "light";
    try {
      const saved = localStorage.getItem("uw-theme") as Theme | null;
      if (saved && THEMES.includes(saved)) initial = saved;
    } catch {
      /* ignore */
    }
    setTheme(initial);
    applyTheme(initial);
  }, []);

  function cycle() {
    const idx = THEMES.indexOf(theme);
    const next = THEMES[(idx + 1) % THEMES.length];
    setTheme(next);
    applyTheme(next);
  }

  return (
    <button
      onClick={cycle}
      title={`Tema: ${mounted ? LABELS[theme] : ""} (clique para alternar)`}
      aria-label="Alternar tema"
      className={`p-2 rounded-xl hover:bg-white/10 transition text-white/90 flex items-center gap-1.5 ${className}`}
    >
      {mounted ? <ThemeIcon theme={theme} /> : <ThemeIcon theme="light" />}
    </button>
  );
}
