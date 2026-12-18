import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter } from "next/font/google";
import "./globals.css";
import { ShellGate } from "./components/ShellGate";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Unifique Workspace",
  icons: { icon: "/icons/unifique-workspace.svg" },
};

const themeScript = `
(function () {
  try {
    var t = localStorage.getItem('uw-theme');
    if (t !== 'dark' && t !== 'ocean' && t !== 'light') t = 'light';
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'light');
  }
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-theme="light" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
<head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">
        {/* ShellGate usa usePathname (runtime); o Suspense permite o prerender
            das rotas dinâmicas (ex.: /meet/<id>). */}
        <Suspense fallback={null}>
          <ShellGate>{children}</ShellGate>
        </Suspense>
      </body>
    </html>
  );
}
