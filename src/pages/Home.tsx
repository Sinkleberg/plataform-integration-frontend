// src/pages/Home.tsx
import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { api } from '@/api/api';
import { 
  ShieldCheck, 
  Sun, 
  Moon, 
  Server, 
  AlertCircle, 
  Zap, 
  Lock, 
  Sliders, 
  Globe, 
  CheckCircle2, 
  Cpu
} from 'lucide-react';

interface HomeProps {
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

export function Home({ darkMode, setDarkMode }: HomeProps) {
  const { setAuth, setUser } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const onboardingRequired = params.get('onboarding_required') === 'true';

    if (token) {
      setAuth(
        token,
        { id: 0, email: '', role: 'regular' },
        onboardingRequired,
      );
      window.history.replaceState({}, document.title, window.location.pathname);

      // Carrega o perfil real do usuário via API
      api.get('/api/v1/auth/me')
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

  const [apiStatus, setApiStatus] = useState<{ success: boolean | null; msg: string }>({
    success: null,
    msg: '',
  });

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
      const message = apiErr.response?.data?.error || apiErr.message || 'Falha ao autenticar. Tente novamente.';
      setLoginError(message);
    } finally {
      setLoginLoading(false);
    }
  };

  const testBackend = async () => {
    setApiStatus({ success: null, msg: 'Conectando...' });
    try {
      await api.get('/up');
      setApiStatus({
        success: true,
        msg: 'Conexão estabelecida. O Gateway Rails está respondendo normalmente.',
      });
    } catch (err: unknown) {
      const apiErr = err as { message?: string };
      setApiStatus({
        success: false,
        msg: `Não foi possível conectar: ${apiErr.message}`,
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-gray-950 dark:text-gray-100 transition-colors duration-200">
      {/* Header */}
      <header className="border-b border-slate-200 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md px-8 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white shadow-xs">
            H
          </div>
          <div>
            <h1 className="font-extrabold text-sm tracking-wide uppercase">Hub Integration</h1>
            <p className="text-[10px] text-slate-500 dark:text-gray-400 font-mono">Enterprise Integration Gateway</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={testBackend}
            className="flex items-center gap-1.5 text-xs bg-slate-100 hover:bg-slate-200 dark:bg-gray-900 dark:hover:bg-gray-800 border border-slate-200 dark:border-gray-700 px-3 py-1.5 rounded-lg transition-all text-slate-700 dark:text-gray-300 font-medium cursor-pointer"
          >
            <Server size={14} className="text-blue-500" />
            Status do Gateway
          </button>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 bg-slate-100 dark:bg-gray-900 border border-slate-200 dark:border-gray-700 rounded-lg text-amber-500 dark:text-blue-400 transition-all hover:scale-105 cursor-pointer"
            title="Alternar Tema"
          >
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      {/* Grid Principal */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 md:p-12">

        {/* Apresentação Comercial & Visão da Solução */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* Hero Commercial Pitch */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-8 rounded-3xl shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold mb-4 text-blue-100 border border-white/20">
              <Zap size={14} className="text-amber-300" /> Plataforma Enterprise de Orquestração de Dados
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-3 leading-tight">
              Conecte seus Sistemas Corporativos em Minutos, Não em Meses.
            </h2>
            <p className="text-blue-100 text-sm leading-relaxed mb-6">
              Elimine o caos das integrações ponto a ponto. O <strong>Hub Integration</strong> é a solução iPaaS que unifica a ingestão de eventos, transforma dados em tempo real e entrega em CRM/ERPs com observabilidade total e segurança criptográfica.
            </p>

            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/20 text-center">
              <div>
                <span className="block text-xl font-bold text-white">80%</span>
                <span className="text-[11px] text-blue-200">Redução em Setup</span>
              </div>
              <div>
                <span className="block text-xl font-bold text-white">AES-256</span>
                <span className="text-[11px] text-blue-200">Criptografia Bancária</span>
              </div>
              <div>
                <span className="block text-xl font-bold text-white">99.99%</span>
                <span className="text-[11px] text-blue-200">Disponibilidade</span>
              </div>
            </div>
          </div>

          {/* O Problema vs A Solução */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-slate-200 dark:border-gray-800 shadow-xs space-y-3">
              <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-950/50 flex items-center justify-center text-red-600 dark:text-red-400 font-bold text-sm">
                ✕
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">O Desafio Corporativo</h3>
              <ul className="space-y-2 text-xs text-slate-500 dark:text-gray-400">
                <li className="flex items-start gap-1.5">
                  <span className="text-red-500 font-bold">•</span> Silos de dados entre Salesforce, SAP e sistemas legados.
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-red-500 font-bold">•</span> Falhas silenciosas de integração sem logs centralizados.
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-red-500 font-bold">•</span> Complexidade e risco de segurança na gestão de OAuth2 e SOAP.
                </li>
              </ul>
            </div>

            <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-slate-200 dark:border-gray-800 shadow-xs space-y-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                ✓
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">A Solução Hub Integration</h3>
              <ul className="space-y-2 text-xs text-slate-500 dark:text-gray-400">
                <li className="flex items-start gap-1.5 text-slate-700 dark:text-gray-300">
                  <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0 mt-0.5" /> Barramento de eventos unificado com ingestão Webhook/REST.
                </li>
                <li className="flex items-start gap-1.5 text-slate-700 dark:text-gray-300">
                  <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0 mt-0.5" /> Esteira de reenvio automático (Retry Engine) com auditoria.
                </li>
                <li className="flex items-start gap-1.5 text-slate-700 dark:text-gray-300">
                  <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0 mt-0.5" /> Suporte a OAuth2 Web Flow e Autenticação Direta sem fricção.
                </li>
              </ul>
            </div>
          </div>

          {/* Funcionalidades Chave / Pilares da Solução */}
          <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-slate-200 dark:border-gray-800 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-gray-500">
              Pilares da Arquitetura Enterprise
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 dark:bg-gray-950/60 rounded-xl border border-slate-200/80 dark:border-gray-800 space-y-1.5">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold text-xs">
                  <Sliders size={16} /> Mapeamento De-Para Dinâmico
                </div>
                <p className="text-xs text-slate-500 dark:text-gray-400">
                  Crie schemas de transformação sem código. Formatação automática de datas, maiúsculas e tipos numéricos.
                </p>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-gray-950/60 rounded-xl border border-slate-200/80 dark:border-gray-800 space-y-1.5">
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                  <Lock size={16} /> Isolamento Multi-Tenant & RBAC
                </div>
                <p className="text-xs text-slate-500 dark:text-gray-400">
                  Segurança por organização com permissões estritas para Administradores de Cliente e Operadores.
                </p>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-gray-950/60 rounded-xl border border-slate-200/80 dark:border-gray-800 space-y-1.5">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                  <Globe size={16} /> Conectores Salesforce & SAP
                </div>
                <p className="text-xs text-slate-500 dark:text-gray-400">
                  Conexão simplificada com Salesforce (REST/SOAP) e SAP Gateway (OData/RFC) prontas para produção.
                </p>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-gray-950/60 rounded-xl border border-slate-200/80 dark:border-gray-800 space-y-1.5">
                <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-bold text-xs">
                  <Cpu size={16} /> Telemetria & Logs Imutáveis
                </div>
                <p className="text-xs text-slate-500 dark:text-gray-400">
                  Monitoramento em tempo real de cada evento ingerido, tempo de latência e histórico de auditoria.
                </p>
              </div>
            </div>
          </div>

          {apiStatus.msg && (
            <div
              className={`p-4 rounded-xl text-xs border transition-all flex items-center gap-3 ${
                apiStatus.success
                  ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-950/20 dark:border-green-900 dark:text-green-400'
                  : apiStatus.success === false
                  ? 'bg-red-50 border-red-200 text-red-800 dark:bg-red-950/20 dark:border-red-900 dark:text-red-400'
                  : 'bg-slate-100 border-slate-200 text-slate-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full block flex-shrink-0 ${
                  apiStatus.success
                    ? 'bg-green-500 animate-pulse'
                    : apiStatus.success === false
                    ? 'bg-red-500'
                    : 'bg-slate-400 animate-spin'
                }`}
              />
              <div>
                <strong>Status do Gateway:</strong> {apiStatus.msg}
              </div>
            </div>
          )}
        </div>

        {/* Formulário de Login */}
        <div className="lg:col-span-5">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-slate-200 dark:border-gray-800 shadow-xl overflow-hidden sticky top-24">
            <div className="p-8">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="text-center mb-6">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Console de Operação</h3>
                  <p className="text-xs text-slate-400 mt-1">Acesse a plataforma com suas credenciais</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">
                    E-mail Corporativo
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-gray-950 border border-slate-200 dark:border-gray-800 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 transition-all"
                    placeholder="nome@empresa.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">
                    Senha de Acesso
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-gray-950 border border-slate-200 dark:border-gray-800 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 transition-all"
                    placeholder="••••••••"
                  />
                </div>

                {loginError && (
                  <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-lg p-3">
                    <AlertCircle size={14} className="flex-shrink-0" />
                    {loginError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold p-3 rounded-lg text-sm shadow-md transition-all flex items-center justify-center gap-2 mt-4 cursor-pointer"
                >
                  <ShieldCheck size={16} />
                  {loginLoading ? 'Autenticando...' : 'Autenticar e Entrar no Dashboard'}
                </button>

                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200 dark:border-gray-800" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white dark:bg-gray-900 px-2 text-slate-400">Ou entre com SSO</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
                      const cleanUrl = baseUrl.replace(/\/+api\/+v1\/?$/i, '').replace(/\/+$/, '');
                      window.location.href = `${cleanUrl}/api/v1/auth/google_oauth2`;
                    }}
                    className="flex items-center justify-center gap-2 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 dark:hover:bg-gray-700 text-slate-700 dark:text-gray-200 font-semibold p-2.5 rounded-lg text-xs transition-all border border-slate-200 dark:border-gray-700 cursor-pointer"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    Google Workspace
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
                      const cleanUrl = baseUrl.replace(/\/+api\/+v1\/?$/i, '').replace(/\/+$/, '');
                      window.location.href = `${cleanUrl}/api/v1/auth/github`;
                    }}
                    className="flex items-center justify-center gap-2 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 dark:hover:bg-gray-700 text-slate-700 dark:text-gray-200 font-semibold p-2.5 rounded-lg text-xs transition-all border border-slate-200 dark:border-gray-700 cursor-pointer"
                  >
                    <svg className="w-4 h-4 fill-current text-slate-900 dark:text-white" viewBox="0 0 24 24">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
                    </svg>
                    GitHub
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}