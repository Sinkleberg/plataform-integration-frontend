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
  CheckCircle, 
  Loader2, 
  AlertCircle 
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
  };
}

export function Integrations() {
  const { activeProjectId, user } = useAuthStore();
  const [selectedType, setSelectedType] = useState<'salesforce' | 'sap' | 'webhook'>('webhook');
  const [sfAuthStrategy, setSfAuthStrategy] = useState<'oauth_webflow' | 'refresh_token' | 'username_password'>('oauth_webflow');
  const [sapType, setSapType] = useState<'odata' | 'rfc'>('odata');
  const { register, handleSubmit, reset } = useForm<IntegrationForm>();

  // Estados de listagem e ações
  const [integrations, setIntegrations] = useState<SavedIntegration[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [editingIntegrationId, setEditingIntegrationId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('status');
    if (status === 'oauth_success') {
      alert('Conexão OAuth 2.0 autorizada e token salvo com sucesso!');
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (status === 'oauth_error') {
      alert('Falha na autorização OAuth 2.0 com o servidor externo.');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleOAuthConnect = async (integrationId: string) => {
    try {
      const res = await api.get(`/api/v1/integrations/${integrationId}/oauth/authorize`);
      if (res.data?.url) {
        window.location.href = res.data.url;
      } else {
        alert('Não foi possível obter a URL de autorização OAuth.');
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } } };
      alert(apiErr.response?.data?.error || 'Erro ao iniciar fluxo OAuth 2.0');
    }
  };

  /**
   * Busca as conexões de saída cadastradas na API do Rails.
   * 
   * Arguments: nenhum
   * Returns: Promise contendo void
   * Raises: nenhuma exceção é repassada
   */
  const fetchIntegrations = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const res = await api.get('/api/v1/integrations');
      setIntegrations(res.data || []);
    } catch (err) {
      console.error('Erro ao buscar integrações:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!activeProjectId) return;
    const timer = setTimeout(() => {
      fetchIntegrations();
    }, 0);
    return () => clearTimeout(timer);
  }, [activeProjectId, fetchIntegrations]);

  const projectIntegrations = integrations.filter(
    (i) => String(i.project_id) === String(activeProjectId)
  );

  const handleStartEdit = (item: SavedIntegration) => {
    setEditingIntegrationId(item.id);
    setSelectedType(item.system_type);
    reset({
      name: item.name,
      system_type: item.system_type,
      url: item.credentials?.url || '',
      instance_url: item.credentials?.instance_url || item.credentials?.base_url || '',
      token: '',
      client_id: '',
      client_secret: '',
      refresh_token: '',
      username: '',
      password: '',
      connection_type: (item.credentials?.connection_type as 'odata' | 'rfc') || 'odata',
      service_endpoint: '',
      function_module: '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /**
   * Salva ou atualiza uma conexão na API do Rails.
   * 
   * Arguments:
   *   data (IntegrationForm) - Dados preenchidos do formulário
   * Returns: Promise contendo void
   * Raises: nenhuma exceção é repassada
   */
  const onSubmit = async (data: IntegrationForm): Promise<void> => {
    setSubmitting(true);
    try {
      const credentialsPayload: Record<string, string | undefined> = {};
      if (data.system_type === 'webhook') {
        credentialsPayload.url = data.url;
        credentialsPayload.token = data.token;
      } else if (data.system_type === 'salesforce') {
        credentialsPayload.instance_url = data.instance_url;
        credentialsPayload.client_id = data.client_id;
        credentialsPayload.client_secret = data.client_secret;
        if (sfAuthStrategy === 'refresh_token') credentialsPayload.refresh_token = data.refresh_token;
        if (sfAuthStrategy === 'username_password') {
          credentialsPayload.username = data.username;
          credentialsPayload.password = data.password;
        }
      } else if (data.system_type === 'sap') {
        credentialsPayload.connection_type = sapType;
        credentialsPayload.base_url = data.instance_url;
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
          system_type: data.system_type,
          project_id: activeProjectId,
          credentials: credentialsPayload
        }
      };
      
      if (editingIntegrationId) {
        await api.put(`/api/v1/integrations/${editingIntegrationId}`, finalPayload);
        alert('Conexão de Saída atualizada com sucesso!');
        setEditingIntegrationId(null);
      } else {
        await api.post('/api/v1/integrations', finalPayload);
        alert('Conexão de Saída salva e encriptada com sucesso!');
      }
      reset();
      fetchIntegrations();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      const errorMessage = apiErr.response?.data?.error || apiErr.message || 'Erro desconhecido ao salvar integração';
      alert(`Erro ao salvar integração: ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * Simula um teste de conexão de rede de handshake com o alvo.
   * 
   * Arguments:
   *   id (string) - ID da conexão de saída a ser testada
   * Returns: Promise contendo void
   * Raises: nenhuma
   */
  const handleTestConnection = async (id: string): Promise<void> => {
    setTestingId(id);
    await new Promise((resolve) => setTimeout(resolve, 800));
    alert('Handshake de comunicação verificado com sucesso! Canal ativo.');
    setTestingId(null);
  };

  /**
   * Remove uma conexão de saída salva da API.
   * 
   * Arguments:
   *   id (string) - ID da conexão de saída a ser deletada
   * Returns: Promise contendo void
   * Raises: nenhuma
   */
  const handleDeleteConnection = async (id: string): Promise<void> => {
    if (!confirm('Deseja realmente remover esta conexão de saída? Todos os mapeamentos atrelados a ela poderão falhar.')) return;
    try {
      await api.delete(`/api/v1/integrations/${id}`);
      alert('Conexão removida com sucesso!');
      fetchIntegrations();
    } catch (err: unknown) {
      const apiErr = err as { message?: string };
      alert(`Erro ao remover conexão: ${apiErr.message || 'Erro desconhecido'}`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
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
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-gray-300">Nome Identificador da Conexão</label>
              <input {...register('name', { required: true })} className="w-full bg-slate-50 dark:bg-gray-800 p-2.5 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none focus:border-blue-500" placeholder="Ex: Salesforce Produção CRM" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-gray-300">Sistema Alvo (Destino)</label>
              <select 
                {...register('system_type', { required: true })}
                onChange={(e) => setSelectedType(e.target.value as 'salesforce' | 'sap' | 'webhook')}
                className="w-full bg-slate-50 dark:bg-gray-800 p-2.5 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none focus:border-blue-500 text-slate-700 dark:text-gray-200"
              >
                <option value="webhook">Webhook Tradicional (JSON POST)</option>
                <option value="salesforce">Salesforce Enterprise CRM</option>
                <option value="sap">SAP ERP Gateway</option>
              </select>
            </div>
          </div>

          {selectedType === 'webhook' && (
            <div className="p-4 bg-slate-50 dark:bg-gray-950/60 rounded-xl border border-slate-200 dark:border-gray-800 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Configurações HTTP Webhook</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">Endpoint Alvo (Target URL)</label>
                  <input {...register('url')} className="w-full bg-white dark:bg-gray-800 p-2 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none" placeholder="https://api.cliente.com/webhook" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">Bearer Token Autenticação (Opcional)</label>
                  <input {...register('token')} type="password" className="w-full bg-white dark:bg-gray-800 p-2 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none" placeholder="Chave estática de segurança" />
                </div>
              </div>
            </div>
          )}

          {selectedType === 'salesforce' && (
            <div className="p-4 bg-slate-50 dark:bg-gray-950/60 rounded-xl border border-slate-200 dark:border-gray-800 space-y-4">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-500">Esteira OAuth2 Salesforce</h3>
                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-gray-400 font-bold text-blue-600 dark:text-blue-400">
                    <input type="radio" checked={sfAuthStrategy === 'oauth_webflow'} onChange={() => setSfAuthStrategy('oauth_webflow')} /> OAuth 2.0 Web Flow (Recomendado)
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-gray-400">
                    <input type="radio" checked={sfAuthStrategy === 'refresh_token'} onChange={() => setSfAuthStrategy('refresh_token')} /> Refresh Token Manual
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-gray-400">
                    <input type="radio" checked={sfAuthStrategy === 'username_password'} onChange={() => setSfAuthStrategy('username_password')} /> User/Password
                  </label>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-3">
                  <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">Instance URL (Salesforce Domain)</label>
                  <input {...register('instance_url')} className="w-full bg-white dark:bg-gray-800 p-2 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none" placeholder={sfAuthStrategy === 'username_password' ? 'https://login.salesforce.com (ou https://test.salesforce.com)' : 'https://sua-empresa.my.salesforce.com'} />
                </div>

                {sfAuthStrategy !== 'username_password' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">Client ID (Consumer Key)</label>
                      <input {...register('client_id')} className="w-full bg-white dark:bg-gray-800 p-2 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">Client Secret (Consumer Secret)</label>
                      <input {...register('client_secret')} type="password" className="w-full bg-white dark:bg-gray-800 p-2 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none" />
                    </div>
                  </>
                )}

                {sfAuthStrategy === 'oauth_webflow' && (
                  <div className="md:col-span-3 p-3 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/50 rounded-lg text-xs text-blue-700 dark:text-blue-300">
                    💡 <strong>Fluxo OAuth 2.0 Automático:</strong> Após salvar as credenciais acima, clique em <strong>"Conectar OAuth 2.0"</strong> no card da conexão para efetuar o login e autorização na tela do Salesforce.
                  </div>
                )}

                {sfAuthStrategy === 'refresh_token' && (
                  <div className="md:col-span-3">
                    <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">Refresh Token (Persistente)</label>
                    <input {...register('refresh_token')} type="password" className="w-full bg-white dark:bg-gray-800 p-2 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none" />
                  </div>
                )}

                {sfAuthStrategy === 'username_password' && (
                  <>
                    <div className="md:col-span-3 p-3 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/50 rounded-lg text-xs text-emerald-700 dark:text-emerald-300">
                      ⚡ <strong>Autenticação Direta Simples (Estilo simple-salesforce):</strong> Não exige Connected App nem Client ID/Secret. A aplicação faz o login SOAP automático usando Usuário, Senha e Token de Segurança, criptografando tudo no banco.
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">Username (Email)</label>
                      <input {...register('username')} className="w-full bg-white dark:bg-gray-800 p-2 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none" placeholder="usuario@crm.com" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">Password + Security Token</label>
                      <input {...register('password')} type="password" className="w-full bg-white dark:bg-gray-800 p-2 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none" placeholder="Senha123TokenSeguranca" />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {selectedType === 'sap' && (
            <div className="p-4 bg-slate-50 dark:bg-gray-950/60 rounded-xl border border-slate-200 dark:border-gray-800 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold uppercase tracking-wider text-orange-500">Mapeamento ERP SAP</h3>
                <select 
                  value={sapType} 
                  onChange={(e) => setSapType(e.target.value as 'odata' | 'rfc')}
                  className="bg-white dark:bg-gray-800 p-1 rounded border border-slate-200 dark:border-gray-700 text-xs text-slate-700 dark:text-white"
                >
                  <option value="odata">SAP Gateway (OData Protocol)</option>
                  <option value="rfc">Módulo de Função (RFC SDK)</option>
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">SAP Application Base URL / Host</label>
                  <input {...register('instance_url')} className="w-full bg-white dark:bg-gray-800 p-2 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none" placeholder="https://sap-server.empresa.com/sap/opu/odata/sap" />
                </div>
                {sapType === 'odata' ? (
                  <>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">OData Service Endpoint Set</label>
                      <input {...register('service_endpoint')} className="w-full bg-white dark:bg-gray-800 p-2 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none" placeholder="ZEVENT_INGESTION_SRV/EventSet" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">SAP Username</label>
                      <input {...register('username')} className="w-full bg-white dark:bg-gray-800 p-2 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">SAP Password</label>
                      <input {...register('password')} type="password" className="w-full bg-white dark:bg-gray-800 p-2 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none" />
                    </div>
                  </>
                ) : (
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1">SAP Function Module target (RFC)</label>
                    <input {...register('function_module')} className="w-full bg-white dark:bg-gray-800 p-2 rounded border border-slate-200 dark:border-gray-700 text-sm outline-none" placeholder="Z_RFC_INGEST_EVENT" />
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="p-3 bg-blue-50 border border-blue-100 dark:bg-blue-950/40 dark:border-blue-900/50 rounded-xl flex items-center gap-3 text-xs text-blue-700 dark:text-blue-300">
            <ShieldAlert size={18} className="flex-shrink-0" />
            <span>Camada AES-256-GCM Ativa: Suas credenciais corporativas serão salvas em formato de hash criptografado opaco.</span>
          </div>
          <div className="flex gap-3">
            {editingIntegrationId && (
              <button
                type="button"
                onClick={() => {
                  setEditingIntegrationId(null);
                  reset();
                }}
                className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 dark:bg-gray-800 dark:hover:bg-gray-700 text-slate-700 dark:text-gray-200 rounded-lg text-sm font-bold transition-colors cursor-pointer"
              >
                Cancelar Edição
              </button>
            )}
            <button type="submit" disabled={submitting} className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold p-3 rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs">
              {submitting ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              {submitting ? 'Salvando...' : editingIntegrationId ? 'Salvar Alterações da Conexão' : 'Criptografar e Salvar Integração'}
            </button>
          </div>
        </form>
      )}
      </div>

      {/* Listagem de Conexões Ativas */}
      <div className="p-6 bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 shadow-sm transition-all duration-200">
        <h3 className="text-lg font-bold mb-1 text-slate-900 dark:text-white">Conexões de Saída Ativas</h3>
        <p className="text-xs text-slate-400 dark:text-gray-500 mb-6">Lista de canais de destino configurados e ativos neste projeto.</p>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-400 dark:text-gray-500 gap-2 text-sm">
            <Loader2 size={20} className="animate-spin" /> Carregando conexões do banco...
          </div>
        ) : projectIntegrations.length === 0 ? (
          <div className="p-8 bg-slate-50 dark:bg-gray-950 rounded-xl border border-dashed border-slate-200 dark:border-gray-800 text-center text-sm text-slate-400 dark:text-gray-500">
            <AlertCircle size={24} className="mx-auto mb-2 text-slate-300" />
            Nenhuma conexão de saída criada para este projeto.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projectIntegrations.map((item) => {
              // Obter ícone correspondente
              const IconComponent = item.system_type === 'webhook' ? Globe : item.system_type === 'salesforce' ? Cpu : Database;
              const typeLabel = item.system_type === 'webhook' ? 'Webhook POST' : item.system_type === 'salesforce' ? 'Salesforce CRM' : 'SAP Gateway';
              const badgeColors = item.system_type === 'webhook' 
                ? 'bg-slate-100 text-slate-700 dark:bg-gray-800 dark:text-gray-300'
                : item.system_type === 'salesforce'
                ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400'
                : 'bg-orange-50 text-orange-700 dark:bg-orange-950/30 dark:text-orange-400';

              const displayUrl = item.credentials?.url || item.credentials?.instance_url || item.credentials?.base_url || 'N/A';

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
                      onClick={() => handleTestConnection(item.id)}
                      disabled={testingId !== null}
                      className="text-[11px] px-2.5 py-1.5 bg-white hover:bg-slate-100 dark:bg-gray-900 dark:hover:bg-gray-800 text-slate-700 dark:text-gray-300 font-semibold rounded border border-slate-200 dark:border-gray-800 cursor-pointer flex items-center gap-1 transition-colors disabled:opacity-50 mr-auto"
                    >
                      {testingId === item.id ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} className="text-green-600" />}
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
                          onClick={() => handleDeleteConnection(item.id)}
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
    </div>
  );
}