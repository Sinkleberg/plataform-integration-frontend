// src/pages/MasterAdmin.tsx
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/api/api';
import { 
  Activity, 
  BarChart3, 
  Database, 
  ShieldAlert, 
  CreditCard, 
  ArrowLeft, 
  CheckCircle, 
  AlertCircle, 
  FileText, 
  Settings, 
  Building2, 
  UserPlus, 
  Users, 
  Plus, 
  Loader2, 
  RefreshCw 
} from 'lucide-react';

interface MasterAdminProps {
  onNavigate: (view: string) => void;
}

interface Customer {
  id: number;
  name: string;
  slug: string;
  status: string;
  projects_count?: number;
  users_count?: number;
  created_at: string;
}

interface PlatformUser {
  id: number;
  email: string;
  role: string;
  customer_id: number;
  customer_name?: string;
  created_at: string;
}

interface Invoice {
  id: string;
  date: string;
  amount: number;
  status: 'paid' | 'pending' | 'overdue';
}

export function MasterAdmin({ onNavigate }: MasterAdminProps) {
  const [activeTab, setActiveTab] = useState<'customers' | 'users' | 'metrics' | 'billing'>('customers');

  // Estados de dados reais
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [usersList, setUsersList] = useState<PlatformUser[]>([]);
  const [totalEventsCount, setTotalEventsCount] = useState(0);
  const [successEventsRate, setSuccessEventsRate] = useState(100);
  const [totalProjectsCount, setTotalProjectsCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modais de Criação
  const [showCreateCustomerModal, setShowCreateCustomerModal] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [creatingCustomer, setCreatingCustomer] = useState(false);

  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRoleId, setNewUserRoleId] = useState('regular');
  const [newUserCustomerId, setNewUserCustomerId] = useState<number | ''>('');
  const [creatingUser, setCreatingUser] = useState(false);

  // Estados de Billing
  const [billingProvider, setBillingProvider] = useState<'stripe' | 'mercadopago'>('stripe');
  const [providerConnected, setProviderConnected] = useState<boolean>(false);
  const [selectedTier, setSelectedTier] = useState<'startup' | 'enterprise'>('startup');
  const [loadingAction, setLoadingAction] = useState<boolean>(false);

  // Carrega todos os dados do Master Admin
  const fetchMasterAdminData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setApiError(null);
    try {
      // 1. Busca Customers/Tenants
      const resCustomers = await api.get('/api/v1/customers');
      const rawCustomers = Array.isArray(resCustomers.data) ? resCustomers.data : (resCustomers.data?.data || []);
      setCustomers(rawCustomers);

      // 2. Busca Usuários
      const resUsers = await api.get('/api/v1/users');
      const rawUsers = Array.isArray(resUsers.data) ? resUsers.data : (resUsers.data?.data || []);
      setUsersList(rawUsers);

      // 3. Busca Métricas de Ingestão (Projetos & Eventos)
      const resProjects = await api.get('/api/v1/projects');
      const rawProjects = Array.isArray(resProjects.data) ? resProjects.data : (resProjects.data?.data || []);
      setTotalProjectsCount(rawProjects.length);

      const resEvents = await api.get('/api/v1/events');
      const rawEvents = Array.isArray(resEvents.data) ? resEvents.data : (resEvents.data?.data || []);
      setTotalEventsCount(rawEvents.length);
      if (rawEvents.length > 0) {
        const successes = rawEvents.filter((e: { status: string }) => e.status === 'SUCCESS').length;
        setSuccessEventsRate(Math.round((successes / rawEvents.length) * 100));
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setApiError(apiErr.response?.data?.error || apiErr.message || 'Falha ao carregar dados do console master.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMasterAdminData();
  }, [fetchMasterAdminData]);

  // Criação Real de Tenant
  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerName.trim()) return;
    setCreatingCustomer(true);
    setApiError(null);
    try {
      await api.post('/api/v1/customers', {
        customer: { name: newCustomerName }
      });
      setSuccessMessage(`Tenant "${newCustomerName}" criado com sucesso!`);
      setNewCustomerName('');
      setShowCreateCustomerModal(false);
      fetchMasterAdminData(true);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string; messages?: string[] } } };
      setApiError(apiErr.response?.data?.error || apiErr.response?.data?.messages?.join(', ') || 'Erro ao criar tenant.');
    } finally {
      setCreatingCustomer(false);
    }
  };

  // Criação Real de Usuário
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserEmail || !newUserPassword || !newUserCustomerId) return;
    setCreatingUser(true);
    setApiError(null);
    try {
      await api.post('/api/v1/users', {
        user: {
          email: newUserEmail,
          password: newUserPassword,
          role: newUserRoleId,
          customer_id: newUserCustomerId
        }
      });
      setSuccessMessage(`Usuário "${newUserEmail}" provisionado com sucesso!`);
      setNewUserEmail('');
      setNewUserPassword('');
      setShowCreateUserModal(false);
      fetchMasterAdminData(true);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string; messages?: string[] } } };
      setApiError(apiErr.response?.data?.error || apiErr.response?.data?.messages?.join(', ') || 'Erro ao provisionar usuário.');
    } finally {
      setCreatingUser(false);
    }
  };

  // Simulação / Ação de Billing
  const handleConnectProvider = async (): Promise<void> => {
    setLoadingAction(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    setProviderConnected(!providerConnected);
    setLoadingAction(false);
  };

  // Faturas calculadas
  const ratePerCall = 0.002;
  const calculatedCost = totalEventsCount * ratePerCall;
  const mockInvoices: Invoice[] = [
    { id: 'INV-2026-089', date: '10/07/2026', amount: calculatedCost, status: 'pending' },
    { id: 'INV-2026-054', date: '10/06/2026', amount: 145.20, status: 'paid' },
    { id: 'INV-2026-012', date: '10/05/2026', amount: 92.15, status: 'paid' },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in text-slate-900 dark:text-white">
      
      {/* Cabeçalho do Console Admin Alinhado */}
      <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-slate-200 dark:border-gray-800/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
              <ShieldAlert size={12} /> Master Admin Core
            </span>
            <span className="text-xs text-slate-400 font-mono">Platform Governance v2.4</span>
          </div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Painel de Governança Master Admin
          </h2>
          <p className="text-xs text-slate-500 dark:text-gray-400">
            Provisione organizações, gerencie acessos de usuários e monitore cotas de tráfego corporativo.
          </p>
        </div>

        <div className="flex items-center gap-3 self-stretch md:self-auto justify-end">
          <button
            onClick={() => { setRefreshing(true); fetchMasterAdminData(true); }}
            disabled={loading || refreshing}
            className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-slate-700 dark:text-gray-200 text-xs font-bold px-3 py-2.5 rounded-xl border border-slate-200 dark:border-gray-700 transition-colors cursor-pointer"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            Atualizar Dados
          </button>

          <button 
            onClick={() => onNavigate('projects')}
            className="flex items-center gap-2 text-xs font-bold px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} /> Voltar ao Hub de Projetos
          </button>
        </div>
      </div>

      {/* Mensagens Globais de Feedback */}
      {successMessage && (
        <div className="p-4 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900 rounded-xl text-green-700 dark:text-green-400 text-xs flex items-center gap-2 font-medium">
          <CheckCircle size={16} /> {successMessage}
        </div>
      )}

      {apiError && (
        <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl text-red-600 dark:text-red-400 text-xs flex items-center gap-2 font-medium">
          <AlertCircle size={16} /> {apiError}
        </div>
      )}

      {/* KPIs Globais em Tempo Real */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-slate-200 dark:border-gray-800 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Organizações (Tenants)</p>
            <h3 className="text-2xl font-black mt-1 text-slate-800 dark:text-white">{customers.length}</h3>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-lg"><Building2 size={20} /></div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-slate-200 dark:border-gray-800 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Usuários Ativos</p>
            <h3 className="text-2xl font-black mt-1 text-slate-800 dark:text-white">{usersList.length}</h3>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-lg"><Users size={20} /></div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-slate-200 dark:border-gray-800 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Projetos Ativos</p>
            <h3 className="text-2xl font-black mt-1 text-indigo-600 dark:text-indigo-400">{totalProjectsCount}</h3>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-lg"><Database size={20} /></div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-slate-200 dark:border-gray-800 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Taxa de Sucesso Ingestão</p>
            <h3 className="text-2xl font-black mt-1 text-emerald-600 dark:text-emerald-400">{successEventsRate}%</h3>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 rounded-lg"><Activity size={20} /></div>
        </div>
      </div>

      {/* Navegação por Abas */}
      <div className="flex border-b border-slate-200 dark:border-gray-800 overflow-x-auto">
        <button 
          onClick={() => setActiveTab('customers')}
          className={`px-5 py-3 text-xs font-bold border-b-2 cursor-pointer transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'customers' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-gray-200'}`}
        >
          <Building2 size={15} /> Gestão de Tenants ({customers.length})
        </button>
        <button 
          onClick={() => setActiveTab('users')}
          className={`px-5 py-3 text-xs font-bold border-b-2 cursor-pointer transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'users' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-gray-200'}`}
        >
          <Users size={15} /> Usuários da Plataforma ({usersList.length})
        </button>
        <button 
          onClick={() => setActiveTab('metrics')}
          className={`px-5 py-3 text-xs font-bold border-b-2 cursor-pointer transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'metrics' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-gray-200'}`}
        >
          <BarChart3 size={15} /> Consumo & Telemetria
        </button>
        <button 
          onClick={() => setActiveTab('billing')}
          className={`px-5 py-3 text-xs font-bold border-b-2 cursor-pointer transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'billing' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-gray-200'}`}
        >
          <CreditCard size={15} /> Faturamento & Billing
        </button>
      </div>

      {/* Conteúdo Carregando */}
      {loading && customers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 dark:text-gray-500 gap-2">
          <Loader2 size={32} className="animate-spin text-blue-600" />
          <span className="text-sm font-medium">Carregando módulo administrativo master...</span>
        </div>
      ) : (
        <>
          {/* ABA 1: TENANTS / CUSTOMERS */}
          {activeTab === 'customers' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center bg-white dark:bg-gray-900 p-4 rounded-xl border border-slate-200 dark:border-gray-800 shadow-xs">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-base">Organizações Cadastradas</h3>
                  <p className="text-xs text-slate-400">Ambientes multi-tenant com isolamento lógico de projetos e eventos.</p>
                </div>
                <button
                  onClick={() => setShowCreateCustomerModal(true)}
                  className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl cursor-pointer transition-colors shadow-xs"
                >
                  <Plus size={14} /> Novo Tenant / Organização
                </button>
              </div>

              {/* Tabela de Customers */}
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-gray-800/40 text-slate-500 dark:text-gray-400 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200 dark:border-gray-800">
                        <th className="py-3 px-4">ID</th>
                        <th className="py-3 px-4">Nome da Organização</th>
                        <th className="py-3 px-4">Slug Identificador</th>
                        <th className="py-3 px-4">Projetos</th>
                        <th className="py-3 px-4">Usuários</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Criado em</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-gray-800/50">
                      {customers.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-gray-800/20 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-400">#{c.id}</td>
                          <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-gray-100">{c.name}</td>
                          <td className="py-3.5 px-4 font-mono text-blue-600 dark:text-blue-400">{c.slug}</td>
                          <td className="py-3.5 px-4 font-bold text-slate-700 dark:text-gray-300">{c.projects_count ?? 0}</td>
                          <td className="py-3.5 px-4 font-bold text-slate-700 dark:text-gray-300">{c.users_count ?? 0}</td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400 border border-green-200 dark:border-green-900/40">
                              <CheckCircle size={10} /> {c.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-400">{new Date(c.created_at).toLocaleDateString('pt-BR')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ABA 2: USUÁRIOS DA PLATAFORMA */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center bg-white dark:bg-gray-900 p-4 rounded-xl border border-slate-200 dark:border-gray-800 shadow-xs">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-base">Controle de Usuários & Roles</h3>
                  <p className="text-xs text-slate-400">Provisionamento de operadores e administradores por tenant.</p>
                </div>
                <button
                  onClick={() => setShowCreateUserModal(true)}
                  className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl cursor-pointer transition-colors shadow-xs"
                >
                  <UserPlus size={14} /> Provisionar Usuário
                </button>
              </div>

              {/* Tabela de Usuários */}
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-gray-800/40 text-slate-500 dark:text-gray-400 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200 dark:border-gray-800">
                        <th className="py-3 px-4">ID</th>
                        <th className="py-3 px-4">E-mail</th>
                        <th className="py-3 px-4">Nível de Acesso (Role)</th>
                        <th className="py-3 px-4">Organização Pertencente</th>
                        <th className="py-3 px-4">Criado em</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-gray-800/50">
                      {usersList.map((u) => (
                        <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-gray-800/20 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-400">#{u.id}</td>
                          <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-gray-100">{u.email}</td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              u.role === 'master_admin' 
                                ? 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/40' 
                                : u.role === 'admin_customer'
                                  ? 'bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/40'
                                  : 'bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300'
                            }`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-gray-300">
                            {u.customer_name || `Tenant #${u.customer_id}`}
                          </td>
                          <td className="py-3.5 px-4 text-slate-400">{new Date(u.created_at).toLocaleDateString('pt-BR')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ABA 3: TELEMETRIA & INFRAESTRUTURA */}
          {activeTab === 'metrics' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Card Quotas */}
              <div className="lg:col-span-2 bg-white dark:bg-gray-900 p-6 rounded-xl border border-slate-200 dark:border-gray-800 space-y-6">
                <h3 className="text-base font-bold flex items-center gap-2"><Database size={18} className="text-blue-500" /> Volume Global de Transmissão de Payloads</h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-500">Volumetria Total Processada</span>
                    <span>{totalEventsCount.toLocaleString()} / 100,000 requisições do plano global</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-gray-800 h-3.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-blue-600 h-full rounded-full transition-all duration-500" 
                      style={{ width: `${Math.min(100, (totalEventsCount / 100000) * 100)}%` }} 
                    />
                  </div>
                  <p className="text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-1 font-semibold">
                    <AlertCircle size={12} /> Monitoramento ativo de gargalos em conectores externos (Salesforce / SAP / Webhooks).
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-200/50 dark:border-gray-800/50 grid grid-cols-3 gap-4 text-center">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Entregabilidade</span>
                    <p className="text-lg font-bold text-green-600 dark:text-green-400">{successEventsRate}%</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Tenants Ativos</span>
                    <p className="text-lg font-bold text-blue-600 dark:text-blue-400">{customers.length}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Projetos Totais</span>
                    <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{totalProjectsCount}</p>
                  </div>
                </div>
              </div>

              {/* Card Uptime */}
              <div className="bg-white dark:bg-gray-900 p-6 rounded-xl border border-slate-200 dark:border-gray-800 space-y-4">
                <h3 className="text-base font-bold flex items-center gap-2"><Activity size={18} className="text-amber-500" /> Integridade de Conexão</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold">Rails API Backend</span>
                    <span className="px-2 py-0.5 bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400 text-[10px] font-bold rounded">HEALTHY</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold">Salesforce Outbound</span>
                    <span className="px-2 py-0.5 bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400 text-[10px] font-bold rounded">ONLINE</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold">SAP ERP Endpoint</span>
                    <span className="px-2 py-0.5 bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400 text-[10px] font-bold rounded">ONLINE</span>
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-200/50 dark:border-gray-800/50">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-2">Monitor de Disponibilidade</span>
                  <div className="flex gap-1">
                    {Array.from({ length: 24 }).map((_, i) => (
                      <div key={i} className="flex-1 bg-green-500 dark:bg-green-600 h-6 rounded-xs" title="100% Uptime" />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ABA 4: BILLING & FATURAMENTO */}
          {activeTab === 'billing' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Card Provedor Stripe/MercadoPago */}
              <div className="bg-white dark:bg-gray-900 p-6 rounded-xl border border-slate-200 dark:border-gray-800 space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-base font-bold flex items-center gap-2"><CreditCard size={18} className="text-emerald-600" /> Cobrança Recorrente</h3>
                  <span className="text-[9px] font-mono text-slate-400">Sandbox Active</span>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-gray-400 mb-1.5">Escolher Plataforma de Pagamentos</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button 
                        onClick={() => { setBillingProvider('stripe'); setProviderConnected(false); }}
                        className={`py-2 px-3 text-xs font-bold border rounded-lg cursor-pointer transition-colors ${billingProvider === 'stripe' ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/20 dark:border-blue-900' : 'bg-transparent border-slate-200 dark:border-gray-800 text-slate-400'}`}
                      >
                        Stripe Recurrent
                      </button>
                      <button 
                        onClick={() => { setBillingProvider('mercadopago'); setProviderConnected(false); }}
                        className={`py-2 px-3 text-xs font-bold border rounded-lg cursor-pointer transition-colors ${billingProvider === 'mercadopago' ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/20 dark:border-blue-900' : 'bg-transparent border-slate-200 dark:border-gray-800 text-slate-400'}`}
                      >
                        Mercado Pago
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-gray-950 rounded-lg border border-slate-200 dark:border-gray-800 space-y-2">
                    <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Configuração da Assinatura</span>
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold">Plano Selecionado:</span>
                      <select 
                        value={selectedTier} 
                        onChange={(e) => setSelectedTier(e.target.value as 'startup' | 'enterprise')}
                        className="bg-white dark:bg-gray-850 p-1 border border-slate-200 dark:border-gray-700 rounded text-xs text-slate-700 dark:text-gray-200"
                      >
                        <option value="startup">Startup Plan ($29/mo)</option>
                        <option value="enterprise">Enterprise Dedicated ($499/mo)</option>
                      </select>
                    </div>
                  </div>

                  <button 
                    onClick={handleConnectProvider}
                    disabled={loadingAction}
                    className={`w-full py-2.5 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center justify-center gap-1.5 ${providerConnected ? 'bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-950/20 dark:text-red-400 border border-red-200 dark:border-red-900/50' : 'bg-blue-600 hover:bg-blue-500 text-white'}`}
                  >
                    {loadingAction ? 'Processando...' : providerConnected ? 'Desconectar API de Billing' : `Conectar via ${billingProvider === 'stripe' ? 'Stripe Connect' : 'Mercado Pago SDK'}`}
                  </button>

                  {providerConnected && (
                    <div className="p-3 bg-green-50 border border-green-200 dark:bg-green-950/20 dark:border-green-900/50 rounded-lg flex items-center gap-2 text-xs text-green-700 dark:text-green-400 font-medium">
                      <CheckCircle size={16} /> Credencial de Webhook Recorrente Web verificada!
                    </div>
                  )}
                </div>
              </div>

              {/* Card Histórico de Faturas */}
              <div className="lg:col-span-2 bg-white dark:bg-gray-900 p-6 rounded-xl border border-slate-200 dark:border-gray-800 space-y-6">
                <h3 className="text-base font-bold flex items-center gap-2"><FileText size={18} className="text-indigo-500" /> Extrato e Faturas Globais</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-gray-800 text-slate-400 font-medium pb-2">
                        <th className="py-2">Fatura ID</th>
                        <th className="py-2">Data Vencimento</th>
                        <th className="py-2">Consumo Variável</th>
                        <th className="py-2 text-right">Status Pagamento</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-gray-800/40">
                      {mockInvoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-slate-50/50 dark:hover:bg-gray-800/20 transition-colors">
                          <td className="py-3 font-mono font-bold">{inv.id}</td>
                          <td className="py-3 text-slate-500 dark:text-gray-400">{inv.date}</td>
                          <td className="py-3 font-semibold text-slate-700 dark:text-gray-200">
                            ${inv.amount.toFixed(2)} <span className="text-[10px] font-normal text-slate-400">({totalEventsCount.toLocaleString()} calls)</span>
                          </td>
                          <td className="py-3 text-right">
                            <span className={`inline-block text-[9px] px-2 py-0.5 font-bold uppercase rounded-full ${inv.status === 'paid' ? 'bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400'}`}>
                              {inv.status === 'paid' ? 'Pago' : 'Pendente'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="p-3.5 bg-slate-50 dark:bg-gray-950 rounded-lg border border-slate-200 dark:border-gray-800/80 text-[11px] text-slate-500 dark:text-gray-400 flex items-center justify-between gap-4">
                  <span className="flex items-center gap-1.5"><Settings size={14} /> Taxa por Payload Processado:</span>
                  <span className="font-mono font-bold text-slate-700 dark:text-gray-200">$0.002 / webhook delivery</span>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal Criar Tenant */}
      {showCreateCustomerModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 className="text-blue-600" size={18} /> Provisionar Nova Organização (Tenant)
            </h3>
            <form onSubmit={handleCreateCustomer} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-gray-400 mb-1">Nome da Organização</label>
                <input
                  type="text"
                  required
                  placeholder="ex: Acme Global Logistics"
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-slate-800 dark:text-gray-100 outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateCustomerModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 dark:hover:bg-gray-700 text-xs font-bold text-slate-700 dark:text-gray-300 rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creatingCustomer || !newCustomerName.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-xs disabled:opacity-60 flex items-center gap-1.5"
                >
                  {creatingCustomer && <Loader2 size={13} className="animate-spin" />}
                  Salvar Tenant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Criar Usuário */}
      {showCreateUserModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <UserPlus className="text-emerald-600" size={18} /> Provisionar Usuário na Plataforma
            </h3>
            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-gray-400 mb-1">E-mail do Usuário</label>
                <input
                  type="email"
                  required
                  placeholder="operador@cliente.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-slate-800 dark:text-gray-100 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-gray-400 mb-1">Senha Inicial</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-slate-800 dark:text-gray-100 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-gray-400 mb-1">Organização (Tenant)</label>
                <select
                  required
                  value={newUserCustomerId}
                  onChange={(e) => setNewUserCustomerId(Number(e.target.value))}
                  className="w-full bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-slate-800 dark:text-gray-100 outline-none focus:border-emerald-500"
                >
                  <option value="">Selecione uma organização...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (#{c.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-gray-400 mb-1">Nível de Acesso (Role)</label>
                <select
                  value={newUserRoleId}
                  onChange={(e) => setNewUserRoleId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl p-2.5 text-xs text-slate-800 dark:text-gray-100 outline-none focus:border-emerald-500"
                >
                  <option value="regular">Operador Regular</option>
                  <option value="admin_customer">Administrador do Tenant</option>
                  <option value="master_admin">Master Admin Plataforma</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateUserModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 dark:hover:bg-gray-700 text-xs font-bold text-slate-700 dark:text-gray-300 rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creatingUser || !newUserEmail || !newUserPassword || !newUserCustomerId}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-xs disabled:opacity-60 flex items-center gap-1.5"
                >
                  {creatingUser && <Loader2 size={13} className="animate-spin" />}
                  Provisionar Usuário
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}