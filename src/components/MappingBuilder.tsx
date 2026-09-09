// src/components/MappingBuilder.tsx
import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { api } from '@/api/api';
import { useAuthStore } from '@/store/authStore';
import { 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Plus, 
  Trash2, 
  FileCode, 
  HelpCircle, 
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Wand2
} from 'lucide-react';

interface Integration {
  id: string;
  name: string;
  system_type: 'salesforce' | 'sap' | 'webhook';
  project_id: string;
}

interface MappingForm {
  name: string;
  event_type: string;
  integration_id: string;
  target_object: string;
  fields: Array<{ source: string; target: string; transform: string }>;
}

type SubmitStatus = { type: 'success' | 'error'; message: string } | null;

const TRANSFORM_OPTIONS = [
  { value: 'NONE', label: 'Passar dado puro' },
  { value: 'UPPERCASE', label: 'UPPERCASE' },
  { value: 'LOWERCASE', label: 'LOWERCASE' },
  { value: 'FORMAT_DATE', label: 'FORMAT_DATE' },
  { value: 'INTEGER', label: 'INTEGER (to_i)' },
  { value: 'TRUNCATE', label: 'TRUNCATE' },
] as const;

const SALESFORCE_SOBJECT_PRESETS = [
  { name: 'Account', label: 'Conta (Account)' },
  { name: 'Contact', label: 'Contato (Contact)' },
  { name: 'Lead', label: 'Lead Comercial (Lead)' },
  { name: 'Opportunity', label: 'Oportunidade (Opportunity)' },
  { name: 'Case', label: 'Caso/Suporte (Case)' },
  { name: 'Order', label: 'Pedido (Order)' },
  { name: 'Task', label: 'Tarefa (Task)' },
];

const SAP_OBJECT_PRESETS = [
  { name: 'API_BUSINESS_PARTNER', label: 'Parceiro de Negócio (OData)' },
  { name: 'API_SALES_ORDER', label: 'Ordem de Venda (OData)' },
  { name: 'BAPI_CUSTOMER_CREATEFROMDATA2', label: 'BAPI Criar Cliente (RFC)' },
  { name: 'BAPI_SALESORDER_CREATEFROMDAT2', label: 'BAPI Criar Ordem (RFC)' },
];

const DEFAULT_VALUES: MappingForm = {
  name: '',
  event_type: '',
  integration_id: '',
  target_object: '',
  fields: [{ source: '', target: '', transform: 'NONE' }],
};

interface MappingRule {
  source: string;
  target: string;
  transform?: string | null;
}

interface Mapping {
  id: string;
  name: string;
  event_type: string;
  integration_id: string;
  created_at: string;
  rules?: {
    target_object?: string | null;
    fields?: MappingRule[];
  };
}

function extractJsonPaths(obj: unknown, prefix = ''): string[] {
  if (obj === null || obj === undefined) return [];
  
  if (Array.isArray(obj)) {
    if (obj.length > 0) {
      return extractJsonPaths(obj[0], prefix);
    }
    return [];
  }
  
  if (typeof obj !== 'object') {
    return prefix ? [prefix] : [];
  }
  
  const record = obj as Record<string, unknown>;
  let paths: string[] = [];
  for (const key of Object.keys(record)) {
    const newPrefix = prefix ? `${prefix}.${key}` : key;
    if (typeof record[key] === 'object' && record[key] !== null) {
      paths.push(newPrefix);
      paths = paths.concat(extractJsonPaths(record[key], newPrefix));
    } else {
      paths.push(newPrefix);
    }
  }
  
  return Array.from(new Set(paths));
}

const FUZZY_MAPPING_DICTIONARY: Record<string, string> = {
  name: 'Name',
  full_name: 'Name',
  first_name: 'FirstName',
  last_name: 'LastName',
  email: 'Email',
  phone: 'Phone',
  cellphone: 'MobilePhone',
  mobile: 'MobilePhone',
  company: 'Company',
  company_name: 'Company',
  title: 'Title',
  job_title: 'Title',
  street: 'Street',
  billing_street: 'BillingStreet',
  city: 'City',
  billing_city: 'BillingCity',
  state: 'State',
  billing_state: 'BillingState',
  zip: 'PostalCode',
  postal_code: 'BillingPostalCode',
  country: 'Country',
  description: 'Description',
  status: 'Status',
  amount: 'Amount',
  value: 'Amount',
};

export function MappingBuilder() {
  const { activeProjectId, user } = useAuthStore();
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loadingIntegrations, setLoadingIntegrations] = useState(false);
  const [integrationError, setIntegrationError] = useState<string | null>(null);

  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>(null);
  const [submitting, setSubmitting] = useState(false);

  // Estados dos mapeamentos cadastrados
  const [mappings, setMappings] = useState<Mapping[]>([]);
  const [loadingMappings, setLoadingMappings] = useState(false);
  const [expandedMappingId, setExpandedMappingId] = useState<string | null>(null);
  const [editingMappingId, setEditingMappingId] = useState<string | null>(null);

  // Assistente de JSON
  const [showJsonHelper, setShowJsonHelper] = useState(false);
  const [sourceJson, setSourceJson] = useState('');
  const [targetJson, setTargetJson] = useState('');
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [targetError, setTargetError] = useState<string | null>(null);
  const [sourcePaths, setSourcePaths] = useState<string[]>([]);
  const [targetPaths, setTargetPaths] = useState<string[]>([]);

  const { register, control, handleSubmit, reset, watch, setValue, getValues } = useForm<MappingForm>({
    defaultValues: DEFAULT_VALUES,
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'fields' });

  // Monitora a integração selecionada e objeto alvo
  const selectedIntegrationId = watch('integration_id');
  const currentTargetObject = watch('target_object');
  const selectedIntegration = integrations.find(
    (i) => String(i.id) === String(selectedIntegrationId)
  );

  const fetchMappings = async () => {
    setLoadingMappings(true);
    try {
      const res = await api.get('/api/v1/mappings');
      setMappings(res.data);
    } catch (err) {
      console.error('Falha ao buscar mapeamentos:', err);
    } finally {
      setLoadingMappings(false);
    }
  };

  useEffect(() => {
    if (activeProjectId) {
      fetchIntegrations();
      fetchMappings();
    }
  }, [activeProjectId]);

  const fetchIntegrations = async () => {
    setLoadingIntegrations(true);
    setIntegrationError(null);
    try {
      const res = await api.get('/api/v1/integrations');
      setIntegrations(res.data);
    } catch {
      setIntegrationError('Não foi possível carregar as conexões de saída.');
    } finally {
      setLoadingIntegrations(false);
    }
  };

  const projectIntegrations = integrations.filter(
    (i) => String(i.project_id) === String(activeProjectId)
  );

  const handleSourceJsonChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setSourceJson(val);
    if (!val.trim()) {
      setSourceError(null);
      setSourcePaths([]);
      return;
    }
    try {
      const parsed = JSON.parse(val);
      setSourceError(null);
      setSourcePaths(extractJsonPaths(parsed));
    } catch (err: unknown) {
      const parsedErr = err as Error;
      setSourceError(parsedErr.message);
    }
  };

  const handleTargetJsonChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setTargetJson(val);
    if (!val.trim()) {
      setTargetError(null);
      setTargetPaths([]);
      return;
    }
    try {
      const parsed = JSON.parse(val);
      setTargetError(null);
      setTargetPaths(extractJsonPaths(parsed));
    } catch (err: unknown) {
      const parsedErr = err as Error;
      setTargetError(parsedErr.message);
    }
  };

  const formatSourceJson = () => {
    try {
      if (sourceJson.trim()) {
        const formatted = JSON.stringify(JSON.parse(sourceJson), null, 2);
        setSourceJson(formatted);
      }
    } catch {
      // Ignore formatting errors for incomplete JSON
    }
  };

  const formatTargetJson = () => {
    try {
      if (targetJson.trim()) {
        const formatted = JSON.stringify(JSON.parse(targetJson), null, 2);
        setTargetJson(formatted);
      }
    } catch {
      // Ignore formatting errors for incomplete JSON
    }
  };

  // Função de Auto-Mapeamento por Inferência (Opção C)
  const handleAutoMapInference = () => {
    if (sourcePaths.length === 0) {
      setSubmitStatus({
        type: 'error',
        message: 'Cole um JSON de Origem válido no Assistente de JSON primeiro para extrair as chaves.',
      });
      setShowJsonHelper(true);
      return;
    }

    const autoFields: Array<{ source: string; target: string; transform: string }> = [];

    sourcePaths.forEach((srcPath) => {
      const leafKey = srcPath.split('.').pop()?.toLowerCase() || '';
      let matchedTarget = '';

      // 1. Match direto ou parcial com os caminhos do JSON de Destino (se fornecido)
      if (targetPaths.length > 0) {
        const directMatch = targetPaths.find(
          (tp) => tp.toLowerCase() === srcPath.toLowerCase() || tp.toLowerCase().endsWith(`.${leafKey}`) || tp.toLowerCase() === leafKey
        );
        if (directMatch) {
          matchedTarget = directMatch;
        }
      }

      // 2. Se não achou em targetPaths, consulta o dicionário de equivalências (ex: name -> Name/LastName)
      if (!matchedTarget && FUZZY_MAPPING_DICTIONARY[leafKey]) {
        matchedTarget = FUZZY_MAPPING_DICTIONARY[leafKey];
      }

      // 3. Fallback: Capitaliza a primeira letra da chave
      if (!matchedTarget) {
        matchedTarget = leafKey.charAt(0).toUpperCase() + leafKey.slice(1);
      }

      autoFields.push({
        source: srcPath,
        target: matchedTarget,
        transform: 'NONE',
      });
    });

    if (autoFields.length > 0) {
      setValue('fields', autoFields);
      setSubmitStatus({
        type: 'success',
        message: `⚡ Auto-mapeamento concluído! ${autoFields.length} regras criadas automaticamente por inferência.`,
      });
    }
  };

  const handleStartEdit = (m: Mapping) => {
    setEditingMappingId(m.id);
    reset({
      name: m.name,
      event_type: m.event_type,
      integration_id: m.integration_id,
      target_object: m.rules?.target_object || '',
      fields: (m.rules?.fields || []).map((f) => ({
        source: f.source,
        target: f.target,
        transform: f.transform || 'NONE',
      })),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteMapping = async (id: string) => {
    if (!confirm('Deseja realmente excluir este mapeamento?')) return;
    try {
      await api.delete(`/api/v1/mappings/${id}`);
      alert('Mapeamento excluído com sucesso!');
      fetchMappings();
    } catch (err: unknown) {
      console.error(err);
      alert('Falha ao excluir o mapeamento.');
    }
  };

  const onSubmit = async (data: MappingForm) => {
    if (!data.integration_id) {
      setSubmitStatus({ type: 'error', message: 'Selecione uma conexão de destino válida.' });
      return;
    }

    setSubmitting(true);
    setSubmitStatus(null);
    try {
      const payload = {
        mapping: {
          name: data.name,
          event_type: data.event_type,
          integration_id: data.integration_id,
          rules: {
            target_object: selectedIntegration?.system_type === 'webhook' ? null : data.target_object,
            fields: data.fields.map((f) => ({
              source: f.source,
              target: f.target,
              transform: f.transform === 'NONE' ? null : f.transform,
            })),
          },
        },
      };
      if (editingMappingId) {
        await api.put(`/api/v1/mappings/${editingMappingId}`, payload);
        setSubmitStatus({ type: 'success', message: 'Contrato de mapeamento atualizado com sucesso.' });
        setEditingMappingId(null);
      } else {
        await api.post('/api/v1/mappings', payload);
        setSubmitStatus({ type: 'success', message: 'Contrato de mapeamento salvo com sucesso.' });
      }
      reset(DEFAULT_VALUES);
      setSourceJson('');
      setTargetJson('');
      setSourcePaths([]);
      setTargetPaths([]);
      fetchMappings();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      const message = apiErr.response?.data?.error || apiErr.message || 'Falha ao salvar contrato.';
      setSubmitStatus({ type: 'error', message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white dark:bg-gray-900 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-gray-800 shadow-sm transition-all duration-200">
      <h2 className="text-xl font-bold mb-6 border-b border-slate-200 dark:border-gray-800 pb-3 flex items-center justify-between">
        <span>Fase 1 — Builder de Mapeamentos (JSONB Contract)</span>
        <span className="text-xs font-normal text-slate-400 bg-slate-100 dark:bg-gray-800 px-2.5 py-1 rounded-full border border-slate-200 dark:border-gray-700">
          Smart Auto-Map Active
        </span>
      </h2>

      {integrationError && (
        <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-lg p-3 mb-4">
          <AlertCircle size={14} className="flex-shrink-0" />
          {integrationError}
        </div>
      )}

      {loadingIntegrations ? (
        <div className="flex items-center justify-center py-6 text-slate-400 dark:text-gray-500 gap-2 text-sm">
          <Loader2 size={18} className="animate-spin" /> Carregando conexões de destino...
        </div>
      ) : projectIntegrations.length === 0 ? (
        <div className="p-4 bg-amber-50 border border-amber-200 text-amber-700 dark:bg-amber-950/20 dark:border-amber-900 dark:text-amber-400 rounded-xl mb-6 flex items-start gap-2.5 text-sm">
          <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Nenhuma conexão de saída criada.</span> Para poder mapear campos, você precisa antes criar uma conexão ativa na aba <strong>Conexões de Saída</strong> para este projeto.
          </div>
        </div>
      ) : user?.role !== 'master_admin' && user?.role !== 'admin_customer' ? (
        <div className="p-4 bg-blue-50 border border-blue-200 text-blue-700 dark:bg-blue-950/20 dark:border-blue-900 dark:text-blue-400 rounded-xl mb-6 flex items-start gap-2.5 text-sm">
          <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Acesso de Leitura Ativo.</span> Como você possui o perfil de Operador, você pode acompanhar os mapeamentos configurados, mas apenas administradores podem criar, editar ou excluir mapeamentos.
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          
          {/* Seção das Configurações do Mapeamento */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-gray-300">
                Conexão de Destino
              </label>
              <select
                {...register('integration_id', { required: true })}
                className="w-full bg-slate-50 dark:bg-gray-800 p-2.5 rounded-lg border border-slate-200 dark:border-gray-700 text-sm outline-none focus:border-blue-500 transition-all text-slate-900 dark:text-white"
              >
                <option value="">Selecione uma Conexão...</option>
                {projectIntegrations.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.system_type.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-gray-300">
                Nome do contrato
              </label>
              <input
                {...register('name', { required: true })}
                className="w-full bg-slate-50 dark:bg-gray-800 p-2.5 rounded-lg border border-slate-200 dark:border-gray-700 text-sm outline-none focus:border-blue-500 transition-all"
                placeholder="Ex: Criar Lead Salesforce ou Ingerir Cliente"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-gray-300">
                Gatilho (event_type)
              </label>
              <input
                {...register('event_type', { required: true })}
                className="w-full bg-slate-50 dark:bg-gray-800 p-2.5 rounded-lg border border-slate-200 dark:border-gray-700 text-sm outline-none focus:border-blue-500 transition-all"
                placeholder="Ex: create_account ou delivery_completed"
              />
            </div>

            {selectedIntegration && selectedIntegration.system_type !== 'webhook' && (
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">
                  {selectedIntegration.system_type === 'salesforce' 
                    ? 'Objeto Alvo (Salesforce SObject)' 
                    : 'Objeto Alvo (SAP Service Endpoint/Table)'}
                </label>
                
                <input
                  {...register('target_object', { required: true })}
                  className="w-full bg-slate-50 dark:bg-gray-800 p-2.5 rounded-lg border border-slate-200 dark:border-gray-700 text-sm outline-none focus:border-blue-500 transition-all font-mono"
                  placeholder={selectedIntegration.system_type === 'salesforce' ? 'Ex: Account, Lead, Contact' : 'Ex: API_BUSINESS_PARTNER'}
                />

                {/* Presets Rápidos com 1-Clique */}
                <div className="pt-1">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block mb-1">
                    Presets Rápidos de Objetos:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(selectedIntegration.system_type === 'salesforce' ? SALESFORCE_SOBJECT_PRESETS : SAP_OBJECT_PRESETS).map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => setValue('target_object', preset.name)}
                        className={`text-[11px] px-2.5 py-1 rounded-md border transition-all cursor-pointer ${
                          currentTargetObject === preset.name
                            ? 'bg-blue-600 text-white border-blue-600 font-bold'
                            : 'bg-white dark:bg-gray-800 text-slate-700 dark:text-gray-300 border-slate-200 dark:border-gray-700 hover:border-blue-400'
                        }`}
                      >
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Toggle do Assistente de JSON */}
          <div className="border-t border-slate-200 dark:border-gray-800 pt-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowJsonHelper(!showJsonHelper)}
                className="flex items-center gap-1.5 text-sm text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
              >
                <FileCode size={16} /> 
                {showJsonHelper ? 'Ocultar Assistente de JSON' : 'Habilitar Assistente de JSON (Inspecionar Payloads)'}
              </button>

              {/* Botão de Auto-Mapeamento Híbrido por Inferência */}
              <button
                type="button"
                onClick={handleAutoMapInference}
                className="flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-xs transition-all cursor-pointer"
                title="Cruza automaticamente as chaves do JSON de Origem com o Destino"
              >
                <Wand2 size={14} /> ⚡ Auto-Mapear Campos (Inferência)
              </button>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Cole payloads reais abaixo para extrair chaves e mapear 100% dos campos instantaneamente em 1 clique.
            </p>
          </div>

          {showJsonHelper && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 dark:bg-gray-950 rounded-xl border border-slate-200 dark:border-gray-800">
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                    JSON de Exemplo da Origem {sourcePaths.length > 0 && `(${sourcePaths.length} chaves extraídas)`}
                  </label>
                  <button
                    type="button"
                    onClick={formatSourceJson}
                    className="text-[10px] text-blue-500 hover:underline"
                    disabled={!!sourceError || !sourceJson}
                  >
                    Format
                  </button>
                </div>
                <textarea
                  value={sourceJson}
                  onChange={handleSourceJsonChange}
                  className="w-full h-32 bg-white dark:bg-gray-900 p-2.5 rounded-lg border border-slate-200 dark:border-gray-800 font-mono text-xs outline-none focus:border-blue-500 transition-all"
                  placeholder='{ "name": "Douglas", "email": "douglas@empresa.com", "phone": "11999998888" }'
                />
                {sourceError ? (
                  <p className="text-[10px] text-red-500 mt-1">{sourceError}</p>
                ) : sourceJson && (
                  <p className="text-[10px] text-green-500 mt-1 flex items-center gap-1">
                    <CheckCircle2 size={12} /> JSON Origem Válido — {sourcePaths.length} chaves prontas para auto-map
                  </p>
                )}
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                    JSON / Schema de Destino {targetPaths.length > 0 && `(${targetPaths.length} chaves extraídas)`}
                  </label>
                  <button
                    type="button"
                    onClick={formatTargetJson}
                    className="text-[10px] text-blue-500 hover:underline"
                    disabled={!!targetError || !targetJson}
                  >
                    Format
                  </button>
                </div>
                <textarea
                  value={targetJson}
                  onChange={handleTargetJsonChange}
                  className="w-full h-32 bg-white dark:bg-gray-900 p-2.5 rounded-lg border border-slate-200 dark:border-gray-800 font-mono text-xs outline-none focus:border-blue-500 transition-all"
                  placeholder='{ "LastName": "Douglas", "Email": "douglas@empresa.com", "Phone": "11999998888" }'
                />
                {targetError ? (
                  <p className="text-[10px] text-red-500 mt-1">{targetError}</p>
                ) : targetJson && (
                  <p className="text-[10px] text-green-500 mt-1 flex items-center gap-1">
                    <CheckCircle2 size={12} /> JSON Destino Válido — {targetPaths.length} chaves detectadas
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Tabela de mapeamento de campos */}
          <div className="bg-slate-50 dark:bg-gray-950 p-4 rounded-xl border border-slate-200 dark:border-gray-800/60">
            <div className="flex items-center justify-between gap-1.5 mb-4 text-slate-500 dark:text-gray-400 flex-wrap">
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-gray-200">
                  De/Para estrutural de campos ({fields.length} {fields.length === 1 ? 'regra' : 'regras'})
                </h3>
                <div className="group relative">
                  <HelpCircle size={14} className="cursor-help" />
                  <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1.5 hidden group-hover:flex bg-slate-800 text-white text-[10px] rounded p-2 w-52 shadow-lg font-normal leading-normal">
                    Selecione as chaves extraídas do JSON nos dropdowns ou digite os caminhos customizados.
                  </span>
                </div>
              </div>

              {sourcePaths.length > 0 && (
                <button
                  type="button"
                  onClick={handleAutoMapInference}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles size={13} /> Re-executar Auto-Map ({sourcePaths.length} chaves)
                </button>
              )}
            </div>

            {/* Cabeçalho da tabela — visível apenas em telas médias+ */}
            <div className="hidden md:grid grid-cols-[1fr_auto_160px_auto_1fr_40px] gap-3 mb-2 px-1">
              <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Origem (source)</span>
              <span />
              <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Transformação</span>
              <span />
              <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Destino (target)</span>
              <span />
            </div>

            <div className="space-y-2">
              {fields.map((item, index) => (
                <div
                  key={item.id}
                  className="flex flex-col md:grid md:grid-cols-[1fr_auto_160px_auto_1fr_40px] gap-3 items-center bg-white dark:bg-gray-900 p-3 md:p-2 rounded-lg border border-slate-200 dark:border-gray-800 md:border-transparent md:bg-transparent md:dark:bg-transparent md:shadow-none shadow-xs"
                >
                  <div className="w-full relative">
                    <input
                      list={`source-paths-${index}`}
                      {...register(`fields.${index}.source` as const, { required: true })}
                      placeholder="ex: driver.name ou email"
                      className="w-full bg-slate-50 dark:bg-gray-800 p-2 rounded-lg border border-slate-200 dark:border-gray-700 text-sm outline-none focus:border-blue-500 transition-all text-slate-900 dark:text-white font-mono"
                    />
                    <datalist id={`source-paths-${index}`}>
                      {sourcePaths.map((path) => (
                        <option key={path} value={path} />
                      ))}
                    </datalist>
                  </div>

                  <span className="hidden md:inline text-slate-300 dark:text-gray-600 text-lg select-none">
                    <ArrowRight size={16} />
                  </span>

                  <select
                    {...register(`fields.${index}.transform` as const)}
                    className="w-full bg-slate-50 dark:bg-gray-800 p-2 rounded-lg border border-slate-200 dark:border-gray-700 text-sm outline-none text-slate-700 dark:text-gray-300 focus:border-blue-500 transition-all"
                  >
                    {TRANSFORM_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <span className="hidden md:inline text-slate-300 dark:text-gray-600 text-lg select-none">
                    <ArrowRight size={16} />
                  </span>

                  <div className="w-full relative">
                    <input
                      list={`target-paths-${index}`}
                      {...register(`fields.${index}.target` as const, { required: true })}
                      placeholder="ex: LastName ou Email"
                      className="w-full bg-slate-50 dark:bg-gray-800 p-2 rounded-lg border border-slate-200 dark:border-gray-700 text-sm outline-none focus:border-blue-500 transition-all text-slate-900 dark:text-white font-mono"
                    />
                    <datalist id={`target-paths-${index}`}>
                      {targetPaths.map((path) => (
                        <option key={path} value={path} />
                      ))}
                    </datalist>
                  </div>

                  <button
                    type="button"
                    onClick={() => remove(index)}
                    disabled={fields.length === 1}
                    className="p-2 text-slate-300 hover:text-red-500 dark:text-gray-600 dark:hover:text-red-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20"
                    title="Remover campo"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between mt-3">
              <button
                type="button"
                onClick={() => append({ source: '', target: '', transform: 'NONE' })}
                className="flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
              >
                <Plus size={13} /> Adicionar campo manualmente
              </button>

              {fields.length > 1 && (
                <button
                  type="button"
                  onClick={() => reset({ ...getValues(), fields: [{ source: '', target: '', transform: 'NONE' }] })}
                  className="text-xs text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer"
                >
                  Limpar Regras
                </button>
              )}
            </div>
          </div>

          {/* Feedback de resultado */}
          {submitStatus && (
            <div
              className={`flex items-center gap-2 text-xs rounded-lg p-3 border ${
                submitStatus.type === 'success'
                  ? 'text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900'
                  : 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900'
              }`}
            >
              {submitStatus.type === 'success' ? (
                <CheckCircle2 size={14} className="flex-shrink-0" />
              ) : (
                <AlertCircle size={14} className="flex-shrink-0" />
              )}
              {submitStatus.message}
            </div>
          )}

          <div className="flex gap-3">
            {editingMappingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingMappingId(null);
                  reset(DEFAULT_VALUES);
                }}
                className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 dark:bg-gray-800 dark:hover:bg-gray-700 text-slate-700 dark:text-gray-200 rounded-lg text-sm font-bold transition-colors cursor-pointer"
              >
                Cancelar Edição
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-green-600 hover:bg-green-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold p-3 rounded-lg transition-colors cursor-pointer shadow-xs flex items-center justify-center gap-2 text-sm"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? 'Salvando...' : editingMappingId ? 'Salvar Alterações do Mapeamento' : 'Salvar Contrato de Ingestão no Banco'}
            </button>
          </div>
        </form>
      )}

      {/* Listagem de Mapeamentos Existentes */}
      <div className="mt-12 border-t border-slate-200 dark:border-gray-800 pt-6">
        <h3 className="text-lg font-bold mb-4 text-slate-800 dark:text-gray-200">
          Mapeamentos Ativos do Projeto
        </h3>

        {loadingMappings ? (
          <div className="flex items-center justify-center py-6 text-slate-400 dark:text-gray-500 gap-2 text-sm">
            <Loader2 size={18} className="animate-spin" /> Carregando mapeamentos...
          </div>
        ) : mappings.filter(m => projectIntegrations.map(i => String(i.id)).includes(String(m.integration_id))).length === 0 ? (
          <div className="p-4 bg-slate-50 dark:bg-gray-950 rounded-xl border border-slate-200 dark:border-gray-800/60 text-center text-sm text-slate-400 dark:text-gray-500">
            Nenhum contrato de mapeamento cadastrado para este projeto.
          </div>
        ) : (
          <div className="space-y-4">
            {mappings
              .filter(m => projectIntegrations.map(i => String(i.id)).includes(String(m.integration_id)))
              .map((m) => {
                const integrationName = projectIntegrations.find(
                  (i) => String(i.id) === String(m.integration_id)
                )?.name || 'Conexão Desconhecida';
                
                const fieldsRules = m.rules?.fields || [];
                const targetObject = m.rules?.target_object;
                const isExpanded = expandedMappingId === m.id;

                return (
                  <div
                    key={m.id}
                    className="bg-slate-50 dark:bg-gray-950 rounded-xl border border-slate-200 dark:border-gray-800 overflow-hidden transition-all duration-200 shadow-xs"
                  >
                    {/* Linha Resumo - Botão Gatilho do Acordeão */}
                    <button
                      type="button"
                      onClick={() => setExpandedMappingId(isExpanded ? null : m.id)}
                      className="w-full text-left p-4 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-100/50 dark:hover:bg-gray-900/40 transition-colors"
                    >
                      <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-3 gap-3 md:items-center">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                            {m.name}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-gray-400 font-mono">
                          Gatilho: <span className="text-blue-600 dark:text-blue-400">{m.event_type}</span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-gray-400">
                          Destino: <span className="font-semibold text-slate-700 dark:text-gray-300">{integrationName}</span>
                          {targetObject && <span className="ml-1 text-[10px] bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded">{targetObject}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className="text-xs text-slate-400">
                          {fieldsRules.length} {fieldsRules.length === 1 ? 'regra' : 'regras'}
                        </span>
                        {isExpanded ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
                      </div>
                    </button>

                    {/* Detalhes Expansíveis */}
                    {isExpanded && (
                      <div className="p-4 border-t border-slate-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-4">
                        <div className="space-y-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                            Regras de Mapeamento de Campos
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {fieldsRules.map((rule, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-gray-950 border border-slate-200 dark:border-gray-800 text-xs font-mono"
                              >
                                <span className="text-slate-700 dark:text-gray-300">{rule.source}</span>
                                <div className="flex items-center gap-1.5 text-slate-400">
                                  {rule.transform && (
                                    <span className="text-[10px] bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 px-1 py-0.5 rounded font-sans">
                                      {rule.transform}
                                    </span>
                                  )}
                                  <ArrowRight size={12} />
                                </div>
                                <span className="text-blue-600 dark:text-blue-400 font-bold">{rule.target}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {(user?.role === 'master_admin' || user?.role === 'admin_customer') && (
                          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-gray-800/80">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(m)}
                              className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Editar Contrato
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMapping(m.id)}
                              className="px-3 py-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/60 text-red-600 dark:text-red-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Excluir Contrato
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}