// src/pages/Home.tsx
import React, { useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { api } from '@/api/api';
import { BookOpen, ShieldCheck, Database, Key, Sun, Moon, Server, AlertCircle } from 'lucide-react';

interface HomeProps {
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

export function Home({ darkMode, setDarkMode }: HomeProps) {
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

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

      // Token JWT lido do header Authorization ou do body da resposta
      const authHeader = response.headers['authorization'] ?? response.headers['Authorization'];
      const token = authHeader?.replace('Bearer ', '') || response.data?.token;

      // Decisão 5A: guard clause — evita guardar sessão inválida e loop de redirect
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
            <p className="text-[10px] text-slate-500 dark:text-gray-400 font-mono">Fase 1 Core Gateway</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={testBackend}
            className="flex items-center gap-1.5 text-xs bg-slate-100 hover:bg-slate-200 dark:bg-gray-900 dark:hover:bg-gray-800 border border-slate-200 dark:border-gray-700 px-3 py-1.5 rounded-lg transition-all text-slate-700 dark:text-gray-300 font-medium cursor-pointer"
          >
            <Server size={14} className="text-blue-500" />
            Ping Backend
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

      {/* Conteúdo */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 md:p-12">

        {/* Documentação */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-slate-200 dark:border-gray-800 shadow-xs">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-blue-600 dark:text-blue-400">
              <BookOpen size={20} /> Documentação Técnica da Plataforma
            </h2>
            <p className="text-sm text-slate-600 dark:text-gray-300 leading-relaxed">
              O <strong>Hub Integration</strong> centraliza contratos corporativos de ingestão de dados em lote ou
              streaming estruturado. Ele expõe uma camada unificada que processa payloads dinâmicos de parceiros,
              valida o contrato via JSONB estruturado e encaminha para barramentos empresariais de saída.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-gray-900/50 p-5 rounded-xl border border-slate-200 dark:border-gray-800/80">
              <h3 className="text-sm font-bold flex items-center gap-2 mb-2 text-slate-800 dark:text-gray-200">
                <Key size={16} className="text-indigo-500" /> Autenticação Multitenant
              </h3>
              <p className="text-xs text-slate-500 dark:text-gray-400 leading-normal">
                Headers obrigatórios por requisição:{' '}
                <code className="bg-slate-100 dark:bg-gray-800 p-0.5 rounded px-1">
                  Authorization: Bearer [JWT]
                </code>{' '}
                e isolamento lógico via{' '}
                <code className="bg-slate-100 dark:bg-gray-800 p-0.5 rounded px-1">X-Tenant-ID</code>.
              </p>
            </div>

            <div className="bg-white dark:bg-gray-900/50 p-5 rounded-xl border border-slate-200 dark:border-gray-800/80">
              <h3 className="text-sm font-bold flex items-center gap-2 mb-2 text-slate-800 dark:text-gray-200">
                <Database size={16} className="text-emerald-500" /> Ingestão de Dados JSONB
              </h3>
              <p className="text-xs text-slate-500 dark:text-gray-400 leading-normal">
                Mapeamentos são convertidos em esquemas rígidos no PostgreSQL. Transformações como formatação de
                data, maiúsculas e minúsculas ocorrem em memória na esteira.
              </p>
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
                <strong>Status do Backend:</strong> {apiStatus.msg}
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
                  <p className="text-xs text-slate-400 mt-1">Insira suas credenciais corporativas</p>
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

                {/* Erro inline — substitui o alert() e o mock de fallback */}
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
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}