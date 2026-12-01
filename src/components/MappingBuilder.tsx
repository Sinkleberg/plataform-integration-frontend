// src/components/MappingBuilder.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Plus,
  Trash2,
  FileCode,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Wand2,
} from 'lucide-react';
import { api } from '@/api/api';
import { useAuthStore } from '@/store/authStore';

interface Integration {
  id: string;
  name: string;
  system_type: string;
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
  { name: 'Account', label: 'Account' },
  { name: 'Contact', label: 'Contact' },
  { name: 'Lead', label: 'Lead' },
  { name: 'Opportunity', label: 'Opportunity' },
  { name: 'Case', label: 'Case' },
  { name: 'Order', label: 'Order' },
  { name: 'Task', label: 'Task' },
];

const SAP_OBJECT_PRESETS = [
  { name: 'API_BUSINESS_PARTNER', label: 'API_BUSINESS_PARTNER' },
  { name: 'API_SALES_ORDER', label: 'API_SALES_ORDER' },
  { name: 'BAPI_CUSTOMER_CREATEFROMDATA2', label: 'BAPI_CUSTOMER_CREATEFROMDATA2' },
  { name: 'BAPI_SALESORDER_CREATEFROMDAT2', label: 'BAPI_SALESORDER_CREATEFROMDAT2' },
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
    return obj.length > 0 ? extractJsonPaths(obj[0], prefix) : [];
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

  const [mappings, setMappings] = useState<Mapping[]>([]);
  const [loadingMappings, setLoadingMappings] = useState(false);
  const [expandedMappingId, setExpandedMappingId] = useState<string | null>(null);
  const [editingMappingId, setEditingMappingId] = useState<string | null>(null);

  const [showJsonHelper, setShowJsonHelper] = useState(false);
  const [sourceJson, setSourceJson] = useState('');
  const [targetJson, setTargetJson] = useState('');
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [targetError, setTargetError] = useState<string | null>(null);
  const [sourcePaths, setSourcePaths] = useState<string[]>([]);
  const [targetPaths, setTargetPaths] = useState<string[]>([]);

  const { register, control, handleSubmit, reset, setValue, getValues } = useForm<MappingForm>({
    defaultValues: DEFAULT_VALUES,
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'fields' });

  const selectedIntegrationId = useWatch({ control, name: 'integration_id' });
  const currentTargetObject = useWatch({ control, name: 'target_object' });

  const selectedIntegration = integrations.find(
    (i) => String(i.id) === String(selectedIntegrationId),
  );

  const reloadMappings = useCallback(async () => {
    setLoadingMappings(true);
    try {
      const res = await api.get('/api/v1/mappings');
      setMappings(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Falha ao buscar mapeamentos:', err);
    } finally {
      setLoadingMappings(false);
    }
  }, []);

  useEffect(() => {
    if (!activeProjectId) return;
    let active = true;

    async function loadInitial() {
      setLoadingIntegrations(true);
      setLoadingMappings(true);
      setIntegrationError(null);
      try {
        const [intRes, mapRes] = await Promise.allSettled([
          api.get('/api/v1/integrations'),
          api.get('/api/v1/mappings'),
        ]);
        if (!active) return;

        if (intRes.status === 'fulfilled') {
          setIntegrations(Array.isArray(intRes.value.data) ? intRes.value.data : []);
        } else {
          setIntegrationError('Não foi possível carregar as conexões de saída.');
        }

        if (mapRes.status === 'fulfilled') {
          setMappings(Array.isArray(mapRes.value.data) ? mapRes.value.data : []);
        }
      } finally {
        if (active) {
          setLoadingIntegrations(false);
          setLoadingMappings(false);
        }
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, [activeProjectId]);

  const projectIntegrations = integrations.filter(
    (i) => String(i.project_id) === String(activeProjectId),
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
      setSourceError((err as Error).message);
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
      setTargetError((err as Error).message);
    }
  };

  const handleAutoMapInference = () => {
    if (sourcePaths.length === 0) {
      setSubmitStatus({
        type: 'error',
        message: 'Cole um JSON de Origem válido no Assistente de JSON primeiro.',
      });
      setShowJsonHelper(true);
      return;
    }

    const autoFields = sourcePaths.map((srcPath) => {
      const leafKey = srcPath.split('.').pop()?.toLowerCase() || '';
      let matchedTarget = '';

      if (targetPaths.length > 0) {
        const directMatch = targetPaths.find(
          (tp) =>
            tp.toLowerCase() === srcPath.toLowerCase() ||
            tp.toLowerCase().endsWith(`.${leafKey}`) ||
            tp.toLowerCase() === leafKey,
        );
        if (directMatch) matchedTarget = directMatch;
      }

      if (!matchedTarget && FUZZY_MAPPING_DICTIONARY[leafKey]) {
        matchedTarget = FUZZY_MAPPING_DICTIONARY[leafKey];
      }

      if (!matchedTarget) {
        matchedTarget = leafKey.charAt(0).toUpperCase() + leafKey.slice(1);
      }

      return { source: srcPath, target: matchedTarget, transform: 'NONE' };
    });

    if (autoFields.length > 0) {
      setValue('fields', autoFields);
      setSubmitStatus({
        type: 'success',
        message: `Auto-mapeamento concluído: ${autoFields.length} regras inferidas.`,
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
      await reloadMappings();
    } catch (err) {
      console.error(err);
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
      const needsTargetObject =
        selectedIntegration?.system_type === 'salesforce' ||
        selectedIntegration?.system_type === 'sap';

      const payload = {
        mapping: {
          name: data.name,
          event_type: data.event_type,
          integration_id: data.integration_id,
          rules: {
            target_object: needsTargetObject ? data.target_object : data.target_object || null,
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
        setSubmitStatus({ type: 'success', message: 'Contrato de mapeamento atualizado.' });
        setEditingMappingId(null);
      } else {
        await api.post('/api/v1/mappings', payload);
        setSubmitStatus({ type: 'success', message: 'Contrato de mapeamento salvo.' });
      }
      reset(DEFAULT_VALUES);
      setSourceJson('');
      setTargetJson('');
      setSourcePaths([]);
      setTargetPaths([]);
      await reloadMappings();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setSubmitStatus({
        type: 'error',
        message: apiErr.response?.data?.error || apiErr.message || 'Falha ao salvar contrato.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const isWritable = user?.role === 'master_admin' || user?.role === 'admin_customer';
  const showTargetObjectField =
    selectedIntegration &&
    (selectedIntegration.system_type === 'salesforce' ||
      selectedIntegration.system_type === 'sap');

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="border-b border-[var(--border-hairline)] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[var(--ink-primary)]">
            Builder de Mapeamentos (JSONB Contract)
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-1">
            Defina regras declarativas de extração e transformação para cada conector.
          </p>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-widest px-2.5 py-1 border border-[var(--border-hairline)] text-[var(--ink-muted)] self-start">
          Auto-Map Active
        </span>
      </div>

      {integrationError && (
        <div className="border border-[var(--state-danger)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--state-danger)] flex items-center gap-2">
          <AlertCircle size={14} />
          <span>{integrationError}</span>
        </div>
      )}

      {loadingIntegrations ? (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center font-mono text-xs text-[var(--ink-secondary)]">
          CARREGANDO CONEXÕES DE DESTINO...
        </div>
      ) : projectIntegrations.length === 0 ? (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 text-xs text-[var(--ink-secondary)]">
          <strong className="text-[var(--ink-primary)]">Nenhuma conexão de saída criada.</strong>{' '}
          Cadastre uma conexão em <strong>Conectores de Saída</strong> antes de criar mapeamentos.
        </div>
      ) : !isWritable ? (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 text-xs">
          <strong>Acesso de Leitura Ativo.</strong> Operadores visualizam contratos sem permissão de
          edição.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)] mb-1.5">
                Conexão de Destino
              </label>
              <select
                {...register('integration_id', { required: true })}
                className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none"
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
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)] mb-1.5">
                Nome do contrato
              </label>
              <input
                {...register('name', { required: true })}
                className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none"
                placeholder="Ex: Criar Lead Salesforce ou Ingerir Cliente"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)] mb-1.5">
                Gatilho (event_type)
              </label>
              <input
                {...register('event_type', { required: true })}
                className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] outline-none"
                placeholder="Ex: create_account ou delivery_completed"
              />
            </div>

            {showTargetObjectField && (
              <div className="space-y-2">
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">
                  {selectedIntegration.system_type === 'salesforce'
                    ? 'Objeto Alvo (Salesforce SObject)'
                    : 'Objeto Alvo (SAP Service Endpoint/Table)'}
                </label>
                <input
                  {...register('target_object', { required: true })}
                  className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] outline-none"
                  placeholder={
                    selectedIntegration.system_type === 'salesforce'
                      ? 'Ex: Account, Lead, Contact'
                      : 'Ex: API_BUSINESS_PARTNER'
                  }
                />
                <div className="flex flex-wrap gap-1.5">
                  {(selectedIntegration.system_type === 'salesforce'
                    ? SALESFORCE_SOBJECT_PRESETS
                    : SAP_OBJECT_PRESETS
                  ).map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => setValue('target_object', preset.name)}
                      className={`px-2.5 py-1 border font-mono text-[11px] cursor-pointer ${
                        currentTargetObject === preset.name
                          ? 'bg-[var(--bg-inverted)] text-[var(--ink-inverted)] border-[var(--bg-inverted)]'
                          : 'border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* JSON Helper */}
          <div className="border-t border-[var(--border-hairline)] pt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowJsonHelper((v) => !v)}
              className="font-mono text-xs uppercase tracking-wider text-[var(--ink-primary)] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileCode size={14} />
              <span>{showJsonHelper ? 'Ocultar Assistente JSON' : 'Assistente de JSON'}</span>
            </button>

            <button
              type="button"
              onClick={handleAutoMapInference}
              className="px-3 py-1.5 border border-[var(--border-strong)] hover:border-[var(--ink-primary)] font-mono text-xs uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Wand2 size={13} />
              <span>Auto-Mapear Campos</span>
            </button>
          </div>

          {showJsonHelper && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border border-[var(--border-hairline)] bg-[var(--bg-ground)] p-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] mb-1.5">
                  JSON Origem ({sourcePaths.length} chaves)
                </label>
                <textarea
                  value={sourceJson}
                  onChange={handleSourceJsonChange}
                  rows={4}
                  className="w-full bg-[var(--bg-surface)] border border-[var(--border-strong)] p-2.5 font-mono text-xs outline-none"
                  placeholder='{ "data": { "id": "ORD-1", "status": "paid" } }'
                />
                {sourceError && <p className="text-[11px] text-[var(--state-danger)] mt-1">{sourceError}</p>}
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] mb-1.5">
                  JSON Destino ({targetPaths.length} chaves)
                </label>
                <textarea
                  value={targetJson}
                  onChange={handleTargetJsonChange}
                  rows={4}
                  className="w-full bg-[var(--bg-surface)] border border-[var(--border-strong)] p-2.5 font-mono text-xs outline-none"
                  placeholder='{ "external_id": "ORD-1", "status": "PAID" }'
                />
                {targetError && <p className="text-[11px] text-[var(--state-danger)] mt-1">{targetError}</p>}
              </div>
            </div>
          )}

          {/* Field Mapping Rows */}
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-ground)] p-4 space-y-3">
            <div className="font-mono text-[11px] uppercase tracking-widest text-[var(--ink-secondary)]">
              Matriz De/Para ({fields.length} {fields.length === 1 ? 'regra' : 'regras'})
            </div>

            {fields.map((item, index) => (
              <div
                key={item.id}
                className="grid grid-cols-1 md:grid-cols-[1fr_auto_170px_auto_1fr_36px] gap-2.5 items-center"
              >
                <input
                  list={`source-paths-${index}`}
                  {...register(`fields.${index}.source` as const, { required: true })}
                  placeholder="ex: data.id"
                  className="bg-[var(--bg-surface)] border border-[var(--border-strong)] px-3 py-2 font-mono text-xs outline-none"
                />
                <datalist id={`source-paths-${index}`}>
                  {sourcePaths.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>

                <ArrowRight size={14} className="hidden md:block text-[var(--ink-muted)]" />

                <select
                  {...register(`fields.${index}.transform` as const)}
                  className="bg-[var(--bg-surface)] border border-[var(--border-strong)] px-2.5 py-2 font-mono text-xs outline-none"
                >
                  {TRANSFORM_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <ArrowRight size={14} className="hidden md:block text-[var(--ink-muted)]" />

                <input
                  list={`target-paths-${index}`}
                  {...register(`fields.${index}.target` as const, { required: true })}
                  placeholder="ex: external_id"
                  className="bg-[var(--bg-surface)] border border-[var(--border-strong)] px-3 py-2 font-mono text-xs outline-none"
                />
                <datalist id={`target-paths-${index}`}>
                  {targetPaths.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>

                <button
                  type="button"
                  onClick={() => remove(index)}
                  disabled={fields.length === 1}
                  title="Remover campo"
                  className="p-2 border border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-[var(--state-danger)] disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => append({ source: '', target: '', transform: 'NONE' })}
                className="font-mono text-xs uppercase tracking-wider text-[var(--ink-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} />
                <span>Adicionar campo</span>
              </button>

              {fields.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    reset({ ...getValues(), fields: [{ source: '', target: '', transform: 'NONE' }] })
                  }
                  className="font-mono text-xs text-[var(--ink-muted)] hover:text-[var(--state-danger)] cursor-pointer"
                >
                  Limpar Regras
                </button>
              )}
            </div>
          </div>

          {submitStatus && (
            <div
              className="border p-3 font-mono text-xs flex items-center gap-2"
              style={{
                borderColor:
                  submitStatus.type === 'success' ? 'var(--state-success)' : 'var(--state-danger)',
                color:
                  submitStatus.type === 'success' ? 'var(--state-success)' : 'var(--state-danger)',
              }}
            >
              {submitStatus.type === 'success' ? (
                <CheckCircle2 size={14} />
              ) : (
                <AlertCircle size={14} />
              )}
              <span>{submitStatus.message}</span>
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
                className="px-4 py-2.5 border border-[var(--border-strong)] font-mono text-xs uppercase cursor-pointer"
              >
                Cancelar Edição
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 px-4 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] hover:opacity-90 disabled:opacity-50 font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 size={14} className="animate-spin" />}
              <span>
                {submitting
                  ? 'Salvando...'
                  : editingMappingId
                    ? 'Salvar Alterações'
                    : 'Salvar Contrato JSONB'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Active Mappings */}
      <div className="space-y-4">
        <h3 className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
          Mapeamentos Ativos do Projeto
        </h3>

        {loadingMappings ? (
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center font-mono text-xs text-[var(--ink-secondary)]">
            CARREGANDO MAPEAMENTOS...
          </div>
        ) : mappings.filter((m) =>
            projectIntegrations.map((i) => String(i.id)).includes(String(m.integration_id)),
          ).length === 0 ? (
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center font-mono text-xs text-[var(--ink-muted)]">
            Nenhum contrato de mapeamento cadastrado para este projeto.
          </div>
        ) : (
          <div className="border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {mappings
              .filter((m) =>
                projectIntegrations.map((i) => String(i.id)).includes(String(m.integration_id)),
              )
              .map((m) => {
                const integrationName =
                  projectIntegrations.find((i) => String(i.id) === String(m.integration_id))
                    ?.name || 'Conexão';
                const fieldsRules = m.rules?.fields || [];
                const targetObject = m.rules?.target_object;
                const isExpanded = expandedMappingId === m.id;

                return (
                  <div key={m.id}>
                    <button
                      type="button"
                      onClick={() => setExpandedMappingId(isExpanded ? null : m.id)}
                      className="w-full text-left p-4 flex items-center justify-between gap-4 hover:bg-[var(--bg-elevated)] cursor-pointer"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 flex-1 min-w-0 text-xs">
                        <span className="font-semibold truncate">{m.name}</span>
                        <span className="font-mono text-[var(--ink-secondary)] truncate">
                          event_type: {m.event_type}
                        </span>
                        <span className="font-mono text-[var(--ink-secondary)] truncate">
                          {integrationName}
                          {targetObject ? ` · ${targetObject}` : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--ink-muted)]">
                        <span>{fieldsRules.length} regras</span>
                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="p-4 border-t border-[var(--border-hairline)] bg-[var(--bg-ground)] space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {fieldsRules.map((rule, idx) => (
                            <div
                              key={idx}
                              className="p-2.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between font-mono text-xs"
                            >
                              <span>{rule.source}</span>
                              <span className="text-[var(--ink-muted)]">
                                {rule.transform ? `[${rule.transform}] ` : ''}→
                              </span>
                              <span className="font-semibold">{rule.target}</span>
                            </div>
                          ))}
                        </div>

                        {isWritable && (
                          <div className="flex justify-end gap-2 pt-2">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(m)}
                              className="px-3 py-1.5 border border-[var(--border-strong)] font-mono text-xs uppercase cursor-pointer"
                            >
                              Editar Contrato
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMapping(m.id)}
                              className="px-3 py-1.5 border border-[var(--state-danger)] text-[var(--state-danger)] font-mono text-xs uppercase cursor-pointer"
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
