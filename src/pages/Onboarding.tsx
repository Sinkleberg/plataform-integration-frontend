// src/pages/Onboarding.tsx
import React, { useState } from 'react';
import { ArrowRight, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api } from '@/api/api';
import { useAuthStore } from '@/store/authStore';

const SWATCH_COLORS = ['#E63946', '#2A9D8F', '#E9C46A', '#457B9D', '#94A3B8'];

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

      setAuth(token!, updatedUser, false);
      setOnboardingComplete();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { messages?: string[]; error?: string } } };
      const msgs = apiErr.response?.data?.messages;
      setError(
        msgs?.[0] ??
          apiErr.response?.data?.error ??
          'Erro ao configurar organização. Tente novamente.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-ground)] text-[var(--ink-primary)] flex items-center justify-center p-6">
      <div className="w-full max-w-md border border-[var(--border-strong)] bg-[var(--bg-surface)]">
        <div className="p-6 border-b border-[var(--border-hairline)] space-y-3">
          <div className="flex items-center gap-0.5" aria-hidden="true">
            {SWATCH_COLORS.map((c) => (
              <span key={c} className="h-2 w-8 inline-block" style={{ backgroundColor: c }} />
            ))}
          </div>
          <h1 className="font-display text-2xl font-bold uppercase tracking-tight">
            Crie sua Organização
          </h1>
          <p className="text-xs text-[var(--ink-secondary)]">
            Provisione seu tenant isolado para liberar projetos, chaves e conectores.
          </p>

          {user?.email && (
            <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--ink-secondary)] bg-[var(--bg-ground)] border border-[var(--border-hairline)] px-3 py-2">
              <CheckCircle2 size={13} style={{ color: 'var(--state-success)' }} />
              <span>{user.email}</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label
              htmlFor="organization_name"
              className="block font-mono text-[11px] uppercase tracking-widest text-[var(--ink-secondary)] mb-2"
            >
              NOME DA ORGANIZAÇÃO
            </label>
            <input
              id="organization_name"
              type="text"
              required
              autoFocus
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              placeholder="Ex: Acme Engineering"
              disabled={loading}
              className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] outline-none"
            />
          </div>

          {error && (
            <div className="border border-[var(--state-danger)] p-3 flex items-start gap-2 text-xs text-[var(--state-danger)]">
              <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            id="btn-create-organization"
            disabled={loading || organizationName.trim().length < 2}
            className="w-full bg-[var(--bg-inverted)] text-[var(--ink-inverted)] hover:opacity-90 disabled:opacity-50 py-3 px-4 font-mono text-xs font-semibold uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>CRIANDO ORGANIZAÇÃO...</span>
              </>
            ) : (
              <>
                <span>CRIAR ORGANIZAÇÃO</span>
                <ArrowRight size={14} />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
