// src/components/Sidebar.tsx
import {
  LayoutDashboard,
  Radio,
  GitFork,
  Activity,
  ListOrdered,
  ShieldAlert,
  TrendingUp,
  Info,
  LogOut,
  X,
  KeyRound,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

export interface NavItem {
  id: string;
  code: string;
  label: string;
  path: string;
  icon: typeof LayoutDashboard;
  disabled?: boolean;
}

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const ROLE_LABELS: Record<string, string> = {
  master_admin: 'MASTER ADMIN',
  admin_customer: 'ADMIN TENANT',
  regular: 'OPERATOR',
};

const SWATCH_COLORS = ['#E63946', '#2A9D8F', '#E9C46A', '#457B9D', '#94A3B8'];

export function Sidebar({
  currentView,
  onNavigate,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const { activeProjectId, logout, user } = useAuthStore();

  const menuItems: NavItem[] = [
    { id: 'projects', code: '01', label: 'Projetos & API Keys', path: '/projects', icon: LayoutDashboard },
    {
      id: 'integrations',
      code: '02',
      label: 'Conectores de Saída',
      path: '/integrations',
      icon: Radio,
      disabled: !activeProjectId,
    },
    {
      id: 'mappings',
      code: '03',
      label: 'Mapeamentos JSONB',
      path: '/mappings',
      icon: GitFork,
      disabled: !activeProjectId,
    },
    {
      id: 'events',
      code: '04',
      label: 'Mesa de Eventos',
      path: '/events',
      icon: Activity,
      disabled: !activeProjectId,
    },
    {
      id: 'jobs',
      code: '05',
      label: 'Fila de Despachos',
      path: '/jobs',
      icon: ListOrdered,
      disabled: !activeProjectId,
    },
    {
      id: 'audit',
      code: '06',
      label: 'Logs de Auditoria',
      path: '/audit',
      icon: ShieldAlert,
      disabled: !activeProjectId,
    },
    {
      id: 'dashboard',
      code: '07',
      label: 'Dashboard & Métricas',
      path: '/dashboard',
      icon: TrendingUp,
      disabled: !activeProjectId,
    },
    ...(user?.role === 'master_admin' || user?.role === 'admin_customer'
      ? [
          {
            id: 'mcp',
            code: '08',
            label: 'Agentes IA (MCP)',
            path: '/mcp-tokens',
            icon: KeyRound,
            disabled: false,
          },
        ]
      : []),
  ];

  const handleSelect = (id: string) => {
    onNavigate(id);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`w-64 h-screen bg-[var(--bg-ground)] border-r border-[var(--border-hairline)] text-[var(--ink-secondary)] flex flex-col justify-between fixed left-0 top-0 z-50 transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Brand Block */}
          <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
            <div>
              <div className="flex items-center gap-0.5 mb-2" aria-hidden="true">
                {SWATCH_COLORS.map((c) => (
                  <span key={c} className="h-2 w-6 inline-block" style={{ backgroundColor: c }} />
                ))}
              </div>
              <h1 className="font-mono text-xs font-semibold tracking-widest uppercase text-[var(--ink-primary)]">
                PLATFORM HUB
              </h1>
              <p className="font-mono text-[10px] tracking-wider uppercase text-[var(--ink-muted)] mt-0.5">
                {ROLE_LABELS[user?.role || 'regular'] || 'OPERATOR'}
              </p>
            </div>
            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Fechar menu"
                className="lg:hidden p-1.5 border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {!activeProjectId && (
            <div className="mx-4 mt-4 p-2.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[11px] text-[var(--ink-secondary)]">
              Ative um projeto em <span className="text-[var(--ink-primary)]">01 Projetos</span> para
              liberar conectores e observabilidade.
            </div>
          )}

          {/* Catalog Navigation */}
          <nav className="mt-3 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.disabled}
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 text-left text-xs font-medium transition-colors cursor-pointer relative ${
                    isActive
                      ? 'bg-[var(--bg-inverted)] text-[var(--ink-inverted)]'
                      : item.disabled
                        ? 'opacity-35 cursor-not-allowed text-[var(--ink-muted)]'
                        : 'hover:bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-[11px] tabular-nums opacity-75">{item.code}</span>
                    <Icon size={15} className="flex-shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {isActive && (
                    <span
                      className="w-1.5 h-full absolute right-0 top-0 bg-[var(--hub-webhook)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-3">
          <button
            type="button"
            onClick={() => handleSelect('about')}
            className={`w-full border font-mono text-[11px] uppercase tracking-wider py-2 px-3 flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              currentView === 'about'
                ? 'border-[var(--ink-primary)] bg-[var(--bg-elevated)] text-[var(--ink-primary)]'
                : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Info size={13} />
            <span>Sobre a Plataforma</span>
          </button>
          <div className="min-w-0">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
              OPERADOR
            </div>
            <div className="font-mono text-xs text-[var(--ink-primary)] truncate mt-0.5">
              {user?.email || 'sessão ativa'}
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full border border-[var(--border-strong)] hover:border-[var(--state-danger)] hover:text-[var(--state-danger)] text-[var(--ink-secondary)] font-mono text-[11px] uppercase tracking-wider py-2 px-3 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut size={13} />
            <span>Encerrar Sessão</span>
          </button>
        </div>
      </aside>
    </>
  );
}
