// src/pages/MasterAdmin.tsx
import { useState } from 'react';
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
  Settings 
} from 'lucide-react';

interface MasterAdminProps {
  onNavigate: (view: string) => void;
}

interface Invoice {
  id: string;
  date: string;
  amount: number;
  status: 'paid' | 'pending' | 'overdue';
}

export function MasterAdmin({ onNavigate }: MasterAdminProps) {
  const [activeTab, setActiveTab] = useState<'metrics' | 'billing'>('metrics');
  
  // Estados para simulação de Billing
  const [billingProvider, setBillingProvider] = useState<'stripe' | 'mercadopago'>('stripe');
  const [providerConnected, setProviderConnected] = useState<boolean>(false);
  const [selectedTier, setSelectedTier] = useState<'startup' | 'enterprise'>('startup');
  const [loadingAction, setLoadingAction] = useState<boolean>(false);

  // Consumo simulado
  const totalCalls = 85230;
  const ratePerCall = 0.002;
  const calculatedCost = totalCalls * ratePerCall;

  // Faturas mockadas
  const mockInvoices: Invoice[] = [
    { id: 'INV-2026-089', date: '10/07/2026', amount: calculatedCost, status: 'pending' },
    { id: 'INV-2026-054', date: '10/06/2026', amount: 145.20, status: 'paid' },
    { id: 'INV-2026-012', date: '10/05/2026', amount: 92.15, status: 'paid' },
  ];

  /**
   * Conecta simuladamente a conta do provedor de faturamento selecionado.
   * 
   * Arguments: nenhum
   * Returns: Promise contendo void
   * Raises: nenhuma
   */
  const handleConnectProvider = async (): Promise<void> => {
    setLoadingAction(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    setProviderConnected(!providerConnected);
    setLoadingAction(false);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in text-slate-900 dark:text-white">
      
      {/* Cabeçalho do Console Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-gray-800 pb-5">
        <div>
          <h2 className="text-2xl font-black tracking-tight flex items-center gap-2">
            <ShieldAlert className="text-red-500" /> Painel de Governança Master Admin
          </h2>
          <p className="text-xs text-slate-500 dark:text-gray-400">Controle de cotas de APIs, custos recorrentes de tráfego e faturamento corporativo.</p>
        </div>
        <button 
          onClick={() => onNavigate('projects')}
          className="self-start sm:self-auto flex items-center gap-2 text-xs font-bold px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-slate-700 dark:text-gray-200 rounded-lg border border-slate-200 dark:border-gray-700 transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} /> Voltar ao Hub de Projetos
        </button>
      </div>

      {/* KPIs Rápidos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-slate-200 dark:border-gray-800 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Cota de Processamento</p>
            <h3 className="text-2xl font-bold mt-1">85.2%</h3>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-lg"><Database size={20} /></div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-slate-200 dark:border-gray-800 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Custo Acumulado</p>
            <h3 className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">${calculatedCost.toFixed(2)}</h3>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-lg"><CreditCard size={20} /></div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-slate-200 dark:border-gray-800 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Consumo da API (Mensal)</p>
            <h3 className="text-2xl font-bold mt-1">85,230 calls</h3>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-lg"><BarChart3 size={20} /></div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-slate-200 dark:border-gray-800 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Status Latência</p>
            <h3 className="text-2xl font-bold mt-1 text-amber-500">42ms</h3>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 text-amber-500 rounded-lg"><Activity size={20} /></div>
        </div>
      </div>

      {/* Alternador de Abas */}
      <div className="flex border-b border-slate-200 dark:border-gray-800">
        <button 
          onClick={() => setActiveTab('metrics')}
          className={`px-5 py-3 text-sm font-bold border-b-2 cursor-pointer transition-colors ${activeTab === 'metrics' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-gray-200'}`}
        >
          Consumo & Métricas Técnicas
        </button>
        <button 
          onClick={() => setActiveTab('billing')}
          className={`px-5 py-3 text-sm font-bold border-b-2 cursor-pointer transition-colors ${activeTab === 'billing' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-gray-200'}`}
        >
          Faturamento & Financeiro (Stripe/MP)
        </button>
      </div>

      {/* Conteúdo das Abas */}
      {activeTab === 'metrics' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card Quotas */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-900 p-6 rounded-xl border border-slate-200 dark:border-gray-800 space-y-6">
            <h3 className="text-base font-bold flex items-center gap-2"><Database size={18} className="text-blue-500" /> Quota de Entrega de Payloads</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-500">Volumetria Consumida</span>
                <span>{totalCalls.toLocaleString()} / 100,000 requisições</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-gray-800 h-3.5 rounded-full overflow-hidden">
                <div className="bg-blue-600 h-full rounded-full transition-all duration-500" style={{ width: '85.2%' }} />
              </div>
              <p className="text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-1 font-semibold">
                <AlertCircle size={12} /> Você atingiu 85% do limite. O tráfego adicional será bilhetado como consumo excedente.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-200/50 dark:border-gray-800/50 grid grid-cols-3 gap-4 text-center">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Sucesso</span>
                <p className="text-lg font-bold text-green-600 dark:text-green-400">99.85%</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Erros (Retry)</span>
                <p className="text-lg font-bold text-amber-500">0.12%</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Erros Fatais</span>
                <p className="text-lg font-bold text-red-600">0.03%</p>
              </div>
            </div>
          </div>

          {/* Card Uptime */}
          <div className="bg-white dark:bg-gray-900 p-6 rounded-xl border border-slate-200 dark:border-gray-800 space-y-4">
            <h3 className="text-base font-bold flex items-center gap-2"><Activity size={18} className="text-amber-500" /> Integridade de Conexão</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold">Salesforce Outbound</span>
                <span className="px-2 py-0.5 bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400 text-[10px] font-bold rounded">ONLINE</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold">SAP ERP Endpoint</span>
                <span className="px-2 py-0.5 bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400 text-[10px] font-bold rounded">ONLINE</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold">Webhook Target</span>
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
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card Provedor Stripe/MercadoPago */}
          <div className="bg-white dark:bg-gray-900 p-6 rounded-xl border border-slate-200 dark:border-gray-800 space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold flex items-center gap-2"><CreditCard size={18} className="text-emerald-600" /> Cobrança Recorrente</h3>
              <span className="text-[9px] font-mono text-slate-400">Sandbox Actived</span>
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
            <h3 className="text-base font-bold flex items-center gap-2"><FileText size={18} className="text-indigo-500" /> Extrato e Faturas do Cliente</h3>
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
                        ${inv.amount.toFixed(2)} <span className="text-[10px] font-normal text-slate-400">({totalCalls.toLocaleString()} calls)</span>
                      </td>
                      <td className="py-3 text-right">
                        <span className={`inline-block text-[9px] px-2 py-0.5 font-bold uppercase rounded-full ${inv.status === 'paid' ? 'bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 animate-pulse'}`}>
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
    </div>
  );
}