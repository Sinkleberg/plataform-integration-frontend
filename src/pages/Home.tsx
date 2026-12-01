// src/pages/Home.tsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sun, Moon, AlertCircle, Loader2, ArrowUpRight } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { api } from '@/api/api';
import { getApiBaseUrl, getDemoCredentials } from '@/config/env';
import { PulsarCanvas } from '@/components/PulsarCanvas';
import { CONNECTOR_COLOR_MAP, FALLBACK_CONNECTOR_CATALOG } from '@/types/connectors';

interface HomeProps {
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

const CATALOG_ROWS = FALLBACK_CONNECTOR_CATALOG.map((item, idx) => {
  const meta = CONNECTOR_COLOR_MAP[item.key];
  return {
    num: idx + 1,
    key: item.key,
    code: meta?.code ?? `HUB-0${idx + 1}`,
    color: meta?.color ?? '#64748B',
    title: item.label.toUpperCase(),
    protocol: meta?.protocol ?? 'PLUGGABLE SDK',
    description: item.description,
    fieldsCount: item.credential_fields.length,
  };
});

export function Home({ darkMode, setDarkMode }: HomeProps) {
  const { setAuth, setUser } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [selectedRow, setSelectedRow] = useState<number | null>(null);

  const [gatewayState, setGatewayState] = useState<'idle' | 'checking' | 'ok' | 'error'>('idle');
  const [gatewayMsg, setGatewayMsg] = useState<string>('GATEWAY CHECK');

  const cleanBaseUrl = getApiBaseUrl();
  const demoCredentials = getDemoCredentials();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const onboardingRequired = params.get('onboarding_required') === 'true';

    if (token) {
      setAuth(token, { id: 0, email: '', role: 'regular' }, onboardingRequired);
      window.history.replaceState({}, document.title, window.location.pathname);

      api
        .get('/api/v1/auth/me')
        .then((res) => {
          if (res.data?.user) {
            setUser(res.data.user);
          }
        })
        .catch((err) => {
          console.error('Falha ao obter dados do usuário pós-OAuth:', err);
        });
    }
  }, [setAuth, setUser]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const response = await api.post('/api/v1/auth/login', { user: { email, password } });
      const authHeader = response.headers['authorization'] ?? response.headers['Authorization'];
      const token = authHeader?.replace('Bearer ', '') || response.data?.token;

      if (!token) {
        setLoginError('Servidor não retornou token de autenticação. Contate o suporte.');
        return;
      }

      const { user } = response.data;
      setAuth(token, user);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setLoginError(
        apiErr.response?.data?.error || apiErr.message || 'Falha ao autenticar. Verifique e-mail e senha.',
      );
    } finally {
      setLoginLoading(false);
    }
  };

  const handleGatewayCheck = async () => {
    setGatewayState('checking');
    setGatewayMsg('CHECKING /UP...');
    try {
      await api.get('/up');
      setGatewayState('ok');
      setGatewayMsg('GATEWAY 200 OK');
    } catch {
      setGatewayState('error');
      setGatewayMsg('GATEWAY OFFLINE');
    }
  };

  const activeIndex = hoveredRow ?? selectedRow;
  const activeEntry = activeIndex !== null ? CATALOG_ROWS[activeIndex] : null;

  return (
    <div className="min-h-screen bg-[var(--bg-ground)] text-[var(--ink-primary)] flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-ground)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="font-mono text-xs tracking-widest uppercase flex items-center gap-2">
            <span className="font-semibold text-[var(--ink-primary)]">PLATFORM INTEGRATION</span>
            <span className="text-[var(--ink-muted)]">// MIT</span>
          </div>

          {/* Industrial Color Code Strip */}
          <div
            className="hidden md:flex items-center"
            role="group"
            aria-label="Código cromático dos conectores"
          >
            {CATALOG_ROWS.map((row, idx) => {
              const isActive = activeIndex === idx;
              return (
                <button
                  key={row.key}
                  type="button"
                  onMouseEnter={() => setHoveredRow(idx)}
                  onMouseLeave={() => setHoveredRow(null)}
                  onClick={() => setSelectedRow(selectedRow === idx ? null : idx)}
                  title={`${row.code} · ${row.title}`}
                  aria-label={`Inspecionar ${row.code} ${row.title}`}
                  className="h-4 w-10 transition-transform duration-150 cursor-pointer border-r border-[var(--bg-ground)] last:border-r-0"
                  style={{
                    backgroundColor: row.color,
                    transform: isActive ? 'scaleY(1.35)' : 'scaleY(1)',
                  }}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-4 sm:gap-6">
            <nav className="flex items-center gap-4 sm:gap-5 font-mono text-xs tracking-wider uppercase text-[var(--ink-secondary)]">
              <Link to="/sobre" className="hover:text-[var(--ink-primary)] transition-colors">
                SOBRE
              </Link>
              <a
                href="#sdk"
                className="hidden sm:inline hover:text-[var(--ink-primary)] transition-colors"
              >
                SDK
              </a>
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

            <button
              type="button"
              onClick={handleGatewayCheck}
              className="border border-[var(--border-strong)] px-3 py-1.5 font-mono text-[11px] tracking-widest uppercase hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <span
                className="w-2 h-2 inline-block"
                style={{
                  backgroundColor:
                    gatewayState === 'ok'
                      ? 'var(--state-success)'
                      : gatewayState === 'error'
                        ? 'var(--state-danger)'
                        : gatewayState === 'checking'
                          ? 'var(--state-warn)'
                          : 'var(--ink-muted)',
                }}
              />
              <span>{gatewayMsg}</span>
            </button>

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

      {/* First Viewport: Asymmetric 64/36 Grid */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-[1.78fr_1fr] border-b border-[var(--border-hairline)]">
        {/* Left Column: Pulsar Plot + Title + Catalog Index */}
        <section className="px-4 sm:px-8 py-8 lg:border-r border-[var(--border-hairline)] flex flex-col justify-between gap-8">
          <div>
            <figure className="mb-6">
              <div className="border-b border-[var(--border-hairline)] pb-2">
                <PulsarCanvas darkMode={darkMode} highlightIndex={activeIndex} />
              </div>
              <figcaption className="mt-2 font-mono text-[11px] tracking-widest uppercase text-[var(--ink-muted)] flex flex-wrap justify-between gap-2">
                <span>SOLID QUEUE // ASYNC EVENT DISPATCH</span>
                <span>AES-256-GCM · MULTI-TENANT</span>
              </figcaption>
            </figure>

            <h1 className="font-display font-bold text-4xl sm:text-6xl tracking-[-0.02em] leading-[0.98] uppercase text-[var(--ink-primary)]">
              PLATFORM INTEGRATION
            </h1>
            <p className="mt-3 font-mono text-xs sm:text-sm tracking-wide uppercase text-[var(--ink-secondary)] max-w-[65ch]">
              OPEN-SOURCE SELF-HOSTED MULTI-TENANT INTEGRATION HUB · RAILS 8 + REACT 19
            </p>
          </div>

          {/* Numbered Connector Catalog Index */}
          <div className="border-t border-[var(--border-hairline)]">
            <div className="py-2 flex items-center justify-between font-mono text-[11px] tracking-widest uppercase text-[var(--ink-muted)] border-b border-[var(--border-hairline)]">
              <span>CATALOG INDEX // BUILT-IN CONNECTORS</span>
              <span>{activeEntry ? `SELECTED: ${activeEntry.code}` : 'HOVER TO DECODE'}</span>
            </div>

            <ul className="divide-y divide-[var(--border-hairline)]">
              {CATALOG_ROWS.map((row, idx) => {
                const isSelected = activeIndex === idx;
                return (
                  <li key={row.key}>
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredRow(idx)}
                      onMouseLeave={() => setHoveredRow(null)}
                      onClick={() => setSelectedRow(selectedRow === idx ? null : idx)}
                      className={`w-full text-left flex items-stretch transition-colors cursor-pointer ${
                        isSelected ? 'bg-[var(--bg-elevated)]' : 'hover:bg-[var(--bg-surface)]'
                      }`}
                    >
                      <span
                        className="w-12 sm:w-16 flex-shrink-0 flex items-center justify-center font-mono text-xs font-semibold tabular-nums text-[#0D0E10]"
                        style={{ backgroundColor: row.color }}
                      >
                        {row.num}
                      </span>
                      <span className="flex-1 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 border-b border-transparent">
                        <span className="flex items-center gap-4">
                          <span className="font-mono text-xs sm:text-sm font-medium text-[var(--ink-primary)] tracking-wider">
                            {row.code}
                          </span>
                          <span className="font-mono text-xs sm:text-sm text-[var(--ink-primary)] tracking-wide">
                            {row.title}
                          </span>
                        </span>
                        <span className="font-mono text-[11px] text-[var(--ink-secondary)] tracking-wider">
                          {row.protocol}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {activeEntry && (
              <div className="border-t border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-xs text-[var(--ink-secondary)]">{activeEntry.description}</p>
                <span className="font-mono text-[11px] uppercase text-[var(--ink-primary)] whitespace-nowrap">
                  {activeEntry.fieldsCount} SCHEMA FIELDS
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Right Column: Integrated Sign-In Panel */}
        <aside className="px-4 sm:px-8 py-8 flex flex-col justify-between bg-[var(--bg-ground)]">
          <div className="max-w-sm w-full mx-auto lg:my-auto py-4">
            <h2 className="font-mono text-xs tracking-widest uppercase text-[var(--ink-secondary)] mb-6 pb-3 border-b border-[var(--border-hairline)]">
              TENANT ACCESS // SIGN IN
            </h2>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className="block font-mono text-[11px] tracking-widest uppercase text-[var(--ink-secondary)] mb-2"
                >
                  EMAIL
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@empresa.com"
                  className="w-full bg-[var(--bg-surface)] border border-[var(--border-strong)] px-3.5 py-2.5 font-mono text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block font-mono text-[11px] tracking-widest uppercase text-[var(--ink-secondary)] mb-2"
                >
                  PASSWORD
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[var(--bg-surface)] border border-[var(--border-strong)] px-3.5 py-2.5 font-mono text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] outline-none transition-colors"
                />
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="border border-[var(--state-danger)] bg-[var(--bg-surface)] p-3 flex items-start gap-2.5 text-xs text-[var(--state-danger)]"
                >
                  <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full bg-[var(--bg-inverted)] text-[var(--ink-inverted)] hover:opacity-90 disabled:opacity-50 py-3 px-4 font-mono text-xs font-semibold tracking-widest uppercase transition-opacity cursor-pointer flex items-center justify-center gap-2"
              >
                {loginLoading && <Loader2 size={14} className="animate-spin" />}
                <span>{loginLoading ? 'AUTHENTICATING...' : 'SIGN IN'}</span>
              </button>
            </form>

            <div className="my-6 flex items-center gap-3">
              <div className="flex-1 h-px bg-[var(--border-hairline)]" />
              <span className="font-mono text-[11px] tracking-widest uppercase text-[var(--ink-muted)]">
                OR
              </span>
              <div className="flex-1 h-px bg-[var(--border-hairline)]" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <a
                href={`${cleanBaseUrl}/api/v1/auth/github`}
                className="border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--ink-primary)] py-2.5 px-3 text-center font-mono text-[11px] tracking-wider uppercase text-[var(--ink-primary)] transition-colors"
              >
                GITHUB OAUTH
              </a>
              <a
                href={`${cleanBaseUrl}/api/v1/auth/google_oauth2`}
                className="border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--ink-primary)] py-2.5 px-3 text-center font-mono text-[11px] tracking-wider uppercase text-[var(--ink-primary)] transition-colors"
              >
                GOOGLE OAUTH
              </a>
            </div>

            {demoCredentials && (
              <div className="mt-6 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 font-mono text-[11px] text-[var(--ink-secondary)] space-y-2.5">
                <div>
                  <div className="text-[var(--ink-primary)] font-medium mb-1">
                    LIVE SANDBOX // DEMO ACCESS
                  </div>
                  <div>
                    {demoCredentials.email} · {demoCredentials.password}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(demoCredentials.email);
                    setPassword(demoCredentials.password);
                    setLoginError(null);
                  }}
                  className="w-full border border-[var(--border-strong)] hover:border-[var(--ink-primary)] bg-[var(--bg-elevated)] py-1.5 px-2.5 font-mono text-[11px] tracking-wider uppercase text-[var(--ink-primary)] transition-colors cursor-pointer"
                >
                  PREENCHER CREDENCIAIS DEMO
                </button>
              </div>
            )}
          </div>

          <footer className="pt-6 border-t border-[var(--border-hairline)] font-mono text-[11px] tracking-widest uppercase text-[var(--ink-muted)] flex flex-wrap justify-between gap-2">
            <span>MIT LICENSE · SELF-HOSTED</span>
            <span>ZERO TELEMETRY</span>
          </footer>
        </aside>
      </main>

      {/* Architectural Proof & Connector SDK Section */}
      <section id="sdk" className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 border border-[var(--border-hairline)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
          <div className="p-6 space-y-3">
            <h3 className="font-mono text-xs tracking-widest uppercase text-[var(--ink-primary)]">
              INGEST · X-API-KEY
            </h3>
            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
              Receba eventos JSON via <code className="font-mono text-xs">POST /api/v1/events</code> com
              idempotência garantida por <code className="font-mono text-xs">(project_id, external_id)</code>{' '}
              e resposta imediata <code className="font-mono text-xs">202 Accepted</code>.
            </p>
            <pre className="p-3 bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-mono text-[11px] text-[var(--ink-primary)] overflow-x-auto">
              {`docker compose -f docker-compose.dev.yml up -d
docker compose -f docker-compose.dev.yml exec web \\
  bin/rails db:prepare db:seed`}
            </pre>
          </div>

          <div className="p-6 space-y-3">
            <h3 className="font-mono text-xs tracking-widest uppercase text-[var(--ink-primary)]">
              TRANSFORM · JSONB ENGINE
            </h3>
            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
              Mapeie campos aninhados e aplique normalizações sem alterar código usando{' '}
              <code className="font-mono text-xs">MappingEngine</code> e{' '}
              <code className="font-mono text-xs">DataTransformer</code> persistidos em JSONB com índice GIN.
            </p>
            <pre className="p-3 bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-mono text-[11px] text-[var(--ink-primary)] overflow-x-auto">
              {`{
  "target_object": "order_events",
  "fields": [
    { "source": "data.id", "target": "external_id" },
    { "source": "data.status", "transform": "UPPERCASE" }
  ]
}`}
            </pre>
          </div>

          <div className="p-6 space-y-3">
            <h3 className="font-mono text-xs tracking-widest uppercase text-[var(--ink-primary)]">
              EXTEND · 1-FILE CONNECTOR SDK
            </h3>
            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
              Crie um conector herdando de <code className="font-mono text-xs">BaseConnector</code>. O{' '}
              <code className="font-mono text-xs">ConnectorRegistry</code> registra a rota, mascara segredos
              e expõe o formulário na UI via <code className="font-mono text-xs">/api/v1/connectors</code>.
            </p>
            <pre className="p-3 bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-mono text-[11px] text-[var(--ink-primary)] overflow-x-auto">
              {`bin/rails generate connector discord
# app/services/connectors/discord_connector.rb
class DiscordConnector < BaseConnector
  connector_key "discord"
  credential_field :webhook_url, secret: true
end`}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
