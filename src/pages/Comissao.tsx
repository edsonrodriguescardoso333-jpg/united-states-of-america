import React, { useState, useMemo, useEffect } from 'react';
import { useERP } from '../context/ERPContext';
import { ApiService } from '../services/api';
import {
  Users,
  UserPlus,
  ShieldCheck,
  Trash2,
  CheckCircle,
  RefreshCw,
  Lock,
  Search,
  ChevronRight,
  ShieldAlert,
  User,
  AlertTriangle,
  Flame,
  LayoutTemplate,
  X, // <-- CORREÇÃO: Ícone X importado para evitar o Crash no Modal
} from 'lucide-react';

export const Comissao = () => {
  const {
    gremioUsuarios,
    gremioVinculos,
    refreshGremio,
    loggedUser,
    activeContext,
  } = useERP();

  const [isProcessing, setIsProcessing] = useState(false);
  const [useExisting, setUseExisting] = useState(false);

  // SISTEMA DE ABAS (TABS)
  const [activeTab, setActiveTab] = useState<
    'QUADRO' | 'ADMISSAO' | 'DANGER_ZONE'
  >('QUADRO');

  // MODAL DE CONFIRMAÇÃO CRIPTOGRÁFICA (DANGER ZONE)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<any>(null);
  const [confirmationWord, setConfirmationWord] = useState('');

  const safeVinculos = gremioVinculos || [];
  const safeUsuarios = gremioUsuarios || [];

  const HIGH_COMMAND = [
    'MASTER',
    'Coordenador Geral',
    'Vice-Coordenador Geral',
  ];
  const isHighCommand = HIGH_COMMAND.includes(activeContext?.cargo || '');
  const isAreaCoord =
    activeContext?.cargo?.startsWith('Coordenador') && !isHighCommand;
  const currentComissao = activeContext?.comissao || '';

  const getOfficialRoleByCommission = (comissao: string) => {
    const mapping: Record<string, string[]> = {
      'Equipe de Coordenação Gremista': [
        'Coordenador Geral',
        'Vice-Coordenador Geral',
      ],
      'Comissão Comunitária': ['Coordenador Comunitário'],
      'Comissão Artística': ['Coordenador Artístico'],
      'Comissão Desportiva': ['Coordenador Desportivo'],
      'Comissão de Convivência Escolar': ['Coordenador de Convivência Escolar'],
      'Comissão de Saúde e Sustentabilidade': [
        'Coordenador de Saúde e Sustentabilidade',
      ],
      'Comissão de Comunicação': ['Coordenador de Comunicação'],
    };
    if (comissao === 'TODAS') return Object.values(mapping).flat();
    return mapping[comissao] || [];
  };

  const [formData, setFormData] = useState({
    uid: '',
    nome: '',
    cargo: 'Membro',
    senha: '',
  });

  useEffect(() => {
    setFormData({ uid: '', nome: '', cargo: 'Membro', senha: '' });
  }, [currentComissao, useExisting]);

  const comissoesParaExibir = useMemo(() => {
    if (isHighCommand) {
      const nomesComissoes = Array.from(
        new Set(safeVinculos.map((v: any) => v.comissao))
      );
      return nomesComissoes.map((nome) => ({
        nome,
        membros: safeVinculos.filter((v: any) => v.comissao === nome),
      }));
    } else {
      return [
        {
          nome: currentComissao,
          membros: safeVinculos.filter(
            (v: any) => v.comissao === currentComissao
          ),
        },
      ];
    }
  }, [safeVinculos, isHighCommand, currentComissao]);

  const getMemberName = (uid: string) =>
    safeUsuarios.find((u: any) => u.uid === uid)?.nome || 'Usuário Oculto';

  // ============================================================================
  // FUNÇÕES DE AÇÃO
  // ============================================================================
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHighCommand && !isAreaCoord) return;
    setIsProcessing(true);
    try {
      let comissaoDestino = currentComissao;
      if (currentComissao === 'TODAS' && formData.cargo !== 'Membro') {
        const mapping = {
          'Equipe de Coordenação Gremista': [
            'Coordenador Geral',
            'Vice-Coordenador Geral',
          ],
          'Comissão Comunitária': ['Coordenador Comunitário'],
          'Comissão Artística': ['Coordenador Artístico'],
          'Comissão Desportiva': ['Coordenador Desportivo'],
          'Comissão de Convivência Escolar': [
            'Coordenador de Convivência Escolar',
          ],
          'Comissão de Saúde e Sustentabilidade': [
            'Coordenador de Saúde e Sustentabilidade',
          ],
          'Comissão de Comunicação': ['Coordenador de Comunicação'],
        };
        const comissaoEncontrada = Object.keys(mapping).find((key) =>
          mapping[key as keyof typeof mapping].includes(formData.cargo)
        );
        if (comissaoEncontrada) comissaoDestino = comissaoEncontrada;
      }

      const res = await ApiService.registerMember({
        ...formData,
        comissao: comissaoDestino,
        loggedUser: loggedUser?.nome,
      });

      if (res.status === 'success') {
        await refreshGremio();
        setFormData({ uid: '', nome: '', cargo: 'Membro', senha: '' });
        setActiveTab('QUADRO');
        alert(`✅ Sucesso: Operação concluída.`);
      } else alert(res.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRevoke = async (uid: string, cargoMembro: string) => {
    if (!isHighCommand && !(isAreaCoord && cargoMembro === 'Membro')) {
      alert('Acesso Negado: Permissão insuficiente.');
      return;
    }
    if (
      window.confirm(
        'Deseja SUSPENDER / INATIVAR este membro? Ele perderá acesso ao sistema, mas os dados não serão apagados.'
      )
    ) {
      setIsProcessing(true);
      try {
        await ApiService.revokeAccess(uid, loggedUser?.nome || '');
        await refreshGremio();
      } finally {
        setIsProcessing(false);
      }
    }
  };

  // HARD DELETE COM VALIDAÇÃO SEGURA
  const executeHardDelete = async () => {
    if (confirmationWord !== 'CONFIRMAR') {
      alert('A palavra-chave está incorreta.');
      return;
    }
    setIsProcessing(true);
    try {
      if (typeof (ApiService as any).deleteMember === 'function') {
        const res = await (ApiService as any).deleteMember(
          userToDelete.uid,
          loggedUser.uid,
          loggedUser.nome
        );

        if (res.status === 'success') {
          await refreshGremio();
          setDeleteModalOpen(false);
          setUserToDelete(null);
          setConfirmationWord('');
          alert(
            '✅ Exclusão Definitiva concluída. Os dados foram limpos e a vaga liberada.'
          );
        } else {
          alert(`⛔ Erro do Servidor: ${res.message}`);
        }
      } else {
        alert(
          'Atenção: A função deleteMember não foi encontrada no arquivo api.ts. Por favor, adicione-a conforme as instruções.'
        );
      }
    } catch (e) {
      console.error(e);
      alert('Falha crítica na comunicação com o servidor central.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      {/* HEADER DASHBOARD */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-800 pb-6 gap-6">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <LayoutTemplate className="text-blue-500" size={32} /> Central de RH
            & Comissões
          </h1>
          <p className="text-slate-400 text-sm mt-2">
            Controle de Identidade, Admissão e Desligamentos
          </p>
        </div>
      </div>

      {/* CONTROLE DE ABAS (TABS) */}
      <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-2">
        <button
          onClick={() => setActiveTab('QUADRO')}
          className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'QUADRO'
              ? 'bg-blue-600 text-white shadow-lg'
              : 'bg-slate-900 text-slate-500 hover:text-white border border-slate-800'
          }`}
        >
          <Users size={16} /> Quadro de Membros
        </button>

        {(isHighCommand || isAreaCoord) && (
          <button
            onClick={() => setActiveTab('ADMISSAO')}
            className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'ADMISSAO'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-slate-900 text-slate-500 hover:text-white border border-slate-800'
            }`}
          >
            <UserPlus size={16} /> Admissão e Vínculos
          </button>
        )}

        {isHighCommand && (
          <button
            onClick={() => setActiveTab('DANGER_ZONE')}
            className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'DANGER_ZONE'
                ? 'bg-red-600 text-white shadow-lg shadow-red-900/20 border-red-500'
                : 'bg-slate-900 text-red-500/50 hover:text-red-500 hover:bg-red-500/10 border border-slate-800'
            }`}
          >
            <AlertTriangle size={16} /> Danger Zone
          </button>
        )}
      </div>

      {/* ======================================================================
                                ABA: QUADRO DE MEMBROS
      ====================================================================== */}
      {activeTab === 'QUADRO' && (
        <div className="space-y-6 animate-in slide-in-from-right-8">
          {comissoesParaExibir.map((comissaoData, idx) => (
            <div
              key={idx}
              className="bg-slate-900 border border-slate-800 rounded-[32px] overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-800 bg-slate-950/30 flex items-center gap-3">
                <ShieldCheck
                  className={
                    comissaoData.nome === 'Equipe de Coordenação Gremista'
                      ? 'text-amber-500'
                      : 'text-blue-500'
                  }
                  size={20}
                />
                <h3 className="text-sm font-black text-white uppercase tracking-widest">
                  {comissaoData.nome}
                </h3>
                <span className="ml-auto bg-slate-800 text-slate-400 px-3 py-1 rounded-full text-[10px] font-black">
                  {comissaoData.membros.length} Membros
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
                {comissaoData.membros.map((membro: any, i: number) => {
                  const isCoord = Boolean(
                    membro?.cargo &&
                      (membro.cargo.includes('Coordenador') ||
                        membro.cargo === 'MASTER')
                  );

                  return (
                    <div
                      key={i}
                      className={`p-5 rounded-2xl border flex flex-col gap-3 transition-colors ${
                        isCoord
                          ? 'bg-slate-950/80 border-amber-500/20'
                          : 'bg-slate-950/50 border-slate-800 hover:border-blue-500/30'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              isCoord
                                ? 'bg-amber-500/10 text-amber-500'
                                : 'bg-blue-500/10 text-blue-500'
                            }`}
                          >
                            {isCoord ? (
                              <ShieldCheck size={20} />
                            ) : (
                              <User size={20} />
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-white text-sm">
                              {getMemberName(membro.uid)}
                            </p>
                            <p className="text-[10px] font-mono text-slate-500">
                              {membro.uid}
                            </p>
                          </div>
                        </div>

                        {(isHighCommand || (isAreaCoord && !isCoord)) && (
                          <button
                            onClick={() =>
                              handleRevoke(membro.uid, membro.cargo)
                            }
                            className="text-slate-600 hover:text-amber-500 bg-slate-900 p-2 rounded-lg transition-colors"
                            title="Inativar/Suspender Acesso"
                          >
                            <Lock size={14} />
                          </button>
                        )}
                      </div>
                      <div className="mt-auto pt-2">
                        <span
                          className={`inline-block px-3 py-1 rounded-md text-[9px] font-black uppercase tracking-widest ${
                            isCoord
                              ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {membro.cargo || 'Membro'}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {comissaoData.membros.length === 0 && (
                  <div className="col-span-full text-center py-10 text-slate-600 text-xs font-bold uppercase tracking-widest">
                    Nenhum membro vinculado a esta unidade.
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ======================================================================
                                ABA: ADMISSÃO E VÍNCULOS
      ====================================================================== */}
      {activeTab === 'ADMISSAO' && (isHighCommand || isAreaCoord) && (
        <section className="bg-slate-900 border border-slate-800 rounded-[40px] p-8 md:p-12 shadow-2xl relative overflow-hidden animate-in slide-in-from-right-8">
          <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none text-blue-500">
            <UserPlus size={200} />
          </div>
          <div className="relative z-10">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
              <div>
                <h2 className="text-2xl font-black text-white uppercase tracking-tighter">
                  Admissão de Membros
                </h2>
                <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-2">
                  Unidade Alvo:{' '}
                  <span className="text-blue-500">{currentComissao}</span>
                </p>
              </div>
              <div className="flex bg-slate-950 p-1 rounded-2xl border border-slate-800">
                <button
                  onClick={() => setUseExisting(false)}
                  className={`px-6 py-2 rounded-xl text-[10px] font-black transition-all ${
                    !useExisting
                      ? 'bg-blue-600 text-white shadow-lg'
                      : 'text-slate-500 hover:text-white'
                  }`}
                >
                  NOVO MEMBRO
                </button>
                <button
                  onClick={() => setUseExisting(true)}
                  className={`px-6 py-2 rounded-xl text-[10px] font-black transition-all ${
                    useExisting
                      ? 'bg-blue-600 text-white shadow-lg'
                      : 'text-slate-500 hover:text-white'
                  }`}
                >
                  VINCULAR EXISTENTE
                </button>
              </div>
            </div>

            <form
              onSubmit={handleRegister}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              {useExisting ? (
                <div className="relative">
                  <Search
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                    size={18}
                  />
                  <select
                    required
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 pl-12 text-white font-bold outline-none focus:border-blue-500 appearance-none"
                    onChange={(e) => {
                      const user = safeUsuarios.find(
                        (u: any) => u.uid === e.target.value
                      );
                      if (user)
                        setFormData({
                          ...formData,
                          uid: user.uid,
                          nome: user.nome,
                        });
                    }}
                  >
                    <option value="">Buscar Identidade...</option>
                    {safeUsuarios.map((u: any) => (
                      <option key={u.uid} value={u.uid}>
                        {u.nome} ({u.uid})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <input
                  type="text"
                  required
                  placeholder="Nome Completo"
                  className="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-white font-bold outline-none focus:border-blue-500"
                  value={formData.nome}
                  onChange={(e) =>
                    setFormData({ ...formData, nome: e.target.value })
                  }
                />
              )}

              <div className="relative">
                <select
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-white font-bold outline-none focus:border-blue-500 appearance-none disabled:opacity-50"
                  value={formData.cargo}
                  onChange={(e) =>
                    setFormData({ ...formData, cargo: e.target.value })
                  }
                >
                  <option value="Membro">Membro Operacional</option>
                  {isHighCommand &&
                    getOfficialRoleByCommission(currentComissao).map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                </select>
                <ChevronRight
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700 pointer-events-none rotate-90"
                  size={16}
                />
              </div>

              {!useExisting && (
                <div className="relative">
                  <Lock
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-700"
                    size={18}
                  />
                  <input
                    type="password"
                    required
                    placeholder="Senha SSO Única"
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 pl-12 text-white font-bold outline-none focus:border-blue-500"
                    value={formData.senha}
                    onChange={(e) =>
                      setFormData({ ...formData, senha: e.target.value })
                    }
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isProcessing}
                className="bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-2xl shadow-xl transition-all flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {isProcessing ? (
                  <RefreshCw className="animate-spin" />
                ) : (
                  <>
                    <CheckCircle size={20} /> ADMITIR
                  </>
                )}
              </button>
            </form>
          </div>
        </section>
      )}

      {/* ======================================================================
                                ABA: DANGER ZONE (HARD DELETE)
      ====================================================================== */}
      {activeTab === 'DANGER_ZONE' && isHighCommand && (
        <section className="bg-slate-950 border border-red-500/20 rounded-[40px] p-8 md:p-12 shadow-2xl relative overflow-hidden animate-in slide-in-from-right-8">
          <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none text-red-500">
            <Flame size={250} />
          </div>

          <div className="relative z-10">
            <div className="mb-10 border-b border-red-500/10 pb-6">
              <h2 className="text-3xl font-black text-red-500 uppercase tracking-tighter flex items-center gap-3">
                <AlertTriangle size={32} /> Danger Zone
              </h2>
              <p className="text-slate-400 text-sm font-bold uppercase tracking-widest mt-3">
                Ações Irreversíveis: A exclusão definitiva apaga o utilizador de
                todos os registos.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {safeVinculos.map((v: any, i: number) => (
                <div
                  key={i}
                  className="p-5 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="font-bold text-white text-sm">
                        {getMemberName(v.uid)}
                      </p>
                      <p className="text-[10px] font-mono text-slate-500">
                        {v.uid}
                      </p>
                    </div>
                    <ShieldAlert size={16} className="text-red-500/30" />
                  </div>
                  <div className="mt-auto border-t border-slate-800 pt-4 flex items-center justify-between">
                    <span className="text-[9px] font-black uppercase text-slate-500">
                      {v.cargo}
                    </span>

                    <button
                      onClick={() => {
                        setUserToDelete({
                          uid: v.uid,
                          nome: getMemberName(v.uid),
                        });
                        setDeleteModalOpen(true);
                      }}
                      className="bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                    >
                      EXCLUIR
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* MODAL DE ASSINATURA CRIPTOGRÁFICA (EXCLUSÃO DEFINITIVA) */}
      {deleteModalOpen && userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-red-500 rounded-[32px] shadow-2xl overflow-hidden shadow-red-900/20">
            <div className="p-6 border-b border-red-500/20 bg-red-500/5 flex justify-between items-center">
              <h3 className="text-sm font-black text-red-500 uppercase tracking-widest flex items-center gap-2">
                <AlertTriangle size={18} /> Confirmar Exclusão
              </h3>
              <button
                onClick={() => {
                  setDeleteModalOpen(false);
                  setConfirmationWord('');
                }}
                className="text-slate-500 hover:text-red-500"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-8 space-y-6">
              <div className="text-center">
                <p className="text-white text-sm font-bold">
                  Você está prestes a excluir permanentemente:
                </p>
                <p className="text-2xl font-black text-red-500 uppercase mt-2">
                  {userToDelete.nome}
                </p>
                <p className="text-[10px] text-slate-500 font-mono mt-1">
                  {userToDelete.uid}
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl">
                <p className="text-[10px] font-black text-slate-400 uppercase text-center tracking-widest mb-3">
                  Para autorizar, digite{' '}
                  <span className="text-white">"CONFIRMAR"</span> abaixo:
                </p>
                <input
                  type="text"
                  placeholder="Digite a palavra de segurança..."
                  className="w-full bg-slate-900 border border-slate-700 p-4 rounded-lg text-white font-bold outline-none focus:border-red-500 text-center uppercase"
                  value={confirmationWord}
                  onChange={(e) =>
                    setConfirmationWord(e.target.value.toUpperCase())
                  }
                />
              </div>

              <button
                onClick={executeHardDelete}
                disabled={isProcessing || confirmationWord !== 'CONFIRMAR'}
                className="w-full py-4 bg-red-600 hover:bg-red-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-lg"
              >
                {isProcessing ? (
                  <RefreshCw className="animate-spin" size={18} />
                ) : (
                  <Trash2 size={18} />
                )}
                {isProcessing ? 'APAGANDO DADOS...' : 'EXCLUIR DEFINITIVAMENTE'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
