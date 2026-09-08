// src/pages/Projects.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '@/store/authStore';
import { api } from '@/api/api';
import { Eye, EyeOff, Copy, CheckCircle2, FolderPlus, Loader2, AlertCircle } from 'lucide-react';

interface Project {
  id: string;
  name: string;
  api_key: string;
}

export function Projects() {
  const { activeProjectId, setActiveProject, user } = useAuthStore();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [revealedId, setRevealedId] = useState<string | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Criação de novo projeto
  const [showNewForm, setShowNewForm] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/api/v1/projects');
      setProjects(res.data);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } } };
      setError(apiErr.response?.data?.error || 'Não foi possível carregar os projetos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProjects();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchProjects]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    setCreating(true);
    try {
      const res = await api.post('/api/v1/projects', { project: { name: newProjectName } });
      setProjects((prev) => [...prev, res.data]);
      setNewProjectName('');
      setShowNewForm(false);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } } };
      setError(apiErr.response?.data?.error || 'Falha ao criar projeto.');
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = (key: string, id: string) => {
    navigator.clipboard.writeText(key);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white dark:bg-gray-900 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-gray-800 shadow-sm transition-all duration-200">
      <div className="flex justify-between items-center mb-6 border-b border-slate-200 dark:border-gray-800 pb-3">
        <div>
          <h2 className="text-xl font-bold">Fase 1 — Projetos de Ingestão</h2>
          <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
            Selecione um projeto ativo para desbloquear os conectores do pipeline.
          </p>
        </div>
        {(user?.role === 'master_admin' || user?.role === 'admin_customer') && (
          <button
            onClick={() => setShowNewForm((v) => !v)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs px-3 py-2 rounded-lg transition-colors cursor-pointer shadow-xs"
          >
            <FolderPlus size={16} /> Novo Projeto
          </button>
        )}
      </div>

      {/* Formulário inline de criação */}
      {showNewForm && (
        <form
          onSubmit={handleCreateProject}
          className="mb-5 flex gap-3 items-center bg-slate-50 dark:bg-gray-950 border border-slate-200 dark:border-gray-800 rounded-xl p-4"
        >
          <input
            type="text"
            required
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            placeholder="Nome do novo projeto"
            className="flex-1 bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg p-2 text-sm outline-none focus:border-blue-500 transition-all"
          />
          <button
            type="submit"
            disabled={creating}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-bold text-xs px-4 py-2 rounded-lg cursor-pointer transition-all"
          >
            {creating && <Loader2 size={14} className="animate-spin" />}
            Criar
          </button>
          <button
            type="button"
            onClick={() => setShowNewForm(false)}
            className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-gray-200 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
        </form>
      )}

      {/* Estados de carregamento e erro */}
      {loading && (
        <div className="flex items-center justify-center py-12 text-slate-400 dark:text-gray-500 gap-2 text-sm">
          <Loader2 size={18} className="animate-spin" /> Carregando projetos...
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-lg p-3 mb-4">
          <AlertCircle size={14} className="flex-shrink-0" />
          {error}
        </div>
      )}

      {!loading && !error && projects.length === 0 && (
        <div className="text-center py-12 text-slate-400 dark:text-gray-500 text-sm">
          Nenhum projeto encontrado. Crie o primeiro projeto acima.
        </div>
      )}

      <div className="space-y-4">
        {projects.map((proj) => {
          const isSelected = activeProjectId === proj.id;
          const isRevealed = revealedId === proj.id;
          const isCopied = copiedId === proj.id;

          return (
            <div
              key={proj.id}
              className={`p-5 rounded-xl border transition-all ${
                isSelected
                  ? 'bg-slate-50 dark:bg-gray-950 border-blue-600 shadow-md'
                  : 'bg-white dark:bg-gray-950/40 border-slate-200 dark:border-gray-800 hover:border-slate-300 dark:hover:border-gray-700'
              }`}
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-semibold text-base text-slate-900 dark:text-white">{proj.name}</h3>
                  <span className="text-[10px] text-slate-400 dark:text-gray-500 font-mono">ID: {proj.id}</span>
                </div>
                <button
                  onClick={() => setActiveProject(proj.id)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white cursor-default shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-slate-700 dark:text-gray-300'
                  }`}
                >
                  {isSelected ? '✓ Escopo Ativo' : 'Ativar Projeto'}
                </button>
              </div>

              <div className="mt-4 bg-slate-100 dark:bg-gray-900 p-3 rounded-lg border border-slate-200 dark:border-gray-800 flex items-center justify-between gap-4">
                <div className="flex flex-col gap-1 w-full">
                  <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-gray-500 tracking-wider">
                    Cabeçalho HTTP (X-API-KEY)
                  </span>
                  {(user?.role === 'master_admin' || user?.role === 'admin_customer') ? (
                    <span className="font-mono text-sm text-slate-700 dark:text-gray-300 block select-all truncate">
                      {isRevealed ? proj.api_key : 'p_xxxx_••••••••••••••••••••••••••••••••'}
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-slate-400 dark:text-gray-500 block truncate italic">
                      Apenas administradores podem visualizar ou copiar chaves de API.
                    </span>
                  )}
                </div>
                {(user?.role === 'master_admin' || user?.role === 'admin_customer') && (
                  <div className="flex gap-1">
                    <button
                      onClick={() => setRevealedId(isRevealed ? null : proj.id)}
                      className="p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                      title={isRevealed ? 'Mascarar chave' : 'Exibir chave'}
                    >
                      {isRevealed ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                    <button
                      onClick={() => handleCopy(proj.api_key, proj.id)}
                      className={`p-2 rounded-lg transition-colors cursor-pointer ${
                        isCopied
                          ? 'text-green-600 bg-green-100 dark:text-green-400 dark:bg-gray-800'
                          : 'text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-gray-800'
                      }`}
                      title="Copiar token"
                    >
                      {isCopied ? <CheckCircle2 size={16} /> : <Copy size={16} />}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}