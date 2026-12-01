// src/pages/About.tsx
import { Link } from 'react-router-dom';
import { Sun, Moon, ArrowUpRight } from 'lucide-react';
import { PlatformOverviewSection } from '@/components/home/PlatformOverviewSection';
import { getApiBaseUrl } from '@/config/env';
import { CONNECTOR_COLOR_MAP, FALLBACK_CONNECTOR_CATALOG } from '@/types/connectors';

interface AboutProps {
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

const SWATCH_ITEMS = FALLBACK_CONNECTOR_CATALOG.map((item, idx) => {
  const meta = CONNECTOR_COLOR_MAP[item.key];
  return {
    key: item.key,
    code: meta?.code ?? `HUB-0${idx + 1}`,
    title: item.label.toUpperCase(),
    color: meta?.color ?? '#64748B',
  };
});

/**
 * Página dedicada (/sobre) exibindo visão geral, proposta de valor e fluxo operacional
 * da plataforma no mesmo sistema visual industrial do catálogo inicial.
 */
export function About({ darkMode, setDarkMode }: AboutProps) {
  const cleanBaseUrl = getApiBaseUrl();

  return (
    <div className="min-h-screen bg-[var(--bg-ground)] text-[var(--ink-primary)] flex flex-col">
      {/* Top Bar alinhada ao catálogo inicial */}
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-ground)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-mono text-xs tracking-widest uppercase flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <span className="font-semibold text-[var(--ink-primary)]">PLATFORM INTEGRATION</span>
            <span className="text-[var(--ink-muted)]">// MIT</span>
          </Link>

          <div
            className="hidden md:flex items-center"
            role="presentation"
            aria-label="Código cromático dos conectores"
          >
            {SWATCH_ITEMS.map((item) => (
              <span
                key={item.key}
                title={`${item.code} · ${item.title}`}
                className="h-4 w-10 border-r border-[var(--bg-ground)] last:border-r-0"
                style={{ backgroundColor: item.color }}
              />
            ))}
          </div>

          <div className="flex items-center gap-4 sm:gap-6">
            <nav className="flex items-center gap-4 sm:gap-5 font-mono text-xs tracking-wider uppercase text-[var(--ink-secondary)]">
              <Link to="/" className="hover:text-[var(--ink-primary)] transition-colors">
                INÍCIO
              </Link>
              <Link
                to="/sobre"
                className="text-[var(--ink-primary)] underline underline-offset-4 transition-colors"
              >
                SOBRE
              </Link>
              <a
                href={`${cleanBaseUrl}/api-docs`}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex items-center gap-1 hover:text-[var(--ink-primary)] transition-colors"
              >
                DOCS <ArrowUpRight size={12} />
              </a>
              <a
                href="https://github.com/r1cardoPereira/plataform-integration"
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex items-center gap-1 hover:text-[var(--ink-primary)] transition-colors"
              >
                GITHUB <ArrowUpRight size={12} />
              </a>
            </nav>

            <Link
              to="/"
              className="hidden sm:inline-flex bg-[var(--bg-inverted)] text-[var(--ink-inverted)] hover:opacity-90 px-3 py-1.5 font-mono text-[11px] tracking-widest uppercase transition-opacity"
            >
              ACESSAR SANDBOX →
            </Link>

            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              aria-label={darkMode ? 'Ativar tema claro' : 'Ativar tema escuro'}
              className="p-2 border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              {darkMode ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        <PlatformOverviewSection />

        {/* Faixa final de ação e acesso ao código */}
        <section className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="font-mono text-[11px] tracking-widest uppercase text-[var(--ink-muted)]">
              OPEN-SOURCE · MIT LICENSE
            </div>
            <p className="text-sm text-[var(--ink-secondary)]">
              Teste conectores reais no sandbox ao vivo ou inspecione o SDK em Ruby e React.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/"
              className="bg-[var(--bg-inverted)] text-[var(--ink-inverted)] hover:opacity-90 px-4 py-2.5 font-mono text-[11px] font-semibold tracking-widest uppercase transition-opacity"
            >
              ENTRAR NO LIVE SANDBOX →
            </Link>
            <a
              href="https://github.com/r1cardoPereira/plataform-integration"
              target="_blank"
              rel="noreferrer"
              className="border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--ink-primary)] px-4 py-2.5 font-mono text-[11px] tracking-widest uppercase text-[var(--ink-primary)] inline-flex items-center gap-1.5 transition-colors"
            >
              REPOSITÓRIO GITHUB <ArrowUpRight size={12} />
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
