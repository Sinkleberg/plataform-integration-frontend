import { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { 
  Radio as RadioIcon, 
  Save, 
  ShieldAlert, 
  Globe, 
  Database, 
  Cpu, 
  Trash2, 
  Loader2, 
  AlertCircle,
  X,
  Zap,
  CheckCircle2,
  Activity,
  RefreshCw,
  Code
} from 'lucide-react';
import { api } from '@/api/api';
import { useAuthStore } from '@/store/authStore';

interface IntegrationForm {
  name: string;
  system_type: 'salesforce' | 'sap' | 'webhook';
  url?: string;
  token?: string;
  instance_url?: string;
  client_id?: string;
  client_secret?: string;
  refresh_token?: string;
  username?: string;
  password?: string;
  connection_type?: 'odata' | 'rfc';
  service_endpoint?: string;
  function_module?: string;
}

interface SavedIntegration {
  id: string;
  name: string;
  system_type: 'salesforce' | 'sap' | 'webhook';
  project_id: string;
  created_at: string;
  credentials?: {
    url?: string;
    instance_url?: string;
    base_url?: string;
    connection_type?: string;
    service_endpoint?: string;
    username?: string;
    function_module?: string;
    client_id?: string;
    refresh_token?: string;
  };
}

interface TestModalData {
  open: boolean;
  loading: boolean;
  integrationId: string;
  integrationName: string;
  systemType: string;
  success?: boolean;
  message?: string;
  latency_ms?: number;
  tested_at?: string;
  details?: Record<string, string>;
  rawResponse?: Record<string, unknown>;
}

export function Integrations() {
  const { activeProjectId, user } = useAuthStore();
  const [selectedType, setSelectedType] = useState<'salesforce' | 'sap' | 'webhook'>('webhook');
  const [sfAuthStrategy, setSfAuthStrategy] = useState<'oauth_webflow' | 'refresh_token' | 'username_password'>('oauth_webflow');
  const [sapType, setSapType] = useState<'odata' | 'rfc'>('odata');
  const { register, handleSubmit, reset, setValue } = useForm<IntegrationForm>();

  // Estados de listagem e ações
  const [integrations, setIntegrations] = useState<SavedIntegration[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [editingIntegrationId, setEditingIntegrationId] = useState<string | null>(null);

  // Notificações e Modal de Teste Customizado
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [testModal, setTestModal] = useState<TestModalData>({
    open: false,
    loading: false,
    integrationId: '',
    integrationName: '',
    systemType: '',
  });

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  /**
   * Busca as conexões registradas para o tenant no backend.
   */
  const fetchIntegrations = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/v1/integrations');
      setIntegrations(res.data);
    } catch (err: unknown) {
      console.error('Erro ao buscar conexões de saída:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIntegrations();
  }, [fetchIntegrations]);

  const handleOAuthConnect = (integrationId: string) => {
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    const cleanUrl = baseUrl.replace(/\/+api\/+v1\/?$/i, '').replace(/\/+$/, '');
    window.location.href = `${cleanUrl}/api/v1/integrations/${integrationId}/oauth/authorize`;
  };

  const handleStartEdit = (integration: SavedIntegration) => {
    setEditingIntegrationId(integration.id);
    setSelectedType(integration.system_type);
    setValue('name', integration.name);
    setValue('system_type', integration.system_type);

    if (integration.credentials) {
      if (integration.credentials.instance_url) setValue('instance_url', integration.credentials.instance_url);
      if (integration.credentials.url) setValue('url', integration.credentials.url);
      if (integration.credentials.base_url) setValue('url', integration.credentials.base_url);
      if (integration.credentials.service_endpoint) setValue('service_endpoint', integration.credentials.service_endpoint);
      if (integration.credentials.function_module) setValue('function_module', integration.credentials.function_module);
      if (integration.credentials.username) setValue('username', integration.credentials.username);
      
      if (integration.system_type === 'salesforce') {
        if (integration.credentials.username) {
          setSfAuthStrategy('username_password');
        } else if (integration.credentials.refresh_token) {
          setSfAuthStrategy('refresh_token');
        } else {
          setSfAuthStrategy('oauth_webflow');
        }
      } else if (integration.system_type === 'sap') {
        if (integration.credentials.connection_type === 'rfc') {
          setSapType('rfc');
        } else {
          setSapType('odata');
        }
      }
    }

    showToast('success', `Editando "${integration.name}". Preencha os campos abaixo.`);
  };

  const onSubmit = async (data: IntegrationForm) => {
    if (!activeProjectId) {
      showToast('error', 'Selecione ou crie um projeto antes de salvar uma conexão.');
      return;
    }

    setSubmitting(true);
    try {
      const credentialsPayload: Record<string, unknown> = {};

      if (selectedType === 'webhook') {
        credentialsPayload.url = data.url;
        credentialsPayload.token = data.token;
      } else if (selectedType === 'salesforce') {
        credentialsPayload.instance_url = data.instance_url;
        if (sfAuthStrategy === 'oauth_webflow') {
          credentialsPayload.client_id = data.client_id;
          credentialsPayload.client_secret = data.client_secret;
        } else if (sfAuthStrategy === 'refresh_token') {
          credentialsPayload.client_id = data.client_id;
          credentialsPayload.client_secret = data.client_secret;
          credentialsPayload.refresh_token = data.refresh_token;
        } else {
          credentialsPayload.username = data.username;
          credentialsPayload.password = data.password;
        }
      } else if (selectedType === 'sap') {
        credentialsPayload.base_url = data.url;
        credentialsPayload.connection_type = sapType;
        if (sapType === 'odata') {
          credentialsPayload.service_endpoint = data.service_endpoint;
          credentialsPayload.username = data.username;
          credentialsPayload.password = data.password;
        } else {
          credentialsPayload.function_module = data.function_module;
        }
      }

      const finalPayload = {
        integration: {
          name: data.name,
          system_type: selectedType,
          project_id: activeProjectId,
          credentials: credentialsPayload
        }
      };
      
      if (editingIntegrationId) {
        await api.put(`/api/v1/integrations/${editingIntegrationId}`, finalPayload);
        showToast('success', 'Conexão de Saída atualizada com sucesso!');
        setEditingIntegrationId(null);
      } else {
        await api.post('/api/v1/integrations', finalPayload);
        showToast('success', 'Conexão de Saída salva e encriptada com sucesso!');
      }
      reset();
      fetchIntegrations();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      const errorMessage = apiErr.response?.data?.error || apiErr.message || 'Erro desconhecido ao salvar integração';
      showToast('error', `Erro ao salvar integração: ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * Executa o teste real de conexão e exibe o Modal Customizado da aplicação.
   */
  const handleTestConnection = async (item: SavedIntegration): Promise<void> => {
    setTestingId(item.id);
    setTestModal({
      open: true,
      loading: true,
      integrationId: item.id,
      integrationName: item.name,
      systemType: item.system_type,
    });

    try {
      const res = await api.post(`/api/v1/integrations/${item.id}/test`);
      setTestModal({
        open: true,
        loading: false,
        integrationId: item.id,
        integrationName: item.name,
        systemType: item.system_type,
        success: res.data.success,
        message: res.data.message,
        latency_ms: res.data.latency_ms,
        tested_at: res.data.tested_at,
        details: res.data.details,
        rawResponse: res.data,
      });
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: Record<string, unknown> }; message?: string };
      const rawData = apiErr.response?.data || { error: apiErr.message || 'Falha ao conectar com o gateway de testes' };
      setTestModal({
        open: true,
        loading: false,
        integrationId: item.id,
        integrationName: item.name,
        systemType: item.system_type,
        success: false,
        message: (rawData.error as string) || (rawData.message as string) || 'Falha de conexão',
        latency_ms: 0,
        rawResponse: rawData,
      });
    } finally {
      setTestingId(null);
    }
  };

  const confirmDeleteConnection = async (id: string): Promise<void> => {
    try {
      await api.delete(`/api/v1/integrations/${id}`);
      showToast('success', 'Conexão removida com sucesso!');
      fetchIntegrations();
    } catch (err: unknown) {
      const apiErr = err as { message?: string };
      showToast('error', `Erro ao remover conexão: ${apiErr.message || 'Erro desconhecido'}`);
    } finally {
      setDeleteConfirmId(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 relative">
      
      {/* Toast Banner Customizado */}
      {toast && (
        <div
          className={`fixed top-20 right-6 z-50 p-4 rounded-xl shadow-2xl border flex items-center gap-3 animate-bounce ${
            toast.type === 'success'
              ? 'bg-emerald-900/90 text-emerald-100 border-emerald-700'
              : 'bg-red-900/90 text-red-100 border-red-700'
          }`}
        >
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span className="text-xs font-semibold">{toast.message}</span>
          <button onClick={() => setToast(null)} className="ml-2 hover:opacity-70 cursor-pointer">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Formulário de Criação */}
      <div className="p-6 bg-white dark:bg-gray-900 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-gray-800 shadow-sm transition-all duration-200">
        <h2 className="text-xl font-bold mb-6 border-b border-slate-200 dark:border-gray-800 pb-3 flex items-center gap-2">
          <RadioIcon className="text-blue-500" /> Fase 1 — Conexões de Saída (Integrations)
        </h2>
        {user?.role !== 'master_admin' && user?.role !== 'admin_customer' ? (
          <div className="p-4 bg-blue-50 border border-blue-200 text-blue-700 dark:bg-blue-950/20 dark:border-blue-900 dark:text-blue-400 rounded-xl mb-6 flex items-start gap-2.5 text-sm">
            <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Acesso de Leitura Ativo.</span> Como você possui o perfil de Operador, você pode visualizar e testar as conexões, mas apenas administradores podem criar, editar ou excluir canais de integração.
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nome da Conexão</label>
              <input
                {...register('name', { required: true })}
                disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                placeholder="Ex: Salesforce Prod, SAP ERP, Webhook CRM"
                className="w-full p-2.5 bg-slate-50 dark:bg-gray-950 border border-slate-200 dark:border-gray-800 rounded-lg text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Sistema Alvo</label>
              <select
                {...register('system_type')}
                disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value as 'salesforce' | 'sap' | 'webhook')}
                className="w-full p-2.5 bg-slate-50 dark:bg-gray-950 border border-slate-200 dark:border-gray-800 rounded-lg text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="webhook">REST Webhook (Custom)</option>
                <option value="salesforce">Salesforce CRM</option>
                <option value="sap">SAP ERP (RFC / OData)</option>
              </select>
            </div>
          </div>

          {/* Renderização Condicional por Tipo de Sistema */}
          {selectedType === 'webhook' && (
            <div className="p-4 bg-slate-50 dark:bg-gray-950 rounded-lg border border-slate-200 dark:border-gray-800 space-y-4">
              <h3 className="text-sm font-bold text-slate-700 dark:text-gray-300 flex items-center gap-1.5">
                <Globe size={16} /> Configurações de Endpoint HTTP REST
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">URL Alvo (Target Endpoint)</label>
                  <input
                    {...register('url')}
                    disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                    placeholder="https://api.empresa.com/v1/webhook"
                    className="w-full p-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Token de Autorização (Bearer / Header Secret)</label>
                  <input
                    type="password"
                    {...register('token')}
                    disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                    placeholder="••••••••••••••••"
                    className="w-full p-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded text-sm font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {selectedType === 'salesforce' && (
            <div className="p-4 bg-slate-50 dark:bg-gray-950 rounded-lg border border-slate-200 dark:border-gray-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-700 dark:text-gray-300 flex items-center gap-1.5">
                  <Database size={16} /> Parâmetros de Autenticação Salesforce
                </h3>
                <span className="text-[10px] bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded font-mono">
                  AES-256 Encrypted
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Estratégia de Conexão Salesforce</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSfAuthStrategy('oauth_webflow')}
                    className={`p-2.5 rounded-lg text-xs font-semibold border transition-all text-left ${
                      sfAuthStrategy === 'oauth_webflow'
                        ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/40 dark:border-blue-500 dark:text-blue-300'
                        : 'bg-white dark:bg-gray-900 border-slate-200 dark:border-gray-800 text-slate-600 dark:text-gray-400'
                    }`}
                  >
                    OAuth 2.0 Web Flow
                  </button>

                  <button
                    type="button"
                    onClick={() => setSfAuthStrategy('username_password')}
                    className={`p-2.5 rounded-lg text-xs font-semibold border transition-all text-left ${
                      sfAuthStrategy === 'username_password'
                        ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/40 dark:border-blue-500 dark:text-blue-300'
                        : 'bg-white dark:bg-gray-900 border-slate-200 dark:border-gray-800 text-slate-600 dark:text-gray-400'
                    }`}
                  >
                    User / Password (Simples)
                  </button>

                  <button
                    type="button"
                    onClick={() => setSfAuthStrategy('refresh_token')}
                    className={`p-2.5 rounded-lg text-xs font-semibold border transition-all text-left ${
                      sfAuthStrategy === 'refresh_token'
                        ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/40 dark:border-blue-500 dark:text-blue-300'
                        : 'bg-white dark:bg-gray-900 border-slate-200 dark:border-gray-800 text-slate-600 dark:text-gray-400'
                    }`}
                  >
                    Refresh Token (Headless)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Salesforce Instance URL / My Domain</label>
                <input
                  {...register('instance_url')}
                  disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                  placeholder="https://suaempresa.my.salesforce.com"
                  className="w-full p-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded text-sm font-mono"
                />
              </div>

              {sfAuthStrategy === 'username_password' ? (
                <div className="space-y-3 pt-1">
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-lg text-xs text-amber-800 dark:text-amber-300">
                    💡 <strong>Login Direto:</strong> Informe Usuário e Senha + Security Token (ex: <code>minhasenhaToken123</code>). O backend realizará a autenticação SOAP automática sem necessidade de Connected App.
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium mb-1">Usuário (Salesforce Username)</label>
                      <input
                        {...register('username')}
                        disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                        placeholder="usuario@suaempresa.com"
                        className="w-full p-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Senha + Security Token</label>
                      <input
                        type="password"
                        {...register('password')}
                        disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                        placeholder="Senha + SecurityToken"
                        className="w-full p-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded text-sm font-mono"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Client ID (Consumer Key)</label>
                    <input
                      {...register('client_id')}
                      disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                      placeholder="3MV9xxxxxxxx"
                      className="w-full p-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Client Secret (Consumer Secret)</label>
                    <input
                      type="password"
                      {...register('client_secret')}
                      disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                      placeholder="••••••••••••••••"
                      className="w-full p-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded text-sm font-mono"
                    />
                  </div>

                  {sfAuthStrategy === 'refresh_token' && (
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium mb-1">Refresh Token</label>
                      <input
                        type="password"
                        {...register('refresh_token')}
                        disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                        placeholder="5AEP88xxxxxxxx"
                        className="w-full p-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded text-sm font-mono"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {selectedType === 'sap' && (
            <div className="p-4 bg-slate-50 dark:bg-gray-950 rounded-lg border border-slate-200 dark:border-gray-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-700 dark:text-gray-300 flex items-center gap-1.5">
                  <Cpu size={16} /> Configurações de Conector SAP (NetWeaver / S4HANA)
                </h3>
                <span className="text-[10px] bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded font-mono">
                  ERP Ready
                </span>
              </div>

              <div className="flex gap-4 border-b border-slate-200 dark:border-gray-800 pb-3">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="radio"
                    name="sap_protocol"
                    value="odata"
                    checked={sapType === 'odata'}
                    onChange={() => setSapType('odata')}
                  />
                  SAP OData Gateway (REST/JSON)
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="radio"
                    name="sap_protocol"
                    value="rfc"
                    checked={sapType === 'rfc'}
                    onChange={() => setSapType('rfc')}
                  />
                  SAP NetWeaver RFC (BAPI)
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">URL Base do SAP Gateway / Host</label>
                <input
                  {...register('url')}
                  disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                  placeholder="https://sap-gateway.empresa.com:8000"
                  className="w-full p-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded text-sm font-mono"
                />
              </div>

              {sapType === 'odata' ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Endpoint do Serviço OData</label>
                    <input
                      {...register('service_endpoint')}
                      disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                      placeholder="/sap/opu/odata/sap/API_BUSINESS_PARTNER"
                      className="w-full p-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Usuário SAP</label>
                    <input
                      {...register('username')}
                      disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                      placeholder="SAP_USER"
                      className="w-full p-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Senha SAP</label>
                    <input
                      type="password"
                      {...register('password')}
                      disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                      placeholder="••••••••"
                      className="w-full p-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded text-sm font-mono"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium mb-1">Nome do Módulo de Função (Function Module / BAPI)</label>
                  <input
                    {...register('function_module')}
                    disabled={user?.role !== 'master_admin' && user?.role !== 'admin_customer'}
                    placeholder="BAPI_CUSTOMER_CREATEFROMDATA2"
                    className="w-full p-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded text-sm font-mono"
                  />
                </div>
              )}
            </div>
          )}

          {(user?.role === 'master_admin' || user?.role === 'admin_customer') && (
            <div className="flex justify-end gap-3 pt-2">
              {editingIntegrationId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingIntegrationId(null);
                    reset();
                  }}
                  className="px-4 py-2 bg-slate-200 text-slate-700 dark:bg-gray-800 dark:text-gray-300 font-semibold rounded-lg text-sm hover:opacity-90 cursor-pointer"
                >
                  Cancelar Edição
                </button>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold rounded-lg text-sm shadow-sm transition-all flex items-center gap-2 cursor-pointer"
              >
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {submitting ? 'Gravando Credenciais...' : editingIntegrationId ? 'Atualizar Conexão' : 'Salvar e Encriptar Conexão'}
              </button>
            </div>
          )}
        </form>
      </div>

      {/* Lista de Conexões de Saída Cadastradas */}
      <div className="p-6 bg-white dark:bg-gray-900 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-gray-800 shadow-sm">
        <h3 className="text-lg font-bold mb-4 flex items-center justify-between">
          <span>Conexões Ativas no Tenant</span>
          <span className="text-xs text-slate-500 font-normal">
            Total: {integrations.length} canais
          </span>
        </h3>

        {loading ? (
          <div className="py-8 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
            <Loader2 className="animate-spin text-blue-500" size={18} /> Carregando lista de integrações...
          </div>
        ) : integrations.filter(i => !activeProjectId || i.project_id === activeProjectId).length === 0 ? (
          <div className="p-8 text-center bg-slate-50 dark:bg-gray-950 rounded-xl border border-dashed border-slate-200 dark:border-gray-800">
            <ShieldAlert size={32} className="mx-auto text-slate-400 mb-2" />
            <p className="text-sm font-semibold text-slate-700 dark:text-gray-300">Nenhuma conexão de saída cadastrada.</p>
            <p className="text-xs text-slate-400 mt-1">Preencha o formulário acima para registrar sua primeira integração.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {integrations.filter(i => !activeProjectId || i.project_id === activeProjectId).map((item) => {
              const IconComponent = item.system_type === 'salesforce' ? Database : item.system_type === 'sap' ? Cpu : Globe;
              const typeLabel = item.system_type === 'salesforce' ? 'Salesforce REST/SOAP' : item.system_type === 'sap' ? 'SAP NetWeaver' : 'Webhook Custom';
              const badgeColors = item.system_type === 'salesforce' 
                ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400' 
                : item.system_type === 'sap'
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400'
                : 'bg-orange-50 text-orange-700 dark:bg-orange-950/30 dark:text-orange-400';

              const displayUrl = item.credentials?.instance_url || item.credentials?.url || item.credentials?.base_url || item.credentials?.service_endpoint || (item.credentials?.username ? `user: ${item.credentials.username}` : 'N/A');

              return (
                <div key={item.id} className="p-4 bg-slate-50 dark:bg-gray-950 rounded-xl border border-slate-200 dark:border-gray-800 flex flex-col justify-between hover:border-slate-300 dark:hover:border-gray-700 transition-colors">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-lg text-slate-600 dark:text-gray-400">
                          <IconComponent size={18} />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">{item.name}</h4>
                          <span className={`inline-block text-[9px] px-1.5 py-0.5 font-bold uppercase rounded ${badgeColors} mt-0.5`}>
                            {typeLabel}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">
                        ID: {item.id.slice(0, 8)}...
                      </span>
                    </div>

                    <div className="pt-2 text-xs space-y-1 text-slate-600 dark:text-gray-400 border-t border-slate-200/50 dark:border-gray-800/50">
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-400">Endpoint:</span>
                        <span className="font-mono text-[10px] truncate max-w-[200px]" title={displayUrl}>{displayUrl}</span>
                      </div>
                      {item.credentials?.connection_type && (
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-slate-400">Protocolo:</span>
                          <span className="font-mono text-[10px] uppercase">{item.credentials.connection_type}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/50 dark:border-gray-800/50 flex items-center justify-end gap-2">
                    <button 
                      onClick={() => handleTestConnection(item)}
                      disabled={testingId !== null}
                      className="text-[11px] px-2.5 py-1.5 bg-white hover:bg-slate-100 dark:bg-gray-900 dark:hover:bg-gray-800 text-slate-700 dark:text-gray-300 font-semibold rounded border border-slate-200 dark:border-gray-800 cursor-pointer flex items-center gap-1 transition-colors disabled:opacity-50 mr-auto shadow-xs"
                    >
                      {testingId === item.id ? <Loader2 size={12} className="animate-spin text-blue-500" /> : <Zap size={12} className="text-amber-500" />}
                      {testingId === item.id ? 'Testando...' : 'Testar Conexão'}
                    </button>
                    {(user?.role === 'master_admin' || user?.role === 'admin_customer') && (
                      <>
                        {(item.system_type === 'salesforce' || item.system_type === 'sap') && (
                          <button 
                            onClick={() => handleOAuthConnect(item.id)}
                            className="text-[11px] px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/20 dark:hover:bg-indigo-950/40 dark:text-indigo-400 font-semibold rounded border border-indigo-100 dark:border-indigo-900/50 cursor-pointer flex items-center gap-1 transition-colors"
                          >
                            Conectar OAuth 2.0
                          </button>
                        )}
                        <button 
                          onClick={() => handleStartEdit(item)}
                          className="text-[11px] px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/20 dark:hover:bg-blue-950/40 dark:text-blue-400 font-semibold rounded border border-blue-100 dark:border-blue-900/50 cursor-pointer flex items-center gap-1 transition-colors"
                        >
                          Editar
                        </button>
                        <button 
                          onClick={() => setDeleteConfirmId(item.id)}
                          className="text-[11px] px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-950/20 dark:hover:bg-red-950/40 dark:text-red-400 font-semibold rounded border border-red-100 dark:border-red-900/50 cursor-pointer flex items-center gap-1 transition-colors"
                        >
                          <Trash2 size={12} /> Excluir
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Customizado de Teste de Conexão (Sem Alert Nativo) */}
      {testModal.open && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 text-slate-900 dark:text-white rounded-2xl border border-slate-200 dark:border-gray-800 shadow-2xl max-w-lg w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            
            {/* Header do Modal */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-gray-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl">
                  <Activity size={20} />
                </div>
                <div>
                  <h3 className="font-extrabold text-base">{testModal.integrationName}</h3>
                  <p className="text-xs text-slate-400 font-mono uppercase">{testModal.systemType} Handshake Test</p>
                </div>
              </div>
              <button
                onClick={() => setTestModal(prev => ({ ...prev, open: false }))}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-gray-800 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Corpo com Indicadores ao Vivo */}
            <div className="space-y-4">
              {testModal.loading ? (
                <div className="py-8 text-center space-y-3">
                  <Loader2 className="animate-spin text-blue-600 mx-auto" size={36} />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    Realizando teste de handshake com o canal de saída...
                  </p>
                  <p className="text-xs text-slate-400">
                    Validando DNS, rota de rede e autenticação de credenciais encriptadas.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Status Banner */}
                  <div
                    className={`p-4 rounded-xl border flex items-start gap-3 ${
                      testModal.success
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-300'
                        : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800/80 text-red-800 dark:text-red-300'
                    }`}
                  >
                    {testModal.success ? (
                      <CheckCircle2 size={22} className="text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle size={22} className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                    )}
                    <div>
                      <h4 className="font-extrabold text-sm">
                        {testModal.success ? 'Canal Conectado com Sucesso' : 'Falha na Conexão de Teste'}
                      </h4>
                      <p className="text-xs mt-1 leading-relaxed">{testModal.message}</p>
                    </div>
                  </div>

                  {/* Tabela de Detalhes da Conexão */}
                  <div className="bg-slate-50 dark:bg-gray-950 p-4 rounded-xl border border-slate-200 dark:border-gray-800 space-y-2 font-mono text-xs">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-gray-800">
                      <span className="text-slate-400">Latência do Handshake:</span>
                      <span className="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                        <Zap size={12} /> {testModal.latency_ms} ms
                      </span>
                    </div>

                    <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-gray-800">
                      <span className="text-slate-400">Data / Hora da Validação:</span>
                      <span className="text-slate-700 dark:text-slate-300">
                        {testModal.tested_at ? new Date(testModal.tested_at).toLocaleTimeString('pt-BR') : 'Agora'}
                      </span>
                    </div>

                    {testModal.details && Object.entries(testModal.details).map(([key, val]) => (
                      <div key={key} className="flex justify-between items-center pt-1">
                        <span className="text-slate-400 capitalize">{key.replace('_', ' ')}:</span>
                        <span className="text-slate-700 dark:text-slate-300 font-semibold truncate max-w-[220px]">
                          {val}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Payload Completo de Resposta JSON da API */}
                  {testModal.rawResponse && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-gray-800">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1.5"><Code size={14} className="text-blue-500" /> Payload de Resposta da API</span>
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {testModal.success ? 'HTTP 200 OK' : 'HTTP Error Response'}
                        </span>
                      </div>
                      <pre className="p-3 bg-slate-950 text-emerald-400 font-mono text-[11px] rounded-xl border border-slate-800/80 overflow-x-auto max-h-48 shadow-inner">
                        {JSON.stringify(testModal.rawResponse, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer do Modal */}
            <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-gray-800">
              {!testModal.loading && (
                <button
                  onClick={() => {
                    const found = integrations.find(i => i.id === testModal.integrationId);
                    if (found) handleTestConnection(found);
                  }}
                  className="px-4 py-2 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 dark:hover:bg-gray-700 text-slate-700 dark:text-slate-200 font-semibold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw size={14} /> Re-testar Handshake
                </button>
              )}
              <button
                onClick={() => setTestModal(prev => ({ ...prev, open: false }))}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer"
              >
                Concluído
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Modal Customizado de Confirmação de Exclusão */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 text-slate-900 dark:text-white rounded-2xl border border-slate-200 dark:border-gray-800 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <AlertCircle size={24} />
              <h3 className="font-extrabold text-base">Remover Conexão de Saída?</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Tem certeza que deseja excluir esta conexão? Mapeamentos de dados atrelados a ela podem parar de funcionar.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-gray-800 text-slate-700 dark:text-slate-300 font-semibold rounded-lg text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={() => confirmDeleteConnection(deleteConfirmId)}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg text-xs cursor-pointer shadow-sm"
              >
                Sim, Remover
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}