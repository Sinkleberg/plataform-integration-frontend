// src/components/Sidebar.tsx
import { LayoutDashboard, Radio, GitFork, Activity, ListOrdered, ShieldAlert, RefreshCw } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

export function Sidebar({ currentView, onNavigate }: SidebarProps) {
  const { activeProjectId, logout, user } = useAuthStore();
  
  const menuItems = [
    { id: 'projects', label: 'Projetos & API Keys', icon: LayoutDashboard, phase: 'Fase 1' },
    { id: 'integrations', label: 'Conexões de Saída', icon: Radio, phase: 'Fase 1', disabled: !activeProjectId },
    { id: 'mappings', label: 'Builder de Mapeamentos', icon: GitFork, phase: 'Fase 1', disabled: !activeProjectId },
    { id: 'events', label: 'Mesa de Eventos', icon: Activity, phase: 'Fase 2', disabled: !activeProjectId },
    { id: 'jobs', label: 'Fila de Despachos (Jobs)', icon: ListOrdered, phase: 'Fase 2', disabled: !activeProjectId },
    { id: 'audit', label: 'Logs de Auditoria', icon: ShieldAlert, phase: 'Fase 2', disabled: !activeProjectId },
    { id: 'dashboard', label: 'Dashboard & Métricas', icon: RefreshCw, phase: 'Fase 3', disabled: !activeProjectId },
  ];

  return (
    <div className="w-64 h-screen bg-white dark:bg-gray-950 border-r border-slate-200 dark:border-gray-800 text-slate-700 dark:text-gray-300 flex flex-col justify-between fixed left-0 top-0 transition-colors duration-200 z-40">
      <div className="p-5">
        <div className="flex items-center gap-2 mb-6 border-b border-slate-200 dark:border-gray-800 pb-4">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white">H</div>
          <div>
            <h1 className="font-bold text-slate-900 dark:text-white text-sm tracking-wide">Hub Integration</h1>
            <p className="text-xs text-slate-400 dark:text-gray-500">
              {user?.role === 'master_admin' ? '⚙ Master Admin' : user?.role === 'admin_customer' ? '🏢 Admin' : 'Operador'}
            </p>
          </div>
        </div>
        <nav className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                disabled={item.disabled}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between p-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                  isActive 
                    ? 'bg-blue-600 text-white shadow-xs' 
                    : item.disabled 
                      ? 'opacity-30 cursor-not-allowed' 
                      : 'hover:bg-slate-100 dark:hover:bg-gray-900 text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon size={18} />
                  <span>{item.label}</span>
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${isActive ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-gray-900 text-slate-400 dark:text-gray-500'}`}>
                  {item.phase}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
      <div className="p-4 border-t border-slate-200 dark:border-gray-800 bg-slate-50/50 dark:bg-gray-950/50 flex flex-col gap-2">
        <div className="text-xs text-slate-500 dark:text-gray-400 truncate">Logado como: <span className="text-slate-900 dark:text-white font-medium">{user?.email}</span></div>
        <button onClick={logout} className="w-full bg-slate-200 hover:bg-red-500 dark:bg-gray-900 dark:hover:bg-red-950 text-slate-700 dark:text-gray-400 hover:text-white dark:hover:text-red-400 text-xs py-2 rounded font-medium transition-colors cursor-pointer">
          Encerrar Sessão (Sign Out)
        </button>
      </div>
    </div>
  );
}