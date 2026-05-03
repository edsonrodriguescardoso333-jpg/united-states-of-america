import React, { useState, useMemo } from 'react';
import { useERP } from '../context/ERPContext';
import { ApiService } from '../services/api';
import {
  ListTodo,
  CheckSquare,
  UploadCloud,
  X,
  RefreshCw,
  FolderOpen,
  FileText,
  Activity,
  ShieldCheck,
  Clock,
  FileBadge,
  Target,
  DollarSign,
  Users,
  ExternalLink,
  ShieldAlert,
  Gavel,
  Search,
  Filter,
  Info,
  XCircle,
  Archive,
  ChevronRight,
  Eye,
} from 'lucide-react';

export const Projetos = () => {
  const {
    gremioProjs,
    gremioPautas,
    activeContext,
    loggedUser,
    refreshGremio,
  } = useERP();

  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inspectingProject, setInspectingProject] = useState<any>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterComissao, setFilterComissao] = useState('TODAS');

  const DRIVE_FOLDER_ID = '1i6as6vP1erNhYBgBCJy47y0TZQ65zxbm';

  const [formData, setFormData] = useState({
    titulo: '',
    objetivo: '',
    publicoAlvo: '',
    custoEstimado: '',
    descricaoDetalhada: '',
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const safeProjetos = gremioProjs || [];
  const safePautas = gremioPautas || [];

  // ============================================================================
  // RBAC: CONTROLE DE ACESSO
  // ============================================================================
  const cargoUsuario = activeContext?.cargo || '';
  const currentComissao = activeContext?.comissao || 'Sem Comissão';

  const isHighCommand = [
    'MASTER',
    'Coordenador Geral',
    'Vice-Coordenador Geral',
  ].includes(cargoUsuario);
  const isMembro = cargoUsuario === 'Membro';

  // Regra de Negócio: Liderança salva sempre em nome da Equipe de Coordenação Gremista.
  // Coordenadores salvam na sua comissão.
  const comissaoDestino = isHighCommand
    ? 'Equipe de Coordenação Gremista'
    : currentComissao;

  const projetosFiltrados = useMemo(() => {
    let base = safeProjetos;
    if (searchTerm) {
      base = base.filter(
        (p) =>
          p.titulo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.descricao?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (filterComissao !== 'TODAS') {
      base = base.filter((p) => p.comissao === filterComissao);
    }
    return base;
  }, [safeProjetos, searchTerm, filterComissao]);

  const pautasAtivas = useMemo(() => {
    return safePautas.filter(
      (p: any) => String(p.status).trim() === 'Ativa' || !p.status
    );
  }, [safePautas]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files ? e.target.files[0] : null;
    if (file) setSelectedFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formData.titulo ||
      !formData.descricaoDetalhada ||
      !formData.objetivo
    ) {
      alert('Preencha os campos obrigatórios.');
      return;
    }

    setIsProcessing(true);
    setUploadProgress(10);

    try {
      let fileData = null;
      let mimeType = null;
      let fileName = null;

      if (selectedFile) {
        setUploadProgress(30);
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(selectedFile);
          reader.onload = () =>
            resolve((reader.result as string).split(',')[1]);
          reader.onerror = (error) => reject(error);
        });
        fileData = base64;
        mimeType = selectedFile.type;
        fileName = selectedFile.name;
        setUploadProgress(60);
      }

      const payload = {
        id: '',
        comissao: comissaoDestino, // Aplicação rigorosa da regra de autoria
        titulo: formData.titulo,
        descricao: `OBJETIVO: ${formData.objetivo}\nPÚBLICO: ${formData.publicoAlvo}\nCUSTO: R$ ${formData.custoEstimado}\n\nDETALHES:\n${formData.descricaoDetalhada}`,
        status: 'A Fazer',
        folderId: DRIVE_FOLDER_ID,
        fileData,
        mimeType,
        fileName,
        adminUid: loggedUser?.uid, // Necessário para a Trava no Backend
      };

      setUploadProgress(80);
      const res = await ApiService.saveProject(
        payload,
        loggedUser?.nome || 'Desconhecido'
      );

      if (res.status === 'success') {
        setUploadProgress(100);
        await refreshGremio();
        setIsModalOpen(false);
        setFormData({
          titulo: '',
          objetivo: '',
          publicoAlvo: '',
          custoEstimado: '',
          descricaoDetalhada: '',
        });
        setSelectedFile(null);
      } else alert(res.message);
    } catch (error) {
      alert('Falha crítica de comunicação.');
    } finally {
      setTimeout(() => {
        setIsProcessing(false);
        setUploadProgress(0);
      }, 500);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      {/* TOOLBAR SUPERIOR: PORTAL DE TRANSPARÊNCIA */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 bg-slate-900/50 p-6 rounded-[32px] border border-slate-800">
        <div className="flex-1 w-full relative">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            size={18}
          />
          <input
            type="text"
            placeholder="Pesquisar projetos no Portal de Transparência..."
            className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 text-white outline-none focus:border-blue-500 transition-all font-medium"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 p-2 rounded-2xl">
            <Filter size={16} className="ml-2 text-slate-500" />
            <select
              className="bg-transparent text-slate-300 text-xs font-black uppercase outline-none pr-4 cursor-pointer"
              value={filterComissao}
              onChange={(e) => setFilterComissao(e.target.value)}
            >
              <option value="TODAS">Visão Global (Todas)</option>
              <option value="Equipe de Coordenação Gremista">
                Coordenação Gremista
              </option>
              <option value="Comissão Comunitária">Comissão Comunitária</option>
              <option value="Comissão Artística">Comissão Artística</option>
              <option value="Comissão Desportiva">Comissão Desportiva</option>
              <option value="Comissão de Comunicação">
                Comissão de Comunicação
              </option>
              <option value="Comissão de Saúde e Sustentabilidade">
                Saúde e Sustentabilidade
              </option>
              <option value="Comissão de Convivência Escolar">
                Convivência Escolar
              </option>
            </select>
          </div>

          {/* Oculta o botão PROPOR PROJETO se for "Membro" */}
          {!isMembro && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex-1 xl:flex-none bg-blue-600 hover:bg-blue-500 text-white px-8 py-4 rounded-2xl text-sm font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20"
            >
              <UploadCloud size={20} /> PROTOCOLAR PROJETO
            </button>
          )}
        </div>
      </div>

      {/* QUADRO KANBAN */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* COLUNA 0: REJEITADOS */}
        <div className="bg-slate-950/40 border border-red-900/20 rounded-[32px] p-5 flex flex-col gap-4">
          <h4 className="text-[10px] font-black text-red-500 uppercase tracking-[0.2em] flex items-center gap-2 pb-2 border-b border-red-900/20">
            <XCircle size={14} /> Rejeitados (
            {
              projetosFiltrados.filter((p: any) =>
                String(p.status).includes('Rejeitad')
              ).length
            }
            )
          </h4>
          {projetosFiltrados
            .filter((p: any) => String(p.status).includes('Rejeitad'))
            .map((p: any) => (
              <div
                key={p.id}
                onClick={() => setInspectingProject(p)}
                className="bg-slate-900 border border-red-900/30 p-4 rounded-2xl opacity-60 hover:opacity-100 transition-opacity grayscale hover:grayscale-0 cursor-pointer"
              >
                <h5 className="font-bold text-red-200 text-xs line-through">
                  {p.titulo}
                </h5>
                <p className="text-[10px] font-black uppercase text-red-500/50 mt-2 flex items-center gap-1">
                  <Eye size={10} /> Arquivado
                </p>
              </div>
            ))}
        </div>

        {/* COLUNA 1: AVALIAÇÃO (A Fazer) */}
        <div className="bg-slate-900/50 border border-slate-800 rounded-[32px] p-5 flex flex-col gap-4">
          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2 pb-2 border-b border-slate-800">
            <Clock size={14} /> Em Avaliação (
            {
              projetosFiltrados.filter(
                (p: any) => String(p.status).trim() === 'A Fazer'
              ).length
            }
            )
          </h4>
          {projetosFiltrados
            .filter((p: any) => String(p.status).trim() === 'A Fazer')
            .map((p: any) => {
              const estaEmVotacao = pautasAtivas.some(
                (pauta: any) =>
                  String(pauta.titulo).trim() === String(p.titulo).trim()
              );
              return (
                <div
                  key={p.id}
                  onClick={() => setInspectingProject(p)}
                  className="bg-slate-900 border-t-4 border-slate-700 p-5 rounded-2xl shadow-xl cursor-pointer hover:border-blue-500 transition-all group relative overflow-hidden"
                >
                  <div className="flex justify-between items-start mb-2">
                    <h5 className="font-bold text-white text-sm group-hover:text-blue-400 transition-colors">
                      {p.titulo}
                    </h5>
                    <Info
                      size={14}
                      className="text-slate-700 group-hover:text-slate-400 shrink-0"
                    />
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {p.descricao}
                  </p>
                  <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-800/50">
                    <span className="text-[9px] font-black uppercase text-slate-600 px-2 py-1 bg-slate-900 rounded-md truncate max-w-[100px]">
                      {p.comissao}
                    </span>
                    {estaEmVotacao && (
                      <span className="text-[9px] font-black uppercase text-purple-500 px-2 py-1 bg-purple-500/10 border border-purple-500/20 rounded-md flex items-center gap-1 animate-pulse shrink-0">
                        <Gavel size={10} /> Assembleia
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
        </div>

        {/* COLUNA 2: APROVADOS E EM ANDAMENTO */}
        <div className="bg-slate-900/50 border border-slate-800 rounded-[32px] p-5 flex flex-col gap-4">
          <h4 className="text-[10px] font-black text-amber-500 uppercase tracking-[0.2em] flex items-center gap-2 pb-2 border-b border-slate-800">
            <Activity size={14} /> Aprovados (
            {
              projetosFiltrados.filter(
                (p: any) => String(p.status).trim() === 'Em Andamento'
              ).length
            }
            )
          </h4>
          {projetosFiltrados
            .filter((p: any) => String(p.status).trim() === 'Em Andamento')
            .map((p: any) => (
              <div
                key={p.id}
                onClick={() => setInspectingProject(p)}
                className="bg-slate-900 border-t-4 border-amber-500 p-5 rounded-2xl shadow-xl cursor-pointer"
              >
                <h5 className="font-bold text-white text-sm">{p.titulo}</h5>
                <div className="mt-3 flex justify-between items-center">
                  <span className="text-[8px] font-black uppercase text-amber-500 bg-amber-500/10 px-2 py-1 rounded truncate max-w-[100px]">
                    {p.comissao}
                  </span>
                  <ChevronRight size={14} className="text-slate-700" />
                </div>
              </div>
            ))}
        </div>

        {/* COLUNA 3: CONCLUÍDOS */}
        <div className="bg-slate-900/50 border border-slate-800 rounded-[32px] p-5 flex flex-col gap-4">
          <h4 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.2em] flex items-center gap-2 pb-2 border-b border-slate-800">
            <ShieldCheck size={14} /> Concluídos (
            {
              projetosFiltrados.filter(
                (p: any) => String(p.status).trim() === 'Concluído'
              ).length
            }
            )
          </h4>
          {projetosFiltrados
            .filter((p: any) => String(p.status).trim() === 'Concluído')
            .map((p: any) => (
              <div
                key={p.id}
                onClick={() => setInspectingProject(p)}
                className="bg-slate-900 border border-emerald-500/20 p-4 rounded-2xl opacity-80 hover:opacity-100 transition-all border-dashed border cursor-pointer"
              >
                <h5 className="font-bold text-emerald-500 text-xs">
                  {p.titulo}
                </h5>
                <Archive size={12} className="text-slate-700 mt-2 ml-auto" />
              </div>
            ))}
        </div>
      </div>

      {/* MODAL DE INSPEÇÃO DINÂMICA (VIEWER DE DOCUMENTO) */}
      {inspectingProject && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-md animate-in zoom-in-95">
          <div className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-[40px] shadow-2xl overflow-hidden">
            <div className="p-8 border-b border-slate-800 flex justify-between items-start bg-slate-950/50">
              <div>
                <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest bg-blue-500/10 px-3 py-1 rounded-full mb-4 inline-block border border-blue-500/20">
                  Autoria: {inspectingProject.comissao}
                </span>
                <h3 className="text-2xl font-black text-white uppercase tracking-tighter">
                  {inspectingProject.titulo}
                </h3>
              </div>
              <button
                onClick={() => setInspectingProject(null)}
                className="bg-slate-800 hover:bg-red-600/20 text-slate-400 hover:text-red-500 p-3 rounded-2xl transition-all"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-8 space-y-8 max-h-[60vh] overflow-y-auto custom-scrollbar">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="text-xs font-black text-slate-500 uppercase flex items-center gap-2">
                    <Target size={14} /> Escopo e Redação do Projeto
                  </h4>
                  <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap bg-slate-950 p-4 rounded-2xl border border-slate-800">
                    {inspectingProject.descricao}
                  </p>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-black text-slate-500 uppercase flex items-center gap-2">
                    <Clock size={14} /> Histórico de Governança
                  </h4>
                  <div className="border-l-2 border-slate-800 ml-3 space-y-6">
                    <div className="relative pl-6">
                      <div className="absolute left-[-9px] top-1 w-4 h-4 rounded-full bg-blue-600"></div>
                      <p className="text-xs font-bold text-white">
                        Protocolado no Sistema
                      </p>
                      <p className="text-[10px] text-slate-500">
                        ID Oficial: {inspectingProject.id}
                      </p>
                    </div>
                    <div className="relative pl-6">
                      <div
                        className={`absolute left-[-9px] top-1 w-4 h-4 rounded-full ${
                          String(inspectingProject.status).includes('Rejeitad')
                            ? 'bg-red-500'
                            : String(inspectingProject.status).trim() !==
                              'A Fazer'
                            ? 'bg-amber-500'
                            : 'bg-slate-800'
                        }`}
                      ></div>
                      <p className="text-xs font-bold text-white">
                        Deliberação Estatutária
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Status Atual:{' '}
                        <span className="font-bold text-white uppercase">
                          {inspectingProject.status}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-8 bg-slate-950/50 border-t border-slate-800 flex justify-between items-center">
              {inspectingProject.anexourl ? (
                <a
                  href={inspectingProject.anexourl}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl text-xs font-black flex items-center gap-2 transition-all shadow-lg"
                >
                  <ExternalLink size={16} /> LER PDF/DOCX COMPLETO
                </a>
              ) : (
                <span className="text-[10px] font-bold text-slate-600 italic flex items-center gap-1">
                  <FileBadge size={12} /> Nenhum anexo de Drive disponível.
                </span>
              )}
              <button
                onClick={() => setInspectingProject(null)}
                className="text-slate-500 hover:text-white text-xs font-black"
              >
                FECHAR
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CRIAÇÃO */}
      {isModalOpen && !isMembro && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-[40px] shadow-2xl my-8">
            <div className="p-8 border-b border-slate-800 flex justify-between items-center bg-slate-950/50">
              <div>
                <h3 className="text-2xl font-black text-white flex items-center gap-3">
                  <FileText className="text-blue-500" /> Protocolar Novo Projeto
                </h3>
                <p className="text-xs text-slate-500 mt-1 uppercase tracking-widest">
                  Publicando como:{' '}
                  <span className="text-blue-500 font-bold">
                    {comissaoDestino}
                  </span>
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-500 hover:text-red-500 bg-slate-800 p-2 rounded-xl transition-all"
              >
                <X size={24} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-8 grid md:grid-cols-2 gap-10"
            >
              {/* LADO ESQUERDO: METADADOS */}
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">
                    Título Oficial
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Torneio Interclasses"
                    className="w-full bg-slate-950 border border-slate-800 p-5 rounded-2xl text-white outline-none focus:border-blue-500"
                    value={formData.titulo}
                    onChange={(e) =>
                      setFormData({ ...formData, titulo: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">
                    Objetivos Esperados
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="O que se pretende alcançar?"
                    className="w-full bg-slate-950 border border-slate-800 p-5 rounded-2xl text-white outline-none focus:border-blue-500"
                    value={formData.objetivo}
                    onChange={(e) =>
                      setFormData({ ...formData, objetivo: e.target.value })
                    }
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">
                      Público-Alvo
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Alunos"
                      className="w-full bg-slate-950 border border-slate-800 p-5 rounded-2xl text-white outline-none focus:border-blue-500"
                      value={formData.publicoAlvo}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          publicoAlvo: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">
                      Orçamento Est.
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="R$ 0.00"
                      className="w-full bg-slate-950 border border-slate-800 p-5 rounded-2xl text-white outline-none focus:border-blue-500"
                      value={formData.custoEstimado}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          custoEstimado: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* LADO DIREITO: REDAÇÃO E ARQUIVO */}
              <div className="space-y-6 flex flex-col">
                <div className="flex-1 space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">
                    Justificativa e Detalhes
                  </label>
                  <textarea
                    required
                    placeholder="Descreva os processos, cronograma, necessidades..."
                    className="w-full h-full min-h-[200px] bg-slate-950 border border-slate-800 p-5 rounded-2xl text-white outline-none focus:border-blue-500 resize-none custom-scrollbar"
                    value={formData.descricaoDetalhada}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        descricaoDetalhada: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="bg-blue-600/5 border border-blue-500/20 p-6 rounded-3xl relative">
                  <label className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-4 block flex items-center gap-2">
                    <UploadCloud size={16} /> Anexo PDF/DOCX (Nativo)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="w-full text-xs text-slate-500 file:mr-4 file:py-3 file:px-6 file:rounded-xl file:border-0 file:text-xs file:font-black file:uppercase file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer transition-all"
                    onChange={handleFileChange}
                  />

                  {isProcessing && (
                    <div className="absolute inset-0 bg-slate-900/90 rounded-3xl flex flex-col items-center justify-center p-6 animate-in fade-in">
                      <p className="text-white font-black text-xs uppercase tracking-widest mb-4">
                        Sincronizando com Drive: {uploadProgress}%
                      </p>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="md:col-span-2 pt-6 border-t border-slate-800 flex justify-end gap-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-8 py-4 text-slate-500 text-xs font-black uppercase hover:text-white transition-all"
                >
                  Descartar
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-12 py-5 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 transition-all disabled:opacity-30 shadow-2xl"
                >
                  {isProcessing ? (
                    <RefreshCw className="animate-spin" size={20} />
                  ) : (
                    <CheckSquare size={20} />
                  )}
                  Protocolar Projeto Oficial
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
