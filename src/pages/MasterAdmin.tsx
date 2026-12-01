// src/pages/MasterAdmin.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  BarChart3,
  Database,
  CreditCard,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Building2,
  UserPlus,
  Users,
  Plus,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { api } from '@/api/api';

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
  const [activeTab, setActiveTab] = useState<'customers' | 'users' | 'metrics' | 'billing'>(
    'customers',
  );

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [usersList, setUsersList] = useState<PlatformUser[]>([]);
  const [totalEventsCount, setTotalEventsCount] = useState(0);
  const [successEventsRate, setSuccessEventsRate] = useState(100);
  const [totalProjectsCount, setTotalProjectsCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [showCreateCustomerModal, setShowCreateCustomerModal] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [creatingCustomer, setCreatingCustomer] = useState(false);

  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRoleId, setNewUserRoleId] = useState('regular');
  const [newUserCustomerId, setNewUserCustomerId] = useState<number | ''>('');
  const [creatingUser, setCreatingUser] = useState(false);

  const [billingProvider, setBillingProvider] = useState<'stripe' | 'mercadopago'>('stripe');
  const [providerConnected, setProviderConnected] = useState<boolean>(false);
  const [selectedTier, setSelectedTier] = useState<'startup' | 'enterprise'>('startup');
  const [loadingAction, setLoadingAction] = useState<boolean>(false);

  const reloadAdminData = useCallback(async () => {
    setApiError(null);
    try {
      const [resCustomers, resUsers, resProjects, resEvents] = await Promise.all([
        api.get('/api/v1/customers'),
        api.get('/api/v1/users'),
        api.get('/api/v1/projects'),
        api.get('/api/v1/events'),
      ]);

      const rawCustomers = Array.isArray(resCustomers.data)
        ? resCustomers.data
        : resCustomers.data?.data || [];
      setCustomers(rawCustomers);

      const rawUsers = Array.isArray(resUsers.data)
        ? resUsers.data
        : resUsers.data?.data || [];
      setUsersList(rawUsers);

      const rawProjects = Array.isArray(resProjects.data)
        ? resProjects.data
        : resProjects.data?.data || [];
      setTotalProjectsCount(rawProjects.length);

      const rawEvents = Array.isArray(resEvents.data)
        ? resEvents.data
        : resEvents.data?.data || [];
      setTotalEventsCount(rawEvents.length);
      if (rawEvents.length > 0) {
        const successes = rawEvents.filter(
          (e: { status: string }) => e.status === 'SUCCESS',
        ).length;
        setSuccessEventsRate(Math.round((successes / rawEvents.length) * 100));
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setApiError(
        apiErr.response?.data?.error ||
          apiErr.message ||
          'Falha ao carregar dados do console master.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const [resCustomers, resUsers, resProjects, resEvents] = await Promise.all([
          api.get('/api/v1/customers'),
          api.get('/api/v1/users'),
          api.get('/api/v1/projects'),
          api.get('/api/v1/events'),
        ]);
        if (!active) return;

        setCustomers(
          Array.isArray(resCustomers.data)
            ? resCustomers.data
            : resCustomers.data?.data || [],
        );
        setUsersList(
          Array.isArray(resUsers.data) ? resUsers.data : resUsers.data?.data || [],
        );
        const rawProjects = Array.isArray(resProjects.data)
          ? resProjects.data
          : resProjects.data?.data || [];
        setTotalProjectsCount(rawProjects.length);

        const rawEvents = Array.isArray(resEvents.data)
          ? resEvents.data
          : resEvents.data?.data || [];
        setTotalEventsCount(rawEvents.length);
        if (rawEvents.length > 0) {
          const successes = rawEvents.filter(
            (e: { status: string }) => e.status === 'SUCCESS',
          ).length;
          setSuccessEventsRate(Math.round((successes / rawEvents.length) * 100));
        }
      } catch (err: unknown) {
        if (!active) return;
        const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
        setApiError(
          apiErr.response?.data?.error ||
            apiErr.message ||
            'Falha ao carregar dados do console master.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerName.trim()) return;
    setCreatingCustomer(true);
    setApiError(null);
    try {
      await api.post('/api/v1/customers', { customer: { name: newCustomerName } });
      setSuccessMessage(`Tenant "${newCustomerName}" criado com sucesso!`);
      setNewCustomerName('');
      setShowCreateCustomerModal(false);
      await reloadAdminData();
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      const apiErr = err as {
        response?: { data?: { error?: string; messages?: string[] } };
      };
      setApiError(
        apiErr.response?.data?.error ||
          apiErr.response?.data?.messages?.join(', ') ||
          'Erro ao criar tenant.',
      );
    } finally {
      setCreatingCustomer(false);
    }
  };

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
          customer_id: newUserCustomerId,
        },
      });
      setSuccessMessage(`Usuário "${newUserEmail}" provisionado com sucesso!`);
      setNewUserEmail('');
      setNewUserPassword('');
      setShowCreateUserModal(false);
      await reloadAdminData();
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      const apiErr = err as {
        response?: { data?: { error?: string; messages?: string[] } };
      };
      setApiError(
        apiErr.response?.data?.error ||
          apiErr.response?.data?.messages?.join(', ') ||
          'Erro ao provisionar usuário.',
      );
    } finally {
      setCreatingUser(false);
    }
  };

  const handleConnectProvider = async (): Promise<void> => {
    setLoadingAction(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    setProviderConnected(!providerConnected);
    setLoadingAction(false);
  };

  const ratePerCall = 0.002;
  const calculatedCost = totalEventsCount * ratePerCall;
  const mockInvoices: Invoice[] = [
    { id: 'INV-2026-089', date: '10/07/2026', amount: calculatedCost, status: 'pending' },
    { id: 'INV-2026-054', date: '10/06/2026', amount: 145.2, status: 'paid' },
    { id: 'INV-2026-012', date: '10/05/2026', amount: 92.15, status: 'paid' },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="border-b border-[var(--border-hairline)] pb-4 flex flex-col md:flex-row items-start md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[var(--ink-primary)]">
            Painel de Governança Master Admin
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-1">
            Provisione organizações, gerencie acessos de usuários e monitore cotas do cluster.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setRefreshing(true);
              reloadAdminData();
            }}
            disabled={loading || refreshing}
            className="px-3 py-2 border border-[var(--border-hairline)] hover:border-[var(--border-strong)] font-mono text-xs uppercase tracking-wider text-[var(--ink-secondary)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            <span>Atualizar Dados</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="px-4 py-2 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] hover:opacity-90 font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft size={13} />
            <span>Voltar ao Hub de Projetos</span>
          </button>
        </div>
      </div>

      {successMessage && (
        <div
          className="border p-3 text-xs font-mono flex items-center gap-2"
          style={{ borderColor: 'var(--state-success)', color: 'var(--state-success)' }}
        >
          <CheckCircle size={15} />
          <span>{successMessage}</span>
        </div>
      )}

      {apiError && (
        <div
          className="border p-3 text-xs font-mono flex items-center gap-2"
          style={{ borderColor: 'var(--state-danger)', color: 'var(--state-danger)' }}
        >
          <AlertCircle size={15} />
          <span>{apiError}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y lg:divide-y-0 divide-x divide-[var(--border-hairline)]">
        <div className="p-4">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
            Organizações (Tenants)
          </div>
          <div className="font-display text-3xl font-bold tabular-nums mt-1">
            {customers.length}
          </div>
        </div>
        <div className="p-4">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
            Usuários Ativos
          </div>
          <div className="font-display text-3xl font-bold tabular-nums mt-1">
            {usersList.length}
          </div>
        </div>
        <div className="p-4">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
            Projetos Ativos
          </div>
          <div className="font-display text-3xl font-bold tabular-nums mt-1">
            {totalProjectsCount}
          </div>
        </div>
        <div className="p-4">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
            Taxa de Sucesso Ingestão
          </div>
          <div
            className="font-display text-3xl font-bold tabular-nums mt-1"
            style={{ color: 'var(--state-success)' }}
          >
            {successEventsRate}%
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[var(--border-hairline)] overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('customers')}
          className={`px-4 py-3 font-mono text-xs uppercase tracking-wider border-b-2 cursor-pointer whitespace-nowrap inline-flex items-center gap-2 ${
            activeTab === 'customers'
              ? 'border-[var(--hub-webhook)] text-[var(--ink-primary)]'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <Building2 size={14} /> Gestão de Tenants ({customers.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`px-4 py-3 font-mono text-xs uppercase tracking-wider border-b-2 cursor-pointer whitespace-nowrap inline-flex items-center gap-2 ${
            activeTab === 'users'
              ? 'border-[var(--hub-webhook)] text-[var(--ink-primary)]'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <Users size={14} /> Usuários da Plataforma ({usersList.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('metrics')}
          className={`px-4 py-3 font-mono text-xs uppercase tracking-wider border-b-2 cursor-pointer whitespace-nowrap inline-flex items-center gap-2 ${
            activeTab === 'metrics'
              ? 'border-[var(--hub-webhook)] text-[var(--ink-primary)]'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <BarChart3 size={14} /> Consumo & Telemetria
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('billing')}
          className={`px-4 py-3 font-mono text-xs uppercase tracking-wider border-b-2 cursor-pointer whitespace-nowrap inline-flex items-center gap-2 ${
            activeTab === 'billing'
              ? 'border-[var(--hub-webhook)] text-[var(--ink-primary)]'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <CreditCard size={14} /> Faturamento & Billing
        </button>
      </div>

      {loading && customers.length === 0 ? (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center font-mono text-xs text-[var(--ink-secondary)]">
          CARREGANDO CONSOLE MASTER ADMIN...
        </div>
      ) : (
        <>
          {activeTab === 'customers' && (
            <div className="space-y-4">
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 flex justify-between items-center gap-4">
                <div>
                  <h3 className="text-sm font-semibold">Organizações Cadastradas</h3>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Tenants com isolamento lógico de projetos, chaves e eventos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateCustomerModal(true)}
                  className="px-4 py-2 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={13} />
                  <span>Novo Tenant / Organização</span>
                </button>
              </div>

              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
                      <th className="py-3 px-4">ID</th>
                      <th className="py-3 px-4">Nome da Organização</th>
                      <th className="py-3 px-4">Slug</th>
                      <th className="py-3 px-4">Projetos</th>
                      <th className="py-3 px-4">Usuários</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Criado em</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {customers.map((c) => (
                      <tr key={c.id} className="hover:bg-[var(--bg-elevated)]">
                        <td className="py-3 px-4 font-mono text-[var(--ink-muted)]">#{c.id}</td>
                        <td className="py-3 px-4 font-semibold">{c.name}</td>
                        <td className="py-3 px-4 font-mono text-[var(--ink-secondary)]">{c.slug}</td>
                        <td className="py-3 px-4 font-mono tabular-nums">{c.projects_count ?? 0}</td>
                        <td className="py-3 px-4 font-mono tabular-nums">{c.users_count ?? 0}</td>
                        <td className="py-3 px-4 font-mono text-[11px] uppercase">{c.status}</td>
                        <td className="py-3 px-4 font-mono text-[var(--ink-muted)] tabular-nums">
                          {new Date(c.created_at).toLocaleDateString('pt-BR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 flex justify-between items-center gap-4">
                <div>
                  <h3 className="text-sm font-semibold">Controle de Usuários & Roles</h3>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Provisionamento de operadores e administradores por tenant.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateUserModal(true)}
                  className="px-4 py-2 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus size={13} />
                  <span>Provisionar Usuário</span>
                </button>
              </div>

              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
                      <th className="py-3 px-4">ID</th>
                      <th className="py-3 px-4">E-mail</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Organização</th>
                      <th className="py-3 px-4">Criado em</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {usersList.map((u) => (
                      <tr key={u.id} className="hover:bg-[var(--bg-elevated)]">
                        <td className="py-3 px-4 font-mono text-[var(--ink-muted)]">#{u.id}</td>
                        <td className="py-3 px-4 font-mono">{u.email}</td>
                        <td className="py-3 px-4 font-mono text-[11px] uppercase">{u.role}</td>
                        <td className="py-3 px-4">
                          {u.customer_name || `Tenant #${u.customer_id}`}
                        </td>
                        <td className="py-3 px-4 font-mono text-[var(--ink-muted)] tabular-nums">
                          {new Date(u.created_at).toLocaleDateString('pt-BR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'metrics' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-5">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Database size={16} /> Volume Global de Transmissão de Payloads
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-[var(--ink-secondary)]">Volumetria Total Processada</span>
                    <span className="tabular-nums">{totalEventsCount.toLocaleString()} eventos</span>
                  </div>
                  <div className="w-full bg-[var(--bg-ground)] border border-[var(--border-hairline)] h-3">
                    <div
                      className="bg-[var(--hub-supabase)] h-full"
                      style={{ width: `${Math.min(100, (totalEventsCount / 1000) * 100)}%` }}
                    />
                  </div>
                </div>
                <div className="pt-4 border-t border-[var(--border-hairline)] grid grid-cols-3 gap-4 font-mono text-center">
                  <div>
                    <div className="text-[10px] uppercase text-[var(--ink-muted)]">Entregabilidade</div>
                    <div className="text-lg font-bold mt-1">{successEventsRate}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-[var(--ink-muted)]">Tenants</div>
                    <div className="text-lg font-bold mt-1">{customers.length}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-[var(--ink-muted)]">Projetos</div>
                    <div className="text-lg font-bold mt-1">{totalProjectsCount}</div>
                  </div>
                </div>
              </div>

              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Activity size={16} /> Conectores Registrados
                </h3>
                <div className="space-y-2.5 font-mono text-xs">
                  <div className="flex justify-between">
                    <span>Rails API Backend</span>
                    <span style={{ color: 'var(--state-success)' }}>READY</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Webhook / Supabase / Slack</span>
                    <span style={{ color: 'var(--state-success)' }}>ACTIVE</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Salesforce / SAP</span>
                    <span className="text-[var(--ink-secondary)]">ACTIVE</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'billing' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-5">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <CreditCard size={16} /> Cobrança Recorrente
                  </h3>
                  <span className="font-mono text-[10px] uppercase text-[var(--ink-muted)]">
                    Sandbox
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBillingProvider('stripe');
                      setProviderConnected(false);
                    }}
                    className={`py-2 px-3 font-mono text-xs border cursor-pointer ${
                      billingProvider === 'stripe'
                        ? 'border-[var(--ink-primary)] bg-[var(--bg-elevated)]'
                        : 'border-[var(--border-hairline)] text-[var(--ink-muted)]'
                    }`}
                  >
                    Stripe
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBillingProvider('mercadopago');
                      setProviderConnected(false);
                    }}
                    className={`py-2 px-3 font-mono text-xs border cursor-pointer ${
                      billingProvider === 'mercadopago'
                        ? 'border-[var(--ink-primary)] bg-[var(--bg-elevated)]'
                        : 'border-[var(--border-hairline)] text-[var(--ink-muted)]'
                    }`}
                  >
                    Mercado Pago
                  </button>
                </div>

                <div className="border border-[var(--border-hairline)] p-3 flex justify-between items-center text-xs">
                  <span>Plano:</span>
                  <select
                    value={selectedTier}
                    onChange={(e) => setSelectedTier(e.target.value as 'startup' | 'enterprise')}
                    className="bg-[var(--bg-ground)] border border-[var(--border-strong)] px-2 py-1 font-mono text-xs"
                  >
                    <option value="startup">Self-Hosted ($0)</option>
                    <option value="enterprise">Managed ($499/mo)</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleConnectProvider}
                  disabled={loadingAction}
                  className="w-full py-2.5 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] font-mono text-xs uppercase tracking-wider cursor-pointer"
                >
                  {loadingAction
                    ? 'Processando...'
                    : providerConnected
                      ? 'Desconectar Sandbox'
                      : `Conectar ${billingProvider}`}
                </button>
              </div>

              <div className="lg:col-span-2 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
                <h3 className="text-sm font-semibold">Extrato de Referência</h3>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] font-mono text-[10px] uppercase text-[var(--ink-muted)]">
                      <th className="py-2">Fatura ID</th>
                      <th className="py-2">Data</th>
                      <th className="py-2">Referência</th>
                      <th className="py-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] font-mono">
                    {mockInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-2.5">{inv.id}</td>
                        <td className="py-2.5 text-[var(--ink-muted)]">{inv.date}</td>
                        <td className="py-2.5 tabular-nums">${inv.amount.toFixed(2)}</td>
                        <td className="py-2.5 text-right uppercase text-[11px]">
                          {inv.status === 'paid' ? 'Pago' : 'Pendente'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal Criar Tenant */}
      {showCreateCustomerModal && (
        <div
          className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[var(--bg-surface)] border border-[var(--border-strong)] max-w-md w-full p-6 space-y-4">
            <h3 className="font-mono text-xs uppercase tracking-widest flex items-center gap-2">
              <Building2 size={15} /> Provisionar Nova Organização (Tenant)
            </h3>
            <form onSubmit={handleCreateCustomer} className="space-y-4">
              <div>
                <label className="block font-mono text-[11px] uppercase text-[var(--ink-secondary)] mb-1.5">
                  Nome da Organização
                </label>
                <input
                  type="text"
                  required
                  placeholder="ex: Acme Global Logistics"
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-2 text-xs text-[var(--ink-primary)] outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateCustomerModal(false)}
                  className="px-4 py-2 border border-[var(--border-hairline)] font-mono text-xs uppercase cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creatingCustomer || !newCustomerName.trim()}
                  className="px-4 py-2 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] font-mono text-xs uppercase cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  {creatingCustomer && <Loader2 size={13} className="animate-spin" />}
                  <span>Salvar Tenant</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Criar Usuário */}
      {showCreateUserModal && (
        <div
          className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[var(--bg-surface)] border border-[var(--border-strong)] max-w-md w-full p-6 space-y-4">
            <h3 className="font-mono text-xs uppercase tracking-widest flex items-center gap-2">
              <UserPlus size={15} /> Provisionar Usuário na Plataforma
            </h3>
            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <div>
                <label className="block font-mono text-[11px] uppercase text-[var(--ink-secondary)] mb-1">
                  E-mail do Usuário
                </label>
                <input
                  type="email"
                  required
                  placeholder="operador@cliente.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-2 text-xs outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase text-[var(--ink-secondary)] mb-1">
                  Senha Inicial
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-2 text-xs outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase text-[var(--ink-secondary)] mb-1">
                  Organização (Tenant)
                </label>
                <select
                  required
                  value={newUserCustomerId}
                  onChange={(e) => setNewUserCustomerId(Number(e.target.value))}
                  className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-2 text-xs outline-none"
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
                <label className="block font-mono text-[11px] uppercase text-[var(--ink-secondary)] mb-1">
                  Nível de Acesso (Role)
                </label>
                <select
                  value={newUserRoleId}
                  onChange={(e) => setNewUserRoleId(e.target.value)}
                  className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-2 text-xs outline-none"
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
                  className="px-4 py-2 border border-[var(--border-hairline)] font-mono text-xs uppercase cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={
                    creatingUser || !newUserEmail || !newUserPassword || !newUserCustomerId
                  }
                  className="px-4 py-2 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] font-mono text-xs uppercase cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  {creatingUser && <Loader2 size={13} className="animate-spin" />}
                  <span>Provisionar Usuário</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
