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
  Lock, 
  Sliders, 
  Globe, 
  CheckCircle2, 
  ArrowRight,
  Sparkles,
  Activity,
  Layers,
  RefreshCw,
  DollarSign,
  Shield,
  Terminal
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

  // Estados interativos da landing comercial
  const [activeTab, setActiveTab] = useState<'ingestion' | 'transformation' | 'connectors' | 'retry'>('ingestion');
  const [integrationCount, setIntegrationCount] = useState(8);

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
    setApiStatus({ success: null, msg: 'Conectando ao Gateway...' });
    try {
      await api.get('/up');
      setApiStatus({
        success: true,
        msg: 'Gateway Rails Ativo · SLA 99.99% OK',
      });
    } catch (err: unknown) {
      const apiErr = err as { message?: string };
      setApiStatus({
        success: false,
        msg: `Falha de conexão: ${apiErr.message}`,
      });
    }
  };

  // Cálculos dinâmicos da calculadora de ROI
  const hoursSavedPerMonth = integrationCount * 36;
  const estimatedSavingsBRL = (hoursSavedPerMonth * 160).toLocaleString('pt-BR');

  return (
    <div className={`min-h-screen ${darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'} transition-colors duration-200 font-sans relative overflow-hidden`}>
      {/* Elementos de Brilho Gradiente em Fundo */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 dark:bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 right-10 w-[500px] h-[500px] bg-indigo-600/10 dark:bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-[400px] h-[400px] bg-emerald-600/10 dark:bg-emerald-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Header Superior Responsivo */}
      <header className="border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-slate-950/80 backdrop-blur-xl px-6 md:px-12 py-4 flex justify-between items-center sticky top-0 z-50 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center font-black text-white shadow-md shadow-blue-500/20 text-lg">
            H
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-black text-base tracking-wider uppercase text-slate-900 dark:text-white">
                Hub Integration
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                v2.4 Enterprise
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">iPaaS & Event Gateway Multi-Tenant</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Gateway Operacional · SLA 99.99%</span>
          </div>

          <button
            onClick={testBackend}
            className="flex items-center gap-1.5 text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 px-3.5 py-2 rounded-xl transition-all text-slate-700 dark:text-slate-200 font-medium cursor-pointer shadow-xs active:scale-95"
          >
            <Server size={14} className="text-blue-500 dark:text-blue-400" />
            Status do Gateway
          </button>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-amber-500 hover:text-amber-600 dark:text-amber-400 transition-all hover:scale-105 cursor-pointer"
            title="Alternar Modo Claro / Escuro"
          >
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      {/* Main Grid Section */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 p-6 md:p-12 items-start relative z-10">

        {/* Coluna Esquerda: Apresentação Comercial de Alto Nível */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* Pitch Principal */}
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 px-3.5 py-1.5 rounded-full text-xs font-semibold text-indigo-600 dark:text-indigo-300">
              <Sparkles size={14} className="text-amber-500" /> Plataforma de Integração Corporativa
            </div>

            <h2 className="text-3xl md:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              Orquestre Seus Dados Corporativos com <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500 dark:from-blue-400 dark:via-indigo-300 dark:to-emerald-400 bg-clip-text text-transparent">Desempenho Enterprise</span>.
            </h2>

            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
              Conecte <strong>Salesforce, SAP, Hubspot e sistemas internos</strong> em uma esteira unificada de eventos. O <strong>Hub Integration</strong> automatiza a ingestão, sanitização e o de-para de payloads sem necessidade de infraestrutura adicional.
            </p>
          </div>

          {/* Cards de Métricas e Performance */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="text-2xl font-black text-blue-600 dark:text-blue-400">10M+</div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">Eventos / Dia</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">&lt; 45ms</div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">Latência Média</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">-75%</div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">Custo Dev APIs</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="text-2xl font-black text-amber-600 dark:text-amber-400">99.99%</div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">SLA Uptime</div>
            </div>
          </div>

          {/* Demonstrador Interativo da Arquitetura */}
          <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Terminal size={16} className="text-blue-600 dark:text-blue-400" /> Fluxo de Processamento em Tempo Real
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Simulação live do barramento de transformação e entrega</p>
              </div>

              {/* Tabs */}
              <div className="flex flex-wrap gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
                <button
                  onClick={() => setActiveTab('ingestion')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === 'ingestion' 
                      ? 'bg-blue-600 text-white shadow-xs' 
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Ingestão REST
                </button>
                <button
                  onClick={() => setActiveTab('transformation')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === 'transformation' 
                      ? 'bg-indigo-600 text-white shadow-xs' 
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  De-Para JSONB
                </button>
                <button
                  onClick={() => setActiveTab('connectors')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === 'connectors' 
                      ? 'bg-emerald-600 text-white shadow-xs' 
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Salesforce SOAP/REST
                </button>
                <button
                  onClick={() => setActiveTab('retry')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === 'retry' 
                      ? 'bg-amber-600 text-white shadow-xs' 
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Resiliência
                </button>
              </div>
            </div>

            {/* Conteúdo Dinâmico da Tab (Mantido em Dark Terminal para Excelente Leitura de Código) */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-xs text-slate-300 shadow-inner">
              {activeTab === 'ingestion' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-[11px] border-b border-slate-800/80 pb-2">
                    <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" /> POST /api/v1/events</span>
                    <span className="text-emerald-400 font-bold">202 ACCEPTED</span>
                  </div>
                  <pre className="text-blue-300 overflow-x-auto">
{`{
  "event_type": "lead_conversion",
  "tenant_id": "org_enterprise_99",
  "payload": {
    "name": "Mariana Souza",
    "email": "mariana@empresa.com.br",
    "value": 250000.00
  }
}`}
                  </pre>
                  <div className="text-[11px] text-slate-400 pt-1 flex items-center gap-1.5">
                    <CheckCircle2 size={12} className="text-emerald-400" /> Autenticação JWT por X-API-KEY e validação de schema executadas em 12ms.
                  </div>
                </div>
              )}

              {activeTab === 'transformation' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-[11px] border-b border-slate-800/80 pb-2">
                    <span className="flex items-center gap-2"><Sliders size={13} className="text-indigo-400" /> Engine De-Para Dinâmico</span>
                    <span className="text-indigo-400 font-bold">MAPPER OK</span>
                  </div>
                  <pre className="text-indigo-300 overflow-x-auto">
{`// Regras de Mapeamento Executadas
payload.name  => sObject.LastName ("Mariana Souza")
payload.email => sObject.Company_Email__c ("mariana@empresa.com.br")
payload.value => sObject.AnnualRevenue (250000.00)`}
                  </pre>
                  <div className="text-[11px] text-slate-400 pt-1 flex items-center gap-1.5">
                    <CheckCircle2 size={12} className="text-indigo-400" /> Conversão automatizada de tipos e sanitização de dados.
                  </div>
                </div>
              )}

              {activeTab === 'connectors' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-[11px] border-b border-slate-800/80 pb-2">
                    <span className="flex items-center gap-2"><Globe size={13} className="text-emerald-400" /> Conector Salesforce SOAP / OAuth2</span>
                    <span className="text-emerald-400 font-bold">HANDSHAKE OK</span>
                  </div>
                  <pre className="text-emerald-300 overflow-x-auto">
{`// Autenticação Direta Salesforce (User + Password + Token)
SalesforceConnector.deliver!(sobject: "Lead")
=> "Salesforce Response: HTTP 201 Created (ID: 00Q8000000abcXYZ)"`}
                  </pre>
                  <div className="text-[11px] text-slate-400 pt-1 flex items-center gap-1.5">
                    <CheckCircle2 size={12} className="text-emerald-400" /> Suporte completo a login direto simples e OAuth2 Web Flow.
                  </div>
                </div>
              )}

              {activeTab === 'retry' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-[11px] border-b border-slate-800/80 pb-2">
                    <span className="flex items-center gap-2"><RefreshCw size={13} className="text-amber-400" /> Motor de Retentativa (Retry Engine)</span>
                    <span className="text-amber-400 font-bold">RECOVERED</span>
                  </div>
                  <pre className="text-amber-300 overflow-x-auto">
{`[Worker Retry] Instabilidade detectada no destino (HTTP 503)
=> Aplicado Backoff Exponencial com Jitter
=> Job executado com sucesso na tentativa #2 (Event ID: evt_7781)`}
                  </pre>
                  <div className="text-[11px] text-slate-400 pt-1 flex items-center gap-1.5">
                    <CheckCircle2 size={12} className="text-amber-400" /> Garante a entrega exata de cada mensagem com logs de auditoria.
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Calculadora de ROI */}
          <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <DollarSign size={16} className="text-emerald-600 dark:text-emerald-400" /> Simulador de Retorno de Investimento (ROI)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Estime a economia em horas de desenvolvimento de software</p>
              </div>
              <span className="text-xs font-bold px-3 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full border border-emerald-500/20">
                Economia Calculada
              </span>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                <span>Número de Conexões Integradas:</span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400">{integrationCount} Integrações Corporativas</span>
              </div>
              <input
                type="range"
                min="2"
                max="30"
                value={integrationCount}
                onChange={(e) => setIntegrationCount(Number(e.target.value))}
                className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />

              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">Horas Dev Salvas / Mês</span>
                  <span className="text-xl font-black text-slate-900 dark:text-white">{hoursSavedPerMonth} Horas</span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">Redução Estimada de Custo</span>
                  <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">R$ {estimatedSavingsBRL} / mês</span>
                </div>
              </div>
            </div>
          </div>

          {/* Compliance & Segurança */}
          <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <Shield size={16} className="text-blue-500" /> Arquitetura SOC2 Type II
            </div>
            <div className="flex items-center gap-2">
              <Lock size={16} className="text-indigo-500" /> Conforme LGPD & GDPR
            </div>
            <div className="flex items-center gap-2">
              <Layers size={16} className="text-emerald-500" /> Isolamento Multi-Tenant Estrito
            </div>
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-amber-500" /> Trilha de Auditoria em Tempo Real
            </div>
          </div>

        </div>

        {/* Coluna Direita: Form de Autenticação */}
        <div className="lg:col-span-5">
          <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-xl backdrop-blur-2xl sticky top-24 space-y-6">
            
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/20 mx-auto">
                <ShieldCheck size={24} />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Console de Operação</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Acesse o portal de gestão multitenant da sua organização</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4" autoComplete="off">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  E-mail Corporativo
                </label>
                <input
                  type="email"
                  required
                  autoComplete="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all shadow-inner"
                  placeholder="nome@empresa.com"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Senha de Acesso
                </label>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all shadow-inner"
                  placeholder="••••••••"
                />
              </div>

              {loginError && (
                <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl p-3">
                  <AlertCircle size={16} className="flex-shrink-0" />
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-500 hover:from-blue-500 hover:to-indigo-400 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold p-3.5 rounded-xl text-sm shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                {loginLoading ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" /> Autenticando...
                  </>
                ) : (
                  <>
                    Autenticar no Dashboard <ArrowRight size={16} />
                  </>
                )}
              </button>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                </div>
                <div className="relative flex justify-center text-[11px] uppercase tracking-wider font-semibold">
                  <span className="bg-white dark:bg-slate-900 px-3 text-slate-400">Ou acesse via Single Sign-On</span>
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
                  className="flex items-center justify-center gap-2 bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold p-3 rounded-xl text-xs transition-all border border-slate-200 dark:border-slate-800 cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                  </svg>
                  Google SSO
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
                    const cleanUrl = baseUrl.replace(/\/+api\/+v1\/?$/i, '').replace(/\/+$/, '');
                    window.location.href = `${cleanUrl}/api/v1/auth/github`;
                  }}
                  className="flex items-center justify-center gap-2 bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold p-3 rounded-xl text-xs transition-all border border-slate-200 dark:border-slate-800 cursor-pointer"
                >
                  <svg className="w-4 h-4 fill-current text-slate-800 dark:text-white" viewBox="0 0 24 24">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
                  </svg>
                  GitHub SSO
                </button>
              </div>
            </form>

            {apiStatus.msg && (
              <div
                className={`p-3.5 rounded-xl text-xs border transition-all flex items-center gap-3 ${
                  apiStatus.success
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-400'
                    : apiStatus.success === false
                    ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800/80 text-red-700 dark:text-red-400'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full block flex-shrink-0 ${
                    apiStatus.success
                      ? 'bg-emerald-500 animate-pulse'
                      : apiStatus.success === false
                      ? 'bg-red-500'
                      : 'bg-blue-500 animate-spin'
                  }`}
                />
                <div className="truncate">
                  <strong>Gateway:</strong> {apiStatus.msg}
                </div>
              </div>
            )}

            <div className="pt-2 text-center text-[11px] text-slate-400 dark:text-slate-500 border-t border-slate-200 dark:border-slate-800/80">
              Protegido por Criptografia AES-256-GCM · Multi-Tenant Isolation
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}