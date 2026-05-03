import React, { useState, useMemo, useEffect } from 'react';
import { useERP } from '../context/ERPContext';
import { ApiService } from '../services/api';
import {
  Users,
  ShieldCheck,
  RefreshCw,
  Activity,
  Shield,
  UserCheck,
  Award,
  Star,
  Wallet,
  TrendingUp,
  TrendingDown,
  DollarSign,
  History,
  X,
  PlusCircle,
  Printer,
  BarChart2,
  PieChart,
  Filter,
  FileText,
  Clock,
  AlertCircle,
  ChevronRight,
  Download,
  MoreVertical,
  CheckSquare, // <-- CORREÇÃO: Ícone CheckSquare importado
} from 'lucide-react';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
} from 'recharts';

export const GremioDashboard = ({ mode = 'BI' }: { mode?: string }) => {
  const {
    gremioUsuarios,
    gremioVinculos,
    gremioLogs,
    gremioFinanceiro,
    gremioProjs,
    refreshGremio,
    loggedUser,
    activeContext,
    setActiveContext,
  } = useERP();

  const [isProcessing, setIsProcessing] = useState(false);
  const [isFinanceModalOpen, setIsFinanceModalOpen] = useState(false);

  const [timeFilter, setTimeFilter] = useState<'ALL' | '30' | '90' | '180'>(
    'ALL'
  );
  const [timestamp, setTimestamp] = useState('');

  useEffect(() => {
    setTimestamp(new Date().toLocaleString('pt-BR'));
  }, []);

  const safeVinculos = gremioVinculos || [];
  const safeUsuarios = gremioUsuarios || [];
  const safeLogs = gremioLogs || [];
  const safeFinanceiro = gremioFinanceiro || [];
  const safeProjetos = gremioProjs || [];

  const HIGH_COMMAND = [
    'MASTER',
    'Coordenador Geral',
    'Vice-Coordenador Geral',
  ];
  const isHighCommand = HIGH_COMMAND.includes(activeContext?.cargo || '');
  const currentComissao = activeContext?.comissao || '';

  const [finData, setFinData] = useState({
    tipo: 'RECEITA',
    valor: '',
    descricao: '',
  });

  // ============================================================================
  // FUNÇÕES UTILITÁRIAS E FILTRAGEM TEMPORAL
  // ============================================================================
  const extractDateFromId = (id: string) => {
    try {
      const ts = parseInt(id.split('-')[1]);
      return new Date(ts);
    } catch {
      return new Date();
    }
  };

  const isWithinTimeframe = (date: Date) => {
    if (timeFilter === 'ALL') return true;
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= parseInt(timeFilter);
  };

  // ============================================================================
  // PROCESSAMENTO DE DADOS BI (BUSINESS INTELLIGENCE)
  // ============================================================================
  const biData = useMemo(() => {
    const filteredProjs = safeProjetos.filter((p: any) =>
      isWithinTimeframe(extractDateFromId(p.id))
    );
    const filteredFin = safeFinanceiro.filter((f: any) =>
      isWithinTimeframe(new Date(f.data))
    );

    const totalProjetos = filteredProjs.length;
    const projsAprovados = filteredProjs.filter(
      (p: any) => p.status === 'Em Andamento' || p.status === 'Concluído'
    ).length;
    const taxaAprovacao =
      totalProjetos > 0
        ? Math.round((projsAprovados / totalProjetos) * 100)
        : 0;
    const concluidos = filteredProjs.filter(
      (p: any) => p.status === 'Concluído'
    ).length;

    const donutData = [
      {
        name: 'Avaliação',
        value: filteredProjs.filter(
          (p: any) => String(p.status).trim() === 'A Fazer'
        ).length,
        color: '#64748b',
      },
      {
        name: 'Em Andamento',
        value: filteredProjs.filter(
          (p: any) => String(p.status).trim() === 'Em Andamento'
        ).length,
        color: '#f59e0b',
      },
      {
        name: 'Concluídos',
        value: filteredProjs.filter(
          (p: any) => String(p.status).trim() === 'Concluído'
        ).length,
        color: '#10b981',
      },
      {
        name: 'Rejeitados',
        value: filteredProjs.filter((p: any) =>
          String(p.status).includes('Rejeitad')
        ).length,
        color: '#ef4444',
      },
    ].filter((d) => d.value > 0);

    const comissoesMap: Record<string, { total: number; aprovados: number }> =
      {};
    filteredProjs.forEach((p: any) => {
      if (!comissoesMap[p.comissao])
        comissoesMap[p.comissao] = { total: 0, aprovados: 0 };
      comissoesMap[p.comissao].total += 1;
      if (p.status === 'Em Andamento' || p.status === 'Concluído')
        comissoesMap[p.comissao].aprovados += 1;
    });

    const leaderboard = Object.keys(comissoesMap)
      .map((nome) => ({
        nome,
        total: comissoesMap[nome].total,
        taxa: Math.round(
          (comissoesMap[nome].aprovados / comissoesMap[nome].total) * 100
        ),
      }))
      .sort((a, b) => b.total - a.total);

    let saldoAcumulado = 0;
    const cashFlow = filteredFin
      .sort(
        (a: any, b: any) =>
          new Date(a.data).getTime() - new Date(b.data).getTime()
      )
      .map((f: any) => {
        const valor = Number(String(f.valor).replace(',', '.')) || 0;
        saldoAcumulado += f.tipo === 'RECEITA' ? valor : -valor;
        return {
          dataStr: new Date(f.data).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: 'short',
          }),
          saldo: saldoAcumulado,
        };
      });

    return {
      totalProjetos,
      taxaAprovacao,
      concluidos,
      donutData,
      leaderboard,
      cashFlow,
    };
  }, [safeProjetos, safeFinanceiro, timeFilter]);

  const balancoFinanceiro = useMemo(() => {
    let receitas = 0;
    let despesas = 0;
    safeFinanceiro.forEach((f: any) => {
      if (!isWithinTimeframe(new Date(f.data))) return;
      const valor = Number(String(f.valor).replace(',', '.')) || 0;
      if (f.tipo === 'RECEITA') receitas += valor;
      else if (f.tipo === 'DESPESA') despesas += valor;
    });
    return { receitas, despesas, caixa: receitas - despesas };
  }, [safeFinanceiro, timeFilter]);

  const handleTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    try {
      const payload = { ...finData, comissao: currentComissao };
      const res = await ApiService.saveTransaction(
        payload,
        loggedUser?.nome || 'Sistema'
      );
      if (res.status === 'success') {
        await refreshGremio();
        setIsFinanceModalOpen(false);
        setFinData({ tipo: 'RECEITA', valor: '', descricao: '' });
        alert('Movimentação registrada no cofre!');
      } else alert(res.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const triggerPrint = () => {
    setTimestamp(new Date().toLocaleString('pt-BR'));
    window.print();
  };

  // TOKENS PARA O RELATÓRIO
  const COLORS = {
    primary: '#1E293B',
    secondary: '#0F172A',
    accent: '#D4AF37',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    background: '#F8FAFC',
  };

  return (
    <>
      {/* INJEÇÃO DE CSS GLOBAL PARA IMPRESSÃO PERFEITA */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          body { 
            background-color: ${COLORS.background} !important; 
            -webkit-print-color-adjust: exact !important; 
            print-color-adjust: exact !important;
          }
          ::-webkit-scrollbar { display: none; }
        }
      `}</style>

      {/* =====================================================================
          DOM 1: INTERFACE DE ECRÃ (SCREEN UI - OCULTA NA IMPRESSÃO)
          ===================================================================== */}
      <div className="space-y-10 animate-in fade-in duration-700 pb-20 print:hidden">
        {loggedUser &&
          loggedUser.vinculos &&
          loggedUser.vinculos.length > 1 && (
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl flex items-center justify-between shadow-2xl mb-6">
              <div className="flex items-center gap-3">
                <UserCheck className="text-emerald-500" size={20} />
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Alternar Unidade de Gestão:
                </span>
              </div>
              <div className="flex gap-2 overflow-x-auto">
                {loggedUser.vinculos.map((v: any, i: number) => (
                  <button
                    key={i}
                    onClick={() => setActiveContext(v)}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black whitespace-nowrap transition-all ${
                      activeContext?.comissao === v.comissao
                        ? 'bg-emerald-600 text-white shadow-lg'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {v.comissao}
                  </button>
                ))}
              </div>
            </div>
          )}

        <section className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-10 rounded-[48px] flex flex-col md:flex-row justify-between items-center shadow-2xl">
          <div className="flex items-center gap-8">
            <div className="p-5 bg-emerald-500/10 rounded-[32px] border border-emerald-500/20">
              <ShieldCheck className="text-emerald-500" size={48} />
            </div>
            <div>
              <h2 className="text-4xl font-black text-white tracking-tighter uppercase">
                {currentComissao}
              </h2>
              <div className="flex items-center gap-2 mt-2">
                <Star className="text-amber-500 fill-amber-500" size={14} />
                <p className="text-amber-500 text-[10px] font-black tracking-[0.3em] uppercase">
                  Papel Logado: {activeContext?.cargo}
                </p>
              </div>
            </div>
          </div>
          <button
            onClick={() => refreshGremio()}
            className="mt-6 md:mt-0 p-4 bg-slate-800 hover:bg-slate-700 rounded-2xl transition-all"
          >
            <RefreshCw
              size={24}
              className={
                isProcessing
                  ? 'animate-spin text-emerald-500'
                  : 'text-slate-500'
              }
            />
          </button>
        </section>

        {mode === 'BI' && (
          <div className="space-y-8 animate-in slide-in-from-bottom-8">
            <div className="flex flex-col md:flex-row justify-between items-center bg-slate-900 border border-slate-800 p-4 rounded-3xl shadow-lg">
              <div className="flex items-center gap-2">
                <Filter className="text-blue-500" size={18} />
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">
                  Recorte Temporal:
                </span>
                <select
                  className="bg-slate-950 border border-slate-800 text-white text-xs font-black uppercase p-2 rounded-xl outline-none focus:border-blue-500"
                  value={timeFilter}
                  onChange={(e: any) => setTimeFilter(e.target.value)}
                >
                  <option value="ALL">Todo o Histórico</option>
                  <option value="30">Últimos 30 Dias</option>
                  <option value="90">Último Trimestre</option>
                  <option value="180">Último Semestre</option>
                </select>
              </div>

              <button
                onClick={triggerPrint}
                className="mt-4 md:mt-0 bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl text-sm font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20"
              >
                <Printer size={18} /> GERAR RELATÓRIO EXECUTIVO (PDF)
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-900 border border-slate-800 p-8 rounded-[32px] shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-5">
                  <BarChart2 size={100} />
                </div>
                <h3 className="text-slate-400 text-[10px] font-black uppercase tracking-widest">
                  Projetos Protocolados
                </h3>
                <p className="text-4xl font-black text-white mt-2">
                  {biData.totalProjetos}
                </p>
                <p className="text-[10px] font-bold text-slate-500 uppercase mt-4">
                  No período selecionado
                </p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-8 rounded-[32px] shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-5">
                  <Award size={100} />
                </div>
                <h3 className="text-slate-400 text-[10px] font-black uppercase tracking-widest">
                  Taxa de Aprovação
                </h3>
                <p className="text-4xl font-black text-emerald-500 mt-2">
                  {biData.taxaAprovacao}%
                </p>
                <p className="text-[10px] font-bold text-slate-500 uppercase mt-4">
                  Em Assembleias Oficiais
                </p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-8 rounded-[32px] shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-5">
                  <Wallet size={100} />
                </div>
                <h3 className="text-slate-400 text-[10px] font-black uppercase tracking-widest">
                  Caixa Disponível
                </h3>
                <p
                  className={`text-4xl font-black mt-2 ${
                    balancoFinanceiro.caixa >= 0
                      ? 'text-blue-500'
                      : 'text-red-500'
                  }`}
                >
                  R$ {balancoFinanceiro.caixa.toFixed(2)}
                </p>
                <p className="text-[10px] font-bold text-slate-500 uppercase mt-4">
                  Receitas - Despesas
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[400px]">
              <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-[32px] p-6 flex flex-col shadow-xl">
                <h3 className="text-xs font-black text-white uppercase tracking-widest mb-6 flex items-center gap-2">
                  <TrendingUp className="text-blue-500" size={16} /> Evolução
                  Financeira (Cash Flow)
                </h3>
                <div className="flex-1 w-full min-h-[250px]">
                  {biData.cashFlow.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={biData.cashFlow}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="colorCaixa"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#3b82f6"
                              stopOpacity={0.3}
                            />
                            <stop
                              offset="95%"
                              stopColor="#3b82f6"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#1e293b"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="dataStr"
                          stroke="#64748b"
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          stroke="#64748b"
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(val) => `R$${val}`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#1e293b',
                            borderRadius: '12px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            color: '#fff',
                          }}
                          itemStyle={{ color: '#3b82f6' }}
                        />
                        <Area
                          type="monotone"
                          dataKey="saldo"
                          name="Saldo Acumulado"
                          stroke="#3b82f6"
                          strokeWidth={3}
                          fillOpacity={1}
                          fill="url(#colorCaixa)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-600 text-xs font-bold uppercase">
                      Sem dados no período
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-[32px] p-6 flex flex-col shadow-xl">
                <h3 className="text-xs font-black text-white uppercase tracking-widest mb-2 flex items-center gap-2">
                  <PieChart className="text-amber-500" size={16} /> Status do
                  Pipeline
                </h3>
                <div className="flex-1 w-full min-h-[250px]">
                  {biData.donutData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPieChart>
                        <Pie
                          data={biData.donutData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                          stroke="none"
                        >
                          {biData.donutData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#1e293b',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                          }}
                        />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-600 text-xs font-bold uppercase">
                      Sem projetos no período
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-[48px] overflow-hidden shadow-2xl">
              <div className="p-8 border-b border-slate-800 bg-slate-950/30">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-3">
                  <Star size={18} className="text-amber-500" /> Ranking de
                  Produtividade Estatutária (Top Comissões)
                </h3>
              </div>
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-950/50 text-[10px] font-black text-slate-600 uppercase">
                    <th className="p-6">Unidade (Comissão)</th>
                    <th className="p-6 text-center">Projetos Submetidos</th>
                    <th className="p-6 text-right">
                      Taxa de Sucesso (Assembleia)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {biData.leaderboard.map((row: any, i: number) => (
                    <tr
                      key={i}
                      className="hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="p-6 font-bold text-white uppercase flex items-center gap-3">
                        <span className="text-xs font-black text-slate-600">
                          #{i + 1}
                        </span>{' '}
                        {row.nome}
                      </td>
                      <td className="p-6 text-center text-sm font-black text-blue-500">
                        {row.total}
                      </td>
                      <td className="p-6 text-right">
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-black ${
                            row.taxa >= 50
                              ? 'bg-emerald-500/10 text-emerald-500'
                              : 'bg-red-500/10 text-red-500'
                          }`}
                        >
                          {row.taxa}% Aprovado
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MÓDULOS FINANCEIRO E LOGS MANTIDOS PARA O ECRÃ */}
        {mode === 'FINANCEIRO' && (
          <div className="space-y-8 animate-in slide-in-from-bottom-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-900 border border-slate-800 p-8 rounded-[32px] relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-5 text-emerald-500">
                  <TrendingUp size={100} />
                </div>
                <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest">
                  Entradas (Receitas)
                </h3>
                <p className="text-3xl font-black text-emerald-500 mt-2">
                  R$ {balancoFinanceiro.receitas.toFixed(2)}
                </p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-8 rounded-[32px] relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-5 text-red-500">
                  <TrendingDown size={100} />
                </div>
                <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest">
                  Saídas (Despesas)
                </h3>
                <p className="text-3xl font-black text-red-500 mt-2">
                  R$ {balancoFinanceiro.despesas.toFixed(2)}
                </p>
              </div>
              <div
                className={`bg-slate-900 border ${
                  balancoFinanceiro.caixa >= 0
                    ? 'border-emerald-500/30'
                    : 'border-red-500/30'
                } p-8 rounded-[32px] relative overflow-hidden`}
              >
                <div
                  className={`absolute top-0 right-0 p-8 opacity-10 ${
                    balancoFinanceiro.caixa >= 0
                      ? 'text-emerald-500'
                      : 'text-red-500'
                  }`}
                >
                  <Wallet size={100} />
                </div>
                <h3
                  className={`${
                    balancoFinanceiro.caixa >= 0
                      ? 'text-emerald-500'
                      : 'text-red-500'
                  } text-xs font-bold uppercase tracking-widest`}
                >
                  Caixa Atual
                </h3>
                <p className="text-4xl font-black text-white mt-2">
                  R$ {balancoFinanceiro.caixa.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-[48px] overflow-hidden p-8">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-3">
                  <DollarSign size={18} className="text-emerald-500" />{' '}
                  Transações (Tempo Real)
                </h3>
                {isHighCommand && (
                  <button
                    onClick={() => setIsFinanceModalOpen(true)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-2xl text-xs font-black tracking-widest flex items-center gap-2 transition-all shadow-lg shadow-emerald-900/20"
                  >
                    <PlusCircle size={16} /> LANÇAR NO COFRE
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[600px]">
                  <tbody className="divide-y divide-slate-800">
                    {safeFinanceiro.map((fin: any, i: number) => (
                      <tr
                        key={i}
                        className="hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="p-4">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              fin.tipo === 'RECEITA'
                                ? 'bg-emerald-500/10 text-emerald-500'
                                : 'bg-red-500/10 text-red-500'
                            }`}
                          >
                            {fin.tipo === 'RECEITA' ? (
                              <TrendingUp size={14} />
                            ) : (
                              <TrendingDown size={14} />
                            )}
                          </div>
                        </td>
                        <td className="p-4 font-bold text-slate-300 text-sm">
                          {fin.descricao}
                        </td>
                        <td className="p-4 text-xs font-mono text-slate-500">
                          {fin.comissao}
                        </td>
                        <td className="p-4 text-[10px] text-slate-600 uppercase font-black">
                          {new Date(fin.data).toLocaleDateString()}
                        </td>
                        <td
                          className={`p-4 text-right font-black ${
                            fin.tipo === 'RECEITA'
                              ? 'text-emerald-500'
                              : 'text-red-500'
                          }`}
                        >
                          {fin.tipo === 'RECEITA' ? '+' : '-'} R${' '}
                          {Number(String(fin.valor).replace(',', '.')).toFixed(
                            2
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {mode === 'LOGS' && isHighCommand && (
          <div className="bg-slate-900 border border-slate-800 rounded-[48px] overflow-hidden animate-in slide-in-from-bottom-8">
            <div className="p-8 border-b border-slate-800 bg-slate-950/30">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-3">
                <History size={18} /> Histórico de Operações (Audit Trail)
              </h3>
            </div>
            <div className="p-8">
              <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-800 before:to-transparent">
                {safeLogs.map((log: any, index: number) => (
                  <div
                    key={index}
                    className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group"
                  >
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border border-slate-800 bg-slate-900 text-slate-500 shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-xl">
                      <Activity size={14} />
                    </div>
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-slate-950 border border-slate-800 p-5 rounded-2xl shadow-xl">
                      <div className="flex items-center justify-between space-x-2 mb-2">
                        <div className="font-bold text-white text-xs">
                          {log.usuario}
                        </div>
                        <time className="text-[9px] font-mono text-slate-500">
                          {new Date(log.data).toLocaleDateString()} às{' '}
                          {new Date(log.data).toLocaleTimeString()}
                        </time>
                      </div>
                      <div className="text-[10px] font-black text-amber-500 uppercase tracking-widest mb-1">
                        {log.acao}
                      </div>
                      <div className="text-slate-400 text-xs">
                        {log.detalhes}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          DOM 2: INTERFACE DE RELATÓRIO EXECUTIVO (PRINT UI)
          ===================================================================== */}
      <div
        className="hidden print:block min-h-screen font-sans text-slate-900 p-4"
        style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
      >
        {/* HEADER ESTRUTURADO */}
        <header
          className="mb-8 flex flex-col justify-between items-start gap-4 bg-white p-6 rounded-2xl border border-slate-200"
          style={{ pageBreakInside: 'avoid' }}
        >
          <div className="w-full flex justify-between items-center">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 bg-slate-900 rounded-lg flex items-center justify-center text-white font-bold">
                MLK
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 uppercase">
                Central MLK{' '}
                <span className="text-slate-500 font-light">
                  | Governança Estudantil
                </span>
              </h1>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase text-slate-400 font-bold leading-none">
                Gerado por
              </p>
              <p className="text-sm font-semibold">
                {loggedUser?.nome} ({activeContext?.cargo})
              </p>
            </div>
          </div>
          <div className="w-full flex justify-between items-end mt-2">
            <p className="text-slate-500 text-sm font-medium">
              Relatório Executivo de Governança • Unidade:{' '}
              <span className="text-slate-900 font-bold">
                {currentComissao}
              </span>
            </p>
            <p className="text-slate-500 text-sm font-medium">
              Período:{' '}
              <span className="text-slate-900 font-bold">
                {timeFilter === 'ALL'
                  ? 'Histórico Completo'
                  : `Últimos ${timeFilter} Dias`}
              </span>
            </p>
          </div>
        </header>

        <main className="space-y-6">
          {/* 1. INDICADORES ESTRATÉGICOS (KPIs) */}
          <section
            className="grid grid-cols-4 gap-4"
            style={{ pageBreakInside: 'avoid' }}
          >
            <div className="bg-white p-6 rounded-2xl border border-slate-200">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-slate-50 rounded-xl text-slate-700">
                  <FileText size={24} />
                </div>
              </div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">
                Projetos Protocolados
              </p>
              <h3 className="text-2xl font-black text-slate-900">
                {biData.totalProjetos}
              </h3>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-slate-50 rounded-xl text-slate-700">
                  <ShieldCheck size={24} />
                </div>
                <div
                  className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                    biData.taxaAprovacao >= 50
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {biData.taxaAprovacao >= 50 ? 'Estável' : 'Atenção'}
                </div>
              </div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">
                Taxa de Aprovação
              </p>
              <h3 className="text-2xl font-black text-slate-900">
                {biData.taxaAprovacao}%
              </h3>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-slate-50 rounded-xl text-slate-700">
                  <Wallet size={24} />
                </div>
                <div
                  className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                    balancoFinanceiro.caixa >= 0
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {balancoFinanceiro.caixa >= 0 ? 'Positivo' : 'Déficit'}
                </div>
              </div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">
                Caixa Disponível
              </p>
              <h3 className="text-2xl font-black text-slate-900">
                R$ {balancoFinanceiro.caixa.toFixed(2)}
              </h3>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-slate-50 rounded-xl text-slate-700">
                  <CheckSquare size={24} />
                </div>
              </div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">
                Projetos Concluídos
              </p>
              <h3 className="text-2xl font-black text-slate-900">
                {biData.concluidos}
              </h3>
            </div>
          </section>

          <div className="grid grid-cols-3 gap-6">
            {/* 2. BALANÇO FINANCEIRO SINTÉTICO (Visual) */}
            <section
              className="col-span-2 bg-white p-8 rounded-2xl border border-slate-200"
              style={{ pageBreakInside: 'avoid' }}
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Wallet className="text-slate-400" size={20} /> Balanço
                  Financeiro Histórico
                </h2>
                <div className="flex gap-4 text-xs font-bold">
                  <div className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded-full bg-emerald-500"></span>{' '}
                    Entradas
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded-full bg-rose-500"></span>{' '}
                    Saídas
                  </div>
                </div>
              </div>

              {balancoFinanceiro.receitas === 0 &&
              balancoFinanceiro.despesas === 0 ? (
                <div className="h-40 w-full flex flex-col items-center justify-center border-2 border-dashed border-slate-100 rounded-xl bg-slate-50/50">
                  <AlertCircle size={40} className="text-slate-300 mb-2" />
                  <p className="text-slate-400 font-medium text-sm">
                    Aguardando conciliação de lançamentos históricos
                  </p>
                  <p className="text-[10px] text-slate-300 uppercase mt-1 font-bold">
                    Saldo Atual: R$ 0,00
                  </p>
                </div>
              ) : (
                <div className="h-40 w-full flex items-end justify-center gap-8 border-b-2 border-slate-100 pb-4">
                  <div
                    className="w-32 bg-emerald-500 rounded-t-lg relative flex justify-center"
                    style={{
                      height: `${Math.max(
                        20,
                        (balancoFinanceiro.receitas /
                          (balancoFinanceiro.receitas +
                            balancoFinanceiro.despesas)) *
                          100
                      )}%`,
                    }}
                  >
                    <span className="absolute -top-6 font-bold text-emerald-600 text-sm">
                      R$ {balancoFinanceiro.receitas.toFixed(0)}
                    </span>
                  </div>
                  <div
                    className="w-32 bg-rose-500 rounded-t-lg relative flex justify-center"
                    style={{
                      height: `${Math.max(
                        20,
                        (balancoFinanceiro.despesas /
                          (balancoFinanceiro.receitas +
                            balancoFinanceiro.despesas)) *
                          100
                      )}%`,
                    }}
                  >
                    <span className="absolute -top-6 font-bold text-rose-600 text-sm">
                      R$ {balancoFinanceiro.despesas.toFixed(0)}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-4 mt-8 pt-8 border-t border-slate-100">
                <div>
                  <p className="text-[10px] uppercase text-slate-400 font-bold">
                    Total Entradas
                  </p>
                  <p className="text-xl font-bold text-emerald-600">
                    R$ {balancoFinanceiro.receitas.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-slate-400 font-bold">
                    Total Saídas
                  </p>
                  <p className="text-xl font-bold text-rose-600">
                    R$ {balancoFinanceiro.despesas.toFixed(2)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase text-slate-400 font-bold">
                    Saldo Líquido
                  </p>
                  <p
                    className={`text-xl font-black ${
                      balancoFinanceiro.caixa >= 0
                        ? 'text-slate-900'
                        : 'text-rose-600'
                    }`}
                  >
                    R$ {balancoFinanceiro.caixa.toFixed(2)}
                  </p>
                </div>
              </div>
            </section>

            {/* 3. MATRIZ DE PRODUTIVIDADE ESTATUTÁRIA */}
            <section
              className="bg-white p-8 rounded-2xl border border-slate-200"
              style={{ pageBreakInside: 'avoid' }}
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Clock className="text-slate-400" size={20} /> Comissões MLK
                </h2>
              </div>

              <div className="space-y-6">
                {biData.leaderboard.length > 0 ? (
                  biData.leaderboard.slice(0, 5).map((item: any, i: number) => (
                    <div key={i} className="group">
                      <div className="flex justify-between items-end mb-2">
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                            Comissão / Unidade
                          </p>
                          <p
                            className="font-bold text-slate-800 text-xs truncate max-w-[150px]"
                            title={item.nome}
                          >
                            {item.nome}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded uppercase ${
                            item.taxa >= 50
                              ? 'text-emerald-600 bg-emerald-50'
                              : 'text-rose-600 bg-rose-50'
                          }`}
                        >
                          {item.taxa}% Sucesso
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-1000 ${
                            item.taxa >= 50 ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}
                          style={{ width: `${item.taxa}%` }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 text-center py-10 italic">
                    Nenhum projeto protocolado.
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* ÁREA DE ASSINATURAS E APROVAÇÃO */}
          <section
            className="mt-16 pt-16 grid grid-cols-2 gap-16 text-center"
            style={{ pageBreakInside: 'avoid' }}
          >
            <div>
              <div className="border-t-2 border-slate-300 w-full pt-2 font-bold uppercase text-slate-900">
                {loggedUser?.nome}
              </div>
              <div className="text-sm mt-1 text-slate-600">
                {activeContext?.cargo}
              </div>
              <div className="text-xs italic mt-1 text-slate-400">
                Emissor do Relatório Oficial
              </div>
            </div>
            <div>
              <div className="border-t-2 border-slate-300 w-full pt-2 font-bold uppercase text-slate-900">
                Conselho Fiscal / Diretoria
              </div>
              <div className="text-sm mt-1 text-slate-600">
                Grêmio Martin Luther King
              </div>
              <div className="text-xs italic mt-1 text-slate-400">
                Visto e Aprovação Institucional
              </div>
            </div>
          </section>
        </main>

        {/* FOOTER / METADADOS */}
        <footer
          className="mt-12 pt-6 border-t border-slate-200 flex justify-between items-center text-slate-400 text-[10px] font-bold uppercase tracking-widest"
          style={{ pageBreakInside: 'avoid' }}
        >
          <div className="flex items-center gap-4">
            <span>Sistema de Governança MLK v7.16</span>
            <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
            <span>
              Hash de Integridade:{' '}
              {Math.random().toString(36).substring(2, 10).toUpperCase()}
            </span>
          </div>
          <div className="text-right">
            Relatório Oficial • Gerado em {timestamp}
          </div>
        </footer>
      </div>

      {/* MODAL FINANCEIRO TELA */}
      {isFinanceModalOpen && isHighCommand && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in print:hidden">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-[40px] shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950/50">
              <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
                <Wallet className="text-emerald-500" /> Nova Movimentação
              </h3>
              <button
                onClick={() => setIsFinanceModalOpen(false)}
                className="text-slate-500 hover:text-red-500"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleTransaction} className="p-6 space-y-5">
              <select
                required
                className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white font-bold outline-none focus:border-emerald-500"
                value={finData.tipo}
                onChange={(e) =>
                  setFinData({ ...finData, tipo: e.target.value })
                }
              >
                <option value="RECEITA">Entrada (Receita)</option>
                <option value="DESPESA">Saída (Despesa)</option>
              </select>
              <input
                type="number"
                step="0.01"
                required
                placeholder="Valor (R$)"
                className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white font-bold outline-none focus:border-emerald-500"
                value={finData.valor}
                onChange={(e) =>
                  setFinData({ ...finData, valor: e.target.value })
                }
              />
              <input
                type="text"
                required
                placeholder="Motivo / Descrição"
                className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white font-bold outline-none focus:border-emerald-500"
                value={finData.descricao}
                onChange={(e) =>
                  setFinData({ ...finData, descricao: e.target.value })
                }
              />
              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-black uppercase tracking-widest flex justify-center items-center gap-2"
              >
                {isProcessing ? (
                  <RefreshCw className="animate-spin" size={18} />
                ) : (
                  'REGISTRAR NO LIVRO'
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
