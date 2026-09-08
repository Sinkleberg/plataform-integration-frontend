// src/App.tsx
import { useState, useEffect } from 'react';
import { useAuthStore } from './store/authStore';
import { api } from './api/api';
import { Sidebar } from './components/Sidebar';
import { Projects } from './pages/Projects';
import { Integrations } from './pages/Integrations';
import { MappingBuilder } from './components/MappingBuilder';
import { MasterAdmin } from './pages/MasterAdmin';
import { Home } from './pages/Home';
import { Onboarding } from './pages/Onboarding';
import { Events } from './pages/Events';
import { Jobs } from './pages/Jobs';
import { AuditLogs } from './pages/AuditLogs';
import { Dashboard } from './pages/Dashboard';
import { Sun, Moon } from 'lucide-react';

export default function App() {
  const { token, user, onboardingRequired, setUser } = useAuthStore();
  const [view, setView] = useState<string>('projects');
  
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('theme_preference');
    return saved ? saved === 'dark' : true;
  });

  // Carrega / sincroniza o perfil do usuário autenticado
  useEffect(() => {
    if (!token) return;
    api.get('/api/v1/auth/me')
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

  // Não autenticado → tela de login / OAuth
  if (!token) {
    return <Home darkMode={darkMode} setDarkMode={setDarkMode} />;
  }

  // Autenticado mas onboarding pendente → cria organização primeiro
  if (onboardingRequired) {
    return <Onboarding />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-gray-950 dark:text-gray-100 flex transition-colors duration-200">
      {/* Menu Lateral de Navegação */}
      <Sidebar currentView={view} onNavigate={setView} />
      
      {/* Área do Painel Interno */}
      <main className="flex-1 ml-64 p-8 relative min-h-screen overflow-y-auto bg-slate-50 dark:bg-gray-950">
        
        {/* Barra Flutuante de Ferramentas */}
        <div className="absolute top-6 right-8 z-40 flex items-center gap-3 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 p-1.5 rounded-xl shadow-xs">
          {/* O atalho só aparece se o usuário logado pertencer ao Customer ID 1 (Master Admin) */}
          {user?.role === 'master_admin' && (
            <button 
              onClick={() => setView('admin')}
              className={`text-xs px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                view === 'admin' 
                  ? 'bg-red-600 text-white shadow-xs' 
                  : 'bg-slate-100 dark:bg-gray-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
              }`}
            >
              ⚙ Console Master Admin
            </button>
          )}
          <button 
            onClick={() => setDarkMode(!darkMode)} 
            className="p-1.5 rounded-lg text-slate-500 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-gray-800 cursor-pointer transition-colors"
          >
            {darkMode ? <Sun size={15} className="text-amber-500" /> : <Moon size={15} className="text-blue-500" />}
          </button>
        </div>

        {/* Injeção Dinâmica de Views */}
        <div className="mt-6">
          {view === 'projects' && <Projects />}
          {view === 'integrations' && <Integrations />}
          {view === 'mappings' && <MappingBuilder />}
          {view === 'events' && <Events />}
          {view === 'jobs' && <Jobs />}
          {view === 'audit' && <AuditLogs />}
          {view === 'dashboard' && <Dashboard />}
          
          {/* Renderização da View de Admin protegida por escopo frontend */}
          {view === 'admin' && user?.role === 'master_admin' && <MasterAdmin onNavigate={setView} />}
        </div>
      </main>
    </div>
  );
}