// src/App.tsx
import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Sun, Moon, Menu, Shield, FolderCheck } from 'lucide-react';
import { useAuthStore } from './store/authStore';
import { api } from './api/api';
import { Sidebar } from './components/Sidebar';
import { Projects } from './pages/Projects';
import { Integrations } from './pages/Integrations';
import { MappingBuilder } from './components/MappingBuilder';
import { MasterAdmin } from './pages/MasterAdmin';
import { Home } from './pages/Home';
import { About } from './pages/About';
import { PlatformOverviewSection } from './components/home/PlatformOverviewSection';
import { Onboarding } from './pages/Onboarding';
import { Events } from './pages/Events';
import { Jobs } from './pages/Jobs';
import { AuditLogs } from './pages/AuditLogs';
import { Dashboard } from './pages/Dashboard';
import { McpTokens } from './pages/McpTokens';

const VIEW_PATHS: Record<string, string> = {
  projects: '/projects',
  integrations: '/integrations',
  mappings: '/mappings',
  events: '/events',
  jobs: '/jobs',
  audit: '/audit',
  dashboard: '/dashboard',
  mcp: '/mcp-tokens',
  about: '/sobre',
  admin: '/admin',
};

const ROUTE_TITLES: Record<string, { code: string; label: string }> = {
  '/projects': { code: 'CAT // 01', label: 'Projetos & API Keys' },
  '/integrations': { code: 'CAT // 02', label: 'Conectores de Saída' },
  '/mappings': { code: 'CAT // 03', label: 'Mapeamentos JSONB' },
  '/events': { code: 'CAT // 04', label: 'Mesa de Eventos' },
  '/jobs': { code: 'CAT // 05', label: 'Fila de Despachos' },
  '/audit': { code: 'CAT // 06', label: 'Logs de Auditoria' },
  '/dashboard': { code: 'CAT // 07', label: 'Dashboard & Métricas' },
  '/mcp-tokens': { code: 'CAT // 08', label: 'Agentes IA (MCP)' },
  '/sobre': { code: 'CAT // INFO', label: 'Sobre a Plataforma' },
  '/admin': { code: 'CAT // SYS', label: 'Console Master Admin' },
};

export default function App() {
  const { token, user, onboardingRequired, activeProjectId, setUser } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('theme_preference');
    return saved ? saved === 'dark' : true;
  });

  useEffect(() => {
    if (!token) return;
    api
      .get('/api/v1/auth/me')
      .then((res) => {
        if (res.data?.user) {
          setUser(res.data.user);
          if (res.data.user.onboarding_required !== undefined) {
            useAuthStore.setState({ onboardingRequired: res.data.user.onboarding_required });
          }
        }
      })
      .catch((err) => {
        console.error('Erro ao sincronizar perfil do usuário:', err);
      });
  }, [token, setUser]);

  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme_preference', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  if (!token) {
    return (
      <Routes>
        <Route path="/sobre" element={<About darkMode={darkMode} setDarkMode={setDarkMode} />} />
        <Route path="/about" element={<Navigate to="/sobre" replace />} />
        <Route path="*" element={<Home darkMode={darkMode} setDarkMode={setDarkMode} />} />
      </Routes>
    );
  }

  if (onboardingRequired) {
    return <Onboarding />;
  }

  const currentView =
    Object.entries(VIEW_PATHS).find(([, path]) => location.pathname.startsWith(path))?.[0] ||
    'projects';
  const currentMeta = ROUTE_TITLES[VIEW_PATHS[currentView]] || ROUTE_TITLES['/projects'];

  const handleNavigate = (view: string) => {
    navigate(VIEW_PATHS[view] || '/projects');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-ground)] text-[var(--ink-primary)] flex">
      <Sidebar
        currentView={currentView}
        onNavigate={handleNavigate}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 lg:ml-64 min-w-0 flex flex-col min-h-screen">
        {/* Top Operational Header */}
        <header className="h-14 border-b border-[var(--border-hairline)] bg-[var(--bg-ground)] px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir navegação"
              className="lg:hidden p-1.5 border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
            >
              <Menu size={16} />
            </button>
            <span className="font-mono text-[11px] tracking-widest uppercase text-[var(--ink-muted)] hidden sm:inline">
              {currentMeta.code}
            </span>
            <span className="text-[var(--ink-muted)] hidden sm:inline">/</span>
            <span className="font-mono text-xs tracking-wider uppercase text-[var(--ink-primary)] truncate">
              {currentMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => handleNavigate('projects')}
              className="hidden sm:inline-flex items-center gap-2 border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
              title="Projeto ativo no workspace"
            >
              <FolderCheck
                size={13}
                style={{ color: activeProjectId ? 'var(--state-success)' : 'var(--ink-muted)' }}
              />
              <span className="tabular-nums">
                {activeProjectId ? `PRJ:${String(activeProjectId).slice(0, 8)}` : 'SEM PROJETO ATIVO'}
              </span>
            </button>

            {user?.role === 'master_admin' && (
              <button
                type="button"
                onClick={() => handleNavigate('admin')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 border font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer ${
                  currentView === 'admin'
                    ? 'bg-[var(--hub-webhook)] border-[var(--hub-webhook)] text-white'
                    : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--hub-webhook)]'
                }`}
              >
                <Shield size={12} />
                <span className="hidden sm:inline">Master Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              aria-label={darkMode ? 'Ativar tema claro' : 'Ativar tema escuro'}
              className="p-1.5 border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              {darkMode ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1 p-4 sm:p-8">
          <Routes>
            <Route path="/" element={<Navigate to="/projects" replace />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/integrations" element={<Integrations />} />
            <Route path="/mappings" element={<MappingBuilder />} />
            <Route path="/events" element={<Events />} />
            <Route path="/jobs" element={<Jobs />} />
            <Route path="/audit" element={<AuditLogs />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/mcp-tokens" element={<McpTokens />} />
            <Route path="/sobre" element={<PlatformOverviewSection />} />
            <Route path="/about" element={<Navigate to="/sobre" replace />} />
            <Route
              path="/admin"
              element={
                user?.role === 'master_admin' ? (
                  <MasterAdmin onNavigate={handleNavigate} />
                ) : (
                  <Navigate to="/projects" replace />
                )
              }
            />
            <Route path="*" element={<Navigate to="/projects" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
