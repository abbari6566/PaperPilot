import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "PaperPilot",
  description: "Research Paper RAG with production evaluation"
};

const navItems = [
  { href: "/", label: "Chat" },
  { href: "/upload", label: "Upload" },
  { href: "/library", label: "Library" },
  { href: "/eval", label: "Eval" }
];

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <style>{`
          html, body { background: #050505 !important; color: #f5f5f5 !important; }
          nextjs-portal { display: none !important; }
        `}</style>
      </head>
      <body>
        <div className="app-shell">
          <header className="topbar">
            <div className="container topbar-inner">
              <div className="brand">
                <span className="brand-dot" />
                <span>PaperPilot</span>
              </div>
              <nav className="nav">
                {navItems.map((item) => (
                  <Link key={item.href} href={item.href} className="nav-link">
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
          </header>
          <main className="container page">{children}</main>
        </div>
      </body>
    </html>
  );
}
