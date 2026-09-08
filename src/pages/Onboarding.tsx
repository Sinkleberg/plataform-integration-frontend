// src/pages/Onboarding.tsx
//
// Tela de onboarding pós-OAuth exibida uma única vez após o primeiro login social.
// O usuário informa o nome da organização; o backend cria o Customer e eleva o
// usuário a master_admin. Segue os design tokens definidos em DESIGN.md.
//
import React, { useState } from 'react';
import { api } from '@/api/api';
import { useAuthStore } from '@/store/authStore';
import { Building2, ArrowRight, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

export function Onboarding() {
  const { user, setOnboardingComplete, setAuth, token } = useAuthStore();
  const [organizationName, setOrganizationName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await api.post('/api/v1/auth/onboarding', {
        onboarding: { organization_name: organizationName },
      });

      const updatedUser = {
        id: response.data.user.id ?? user!.id,
        email: user!.email,
        role: response.data.user.role as 'admin_customer' | 'master_admin' | 'regular',
        avatar_url: user?.avatar_url,
      };

      // Atualiza o store com o novo role e marca onboarding como concluído
      setAuth(token!, updatedUser, false);
      setOnboardingComplete();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { messages?: string[]; error?: string } } };
      const msgs = apiErr.response?.data?.messages;
      setError(msgs?.[0] ?? apiErr.response?.data?.error ?? 'Erro ao configurar organização. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-950 flex items-center justify-center p-6 transition-colors duration-200">
      <div className="w-full max-w-md">

        {/* Logo / Marca */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/20">
            <span className="font-extrabold text-white text-sm">H</span>
          </div>
          <div>
            <h1 className="font-extrabold text-sm tracking-widest uppercase text-slate-900 dark:text-white">
              Hub Integration
            </h1>
            <p className="text-[10px] text-slate-400 font-mono">Configuração inicial</p>
          </div>
        </div>

        {/* Card principal */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-slate-200 dark:border-gray-800 shadow-xl overflow-hidden">

          {/* Header do card */}
          <div className="p-8 pb-6 border-b border-slate-100 dark:border-gray-800">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 bg-blue-50 dark:bg-blue-950/40 rounded-lg flex items-center justify-center">
                <Building2 size={18} className="text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Crie sua organização
                </h2>
                <p className="text-xs text-slate-400">Etapa única — leva menos de 30 segundos</p>
              </div>
            </div>

            {user?.email && (
              <div className="flex items-center gap-2 mt-4 text-xs text-slate-500 dark:text-gray-400 bg-slate-50 dark:bg-gray-800/60 rounded-lg px-3 py-2">
                <CheckCircle2 size={13} className="text-green-500 flex-shrink-0" />
                <span>
                  Autenticado como <strong className="text-slate-700 dark:text-gray-200">{user.email}</strong>
                </span>
              </div>
            )}
          </div>

          {/* Formulário */}
          <form onSubmit={handleSubmit} className="p-8 space-y-6">
            <div>
              <label
                htmlFor="organization_name"
                className="block text-xs font-semibold text-slate-600 dark:text-gray-300 mb-2 uppercase tracking-wide"
              >
                Nome da Organização
              </label>
              <input
                id="organization_name"
                type="text"
                required
                autoFocus
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="Ex: Minha Empresa Ltda"
                disabled={loading}
                className="w-full bg-slate-50 dark:bg-gray-950 border border-slate-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-gray-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all disabled:opacity-50"
              />
              <p className="mt-1.5 text-[11px] text-slate-400 dark:text-gray-500">
                Será usado para identificar seu workspace na plataforma.
              </p>
            </div>

            {/* Feedback de erro */}
            {error && (
              <div className="flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/60 rounded-xl p-3.5">
                <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Botão */}
            <button
              type="submit"
              id="btn-create-organization"
              disabled={loading || organizationName.trim().length < 2}
              className="w-full flex items-center justify-center gap-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-xl text-sm shadow-md shadow-blue-600/20 transition-all active:scale-[0.98]"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Criando organização...
                </>
              ) : (
                <>
                  <ArrowRight size={16} />
                  Criar organização e acessar dashboard
                </>
              )}
            </button>

            {/* Rodapé informativo */}
            <p className="text-center text-[11px] text-slate-400 dark:text-gray-500 leading-relaxed">
              Você será promovido a <strong>Admin</strong> da sua organização
              e poderá convidar outros membros depois.
            </p>
          </form>
        </div>

        {/* Indicador de progresso */}
        <div className="flex items-center justify-center gap-2 mt-6">
          <div className="w-2 h-2 rounded-full bg-green-500" title="Autenticação concluída" />
          <div className="w-6 h-0.5 bg-slate-200 dark:bg-gray-700" />
          <div className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" title="Configurar organização" />
          <div className="w-6 h-0.5 bg-slate-200 dark:bg-gray-700" />
          <div className="w-2 h-2 rounded-full bg-slate-200 dark:bg-gray-700" title="Dashboard" />
        </div>
        <p className="text-center text-[11px] text-slate-400 dark:text-gray-500 mt-2">
          Passo 2 de 3 — Configurar organização
        </p>
      </div>
    </div>
  );
}
