import React, { useState, useMemo } from 'react';
import { useERP } from '../context/ERPContext';
import { ApiService } from '../services/api';
import {
  Activity,
  FileText,
  ThumbsUp,
  ThumbsDown,
  Minus,
  PlusCircle,
  X,
  RefreshCw,
  BarChart3,
  CheckCircle,
  ShieldAlert,
  Users,
  CalendarDays,
  Lock,
  XCircle,
  History,
} from 'lucide-react';

export const Assembleia = () => {
  const {
    gremioPautas,
    gremioProjs,
    gremioVotos,
    activeContext,
    loggedUser,
    refreshGremio,
  } = useERP();

  const [isProcessing, setIsProcessing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState('');

  const safePautas = gremioPautas || [];
  const safeProjetos = gremioProjs || [];
  const safeVotos = gremioVotos || [];

  const HIGH_COMMAND = [
    'MASTER',
    'Coordenador Geral',
    'Vice-Coordenador Geral',
  ];
  const isHighCommand = HIGH_COMMAND.includes(activeContext?.cargo || '');

  const pautasAtivas = useMemo(
    () =>
      safePautas.filter(
        (p: any) => String(p.status).trim() === 'Ativa' || !p.status
      ),
    [safePautas]
  );

  const pautasEncerradas = useMemo(
    () =>
      safePautas.filter((p: any) => {
        const s = String(p.status).trim();
        return s.includes('Encerrada') || s === 'Aprovada' || s === 'Rejeitada';
      }),
    [safePautas]
  );

  const projetosDisponiveis = useMemo(() => {
    return safeProjetos.filter(
      (projeto: any) =>
        !safePautas.some((pauta: any) => pauta.titulo === projeto.titulo) &&
        projeto.status === 'A Fazer'
    );
  }, [safeProjetos, safePautas]);

  const selectedProjectData = useMemo(() => {
    return safeProjetos.find((p: any) => p.id === selectedProjectId);
  }, [selectedProjectId, safeProjetos]);

  // CRIAÇÃO DE PAUTA COM ID DO ADMIN (Para o Backend Lock)
  const handleCreatePauta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectData) return alert('Selecione um projeto válido.');
    setIsProcessing(true);
    try {
      const payload = {
        titulo: selectedProjectData.titulo,
        descricao: `[Autor: ${selectedProjectData.comissao}] ${selectedProjectData.descricao}`,
        adminUid: loggedUser?.uid, // Fundamental para a Trava RBAC do Code.gs
      };
      const res = await ApiService.createPauta(
        payload,
        loggedUser?.nome || 'Sistema'
      );
      if (res.status === 'success') {
        await refreshGremio();
        setIsModalOpen(false);
        setSelectedProjectId('');
        alert('✅ Projeto colocado em votação na Assembleia.');
      } else alert(res.message || 'Erro ao criar a pauta.');
    } catch (error) {
      alert('Falha na comunicação.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleVote = async (
    pauta: any,
    voto: 'A Favor' | 'Contra' | 'Abstenção'
  ) => {
    const currentStatus = String(pauta.status).trim();
    if (currentStatus !== 'Ativa' && currentStatus !== 'undefined') {
      alert(
        '⛔ ALERTA: Esta votação já foi encerrada. O ecrã será atualizado.'
      );
      await refreshGremio();
      return;
    }

    if (
      window.confirm(
        `Confirma voto "${voto}" para a pauta "${pauta.titulo}"?\nAção irreversível para a Ata.`
      )
    ) {
      setIsProcessing(true);
      try {
        const res = await ApiService.castVote(
          pauta.id,
          voto,
          loggedUser?.nome || 'Anônimo'
        );
        if (res.status === 'success') {
          await refreshGremio();
          alert('✅ Voto computado na Ata Eletrônica!');
        } else {
          alert(`⛔ ${res.message}`);
          if (res.message.includes('ENCERRADA')) await refreshGremio();
        }
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const handleEncerrarVotacao = async (pauta: any) => {
    if (
      !window.confirm(
        `Deseja realmente encerrar a votação da pauta "${pauta.titulo}"?\nO resultado será calculado e o Projeto no Quadro Kanban será atualizado automaticamente.`
      )
    )
      return;

    setIsProcessing(true);
    try {
      const votosPauta = safeVotos.filter((v: any) => v.id_pauta === pauta.id);
      const aFavor = votosPauta.filter((v: any) => v.voto === 'A Favor').length;
      const contra = votosPauta.filter((v: any) => v.voto === 'Contra').length;

      const isAprovado = aFavor > contra;
      const finalStatus = isAprovado
        ? 'Encerrada - Aprovada'
        : 'Encerrada - Rejeitada';

      const payloadData = {
        pautaId: String(pauta.id).trim(),
        status: finalStatus,
      };

      const resPauta = await (ApiService as any).updatePauta(
        payloadData,
        loggedUser?.nome || 'Sistema'
      );

      if (resPauta.status !== 'success') {
        alert(`Erro do Servidor: ${resPauta.message}`);
        return;
      }

      await refreshGremio();
      alert(
        `Votação Encerrada e Projeto Sincronizado!\nResultado Final: ${
          isAprovado ? 'APROVADA' : 'REJEITADA'
        }\n\nVotos A Favor: ${aFavor}\nVotos Contra: ${contra}`
      );
    } catch (e) {
      alert('Erro crítico ao tentar encerrar a pauta.');
    } finally {
      setIsProcessing(false);
    }
  };

  const checkUserVoted = (pautaId: string) => {
    return safeVotos.some(
      (v: any) => v.id_pauta === pautaId && v.uid_usuario === loggedUser?.nome
    );
  };

  const getVoteCounts = (pautaId: string) => {
    const pautaVotos = safeVotos.filter((v: any) => v.id_pauta === pautaId);
    return {
      total: pautaVotos.length,
      favor: pautaVotos.filter((v: any) => v.voto === 'A Favor').length,
      contra: pautaVotos.filter((v: any) => v.voto === 'Contra').length,
      abstencao: pautaVotos.filter((v: any) => v.voto === 'Abstenção').length,
    };
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-800 pb-6 gap-4">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Activity className="text-purple-500" size={32} /> Assembleia
            Digital
          </h1>
          <p className="text-slate-400 text-sm mt-2">
            Deliberação e Votação de Projetos Oficiais.
          </p>
        </div>
        {isHighCommand && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="w-full md:w-auto bg-purple-600 hover:bg-purple-500 text-white px-6 py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-purple-900/20"
          >
            <PlusCircle size={18} /> Pautar Projeto
          </button>
        )}
      </div>

      {/* DELIBERAÇÃO ATIVA */}
      <div>
        <h2 className="text-sm font-black text-white uppercase tracking-widest mb-4 flex items-center gap-2">
          <Activity size={18} className="text-purple-500" /> Pautas em
          Deliberação
        </h2>

        {pautasAtivas.length === 0 ? (
          <div className="text-center py-16 bg-slate-900/50 rounded-[32px] border-2 border-dashed border-slate-800">
            <ShieldAlert size={48} className="mx-auto mb-4 text-slate-700" />
            <h3 className="font-black text-white text-lg mb-2">Sessão Limpa</h3>
            <p className="text-slate-500 text-sm">
              Nenhum projeto está em fase de deliberação no momento.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {pautasAtivas.map((pauta: any) => {
              const jaVotou = checkUserVoted(pauta.id);
              const counts = getVoteCounts(pauta.id);

              return (
                <div
                  key={pauta.id}
                  className="bg-slate-900 border-t-4 border-purple-500 p-6 rounded-2xl shadow-xl flex flex-col h-full hover:border-purple-400 transition-colors group"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3
                        className={`font-black text-lg flex items-center gap-2 ${
                          jaVotou ? 'text-slate-500' : 'text-white'
                        }`}
                      >
                        <FileText
                          size={18}
                          className={
                            jaVotou ? 'text-slate-600' : 'text-purple-500'
                          }
                        />
                        {pauta.titulo}
                      </h3>
                      <p className="text-[10px] font-bold text-slate-500 uppercase mt-2 flex items-center gap-1">
                        <CalendarDays size={12} /> Aberto para Votação
                      </p>
                    </div>
                    <div className="bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800 text-center shrink-0">
                      <span className="block text-lg font-black text-purple-500 leading-none">
                        {counts.total}
                      </span>
                      <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">
                        Votos
                      </span>
                    </div>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/50 mb-6 flex-1">
                    <p className="text-[10px] font-black text-slate-600 uppercase mb-2">
                      Metadados da Pauta:
                    </p>
                    <p className="text-sm text-slate-400 line-clamp-4 leading-relaxed">
                      {pauta.descricao}
                    </p>
                  </div>

                  <div className="mt-auto pt-4 border-t border-slate-800">
                    {jaVotou ? (
                      <div className="bg-slate-950 border border-slate-800 text-emerald-500 p-4 rounded-xl font-black uppercase tracking-widest flex justify-center items-center gap-2 text-xs">
                        <CheckCircle size={16} /> Participação Registrada
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          onClick={() => handleVote(pauta, 'A Favor')}
                          disabled={isProcessing}
                          className="bg-emerald-500/10 hover:bg-emerald-500 text-emerald-500 hover:text-white p-3 rounded-xl font-bold text-xs transition-colors flex flex-col items-center gap-1 border border-emerald-500/20"
                        >
                          <ThumbsUp size={16} /> Favor
                        </button>
                        <button
                          onClick={() => handleVote(pauta, 'Contra')}
                          disabled={isProcessing}
                          className="bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white p-3 rounded-xl font-bold text-xs transition-colors flex flex-col items-center gap-1 border border-red-500/20"
                        >
                          <ThumbsDown size={16} /> Contra
                        </button>
                        <button
                          onClick={() => handleVote(pauta, 'Abstenção')}
                          disabled={isProcessing}
                          className="bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white p-3 rounded-xl font-bold text-xs transition-colors flex flex-col items-center gap-1"
                        >
                          <Minus size={16} /> Abster
                        </button>
                      </div>
                    )}

                    {isHighCommand && (
                      <button
                        onClick={() => handleEncerrarVotacao(pauta)}
                        disabled={isProcessing}
                        className="mt-4 w-full bg-slate-950 hover:bg-red-600/10 text-slate-500 hover:text-red-500 p-3 rounded-xl font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 text-[10px] border border-slate-800 hover:border-red-500/30"
                      >
                        {isProcessing ? (
                          <RefreshCw className="animate-spin" size={14} />
                        ) : (
                          <Lock size={14} />
                        )}
                        Encerrar Votação e Apurar
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* HISTÓRICO (PAUTAS ENCERRADAS) */}
      {pautasEncerradas.length > 0 && (
        <div className="pt-8 mt-8 border-t border-slate-800 border-dashed">
          <h2 className="text-sm font-black text-slate-500 uppercase tracking-widest mb-6 flex items-center gap-2">
            <History size={18} /> Histórico de Deliberações
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pautasEncerradas.map((pauta: any) => {
              const counts = getVoteCounts(pauta.id);
              const isAprovado = String(pauta.status).includes('Aprovada');

              return (
                <div
                  key={pauta.id}
                  className="bg-slate-900/50 border border-slate-800 p-5 rounded-2xl opacity-75 hover:opacity-100 transition-opacity flex flex-col"
                >
                  <h3
                    className="font-bold text-white text-sm mb-2 line-clamp-1"
                    title={pauta.titulo}
                  >
                    {pauta.titulo}
                  </h3>

                  <div className="mt-auto pt-3 border-t border-slate-800/50 flex items-center justify-between">
                    <div className="flex gap-2">
                      <span className="text-[9px] font-black bg-emerald-500/10 text-emerald-500 px-2 py-1 rounded">
                        {counts.favor} Favor
                      </span>
                      <span className="text-[9px] font-black bg-red-500/10 text-red-500 px-2 py-1 rounded">
                        {counts.contra} Contra
                      </span>
                    </div>

                    <span
                      className={`text-[10px] font-black uppercase flex items-center gap-1 ${
                        isAprovado ? 'text-emerald-500' : 'text-red-500'
                      }`}
                    >
                      {isAprovado ? (
                        <CheckCircle size={12} />
                      ) : (
                        <XCircle size={12} />
                      )}
                      {isAprovado ? 'APROVADA' : 'REJEITADA'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL DE CRIAÇÃO */}
      {isModalOpen && isHighCommand && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-[32px] shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950/50">
              <h3 className="text-xl font-black text-white flex items-center gap-2">
                <ShieldAlert className="text-purple-500" /> Abrir Votação
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-500 hover:text-red-500 p-2 bg-slate-800 rounded-xl"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreatePauta} className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Selecionar Projeto Aprovado
                </label>
                <select
                  required
                  className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white font-bold outline-none focus:border-purple-500 cursor-pointer"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                >
                  <option value="">Escolher documento...</option>
                  {projetosDisponiveis.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      [{p.comissao}] - {p.titulo}
                    </option>
                  ))}
                </select>
                {projetosDisponiveis.length === 0 && (
                  <p className="text-[10px] text-red-500 font-bold uppercase mt-2">
                    Nenhum projeto pendente de pauta no momento.
                  </p>
                )}
              </div>

              {selectedProjectData && (
                <div className="bg-purple-900/10 border border-purple-500/20 p-5 rounded-2xl">
                  <h4 className="text-[10px] font-black text-purple-500 uppercase mb-2">
                    Ata a ser gerada:
                  </h4>
                  <p className="text-white font-bold text-sm">
                    {selectedProjectData.titulo}
                  </p>
                  <p className="text-xs text-slate-400 mt-2 line-clamp-3">
                    {selectedProjectData.descricao}
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-slate-800 flex justify-end">
                <button
                  type="submit"
                  disabled={isProcessing || !selectedProjectId}
                  className="w-full py-4 bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-lg shadow-purple-900/20"
                >
                  {isProcessing ? (
                    <RefreshCw className="animate-spin" size={18} />
                  ) : (
                    <CheckCircle size={18} />
                  )}
                  {isProcessing ? 'PROCESSANDO...' : 'INICIAR ASSEMBLEIA'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
