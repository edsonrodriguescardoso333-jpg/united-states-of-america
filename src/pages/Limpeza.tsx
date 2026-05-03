import React, { useState, useEffect, useMemo } from 'react';
import { useERP } from '../context/ERPContext';
import { LimpezaService } from '../services/api';
import {
  Trophy,
  PlusCircle,
  Trash2,
  CheckCircle,
  RefreshCw,
  Settings,
  Activity,
  Medal,
  Star,
  BookOpen,
  ClipboardCheck,
  LayoutGrid,
  CheckSquare,
  Square,
  UserCheck,
  Key,
  LogOut,
  UserPlus,
  Camera,
  ExternalLink,
  BarChart3,
  AlertTriangle,
  Shield,
  Briefcase,
  FileText,
  Calendar,
  Clock,
} from 'lucide-react';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';

// ============================================================================
// MICROSERVIÇO E VARIÁVEIS DE AMBIENTE
// ============================================================================
const LIMPEZA_API_URL =
  'https://script.google.com/macros/s/AKfycbx37BelM21QBpL5NAgy5ZzSedFH_f-MakR59bHfEJHNYObOjxsLabyCgeNqk27trdw_/exec';
// 🔴 ID DA PASTA DO DRIVE ABSOLUTO 🔴
const DRIVE_FOLDER_ID_LIMPEZA = '15b_aOpSHa-gSQPjICcq0muK9fvMYBnHE';

const LISTA_GLOBAL_DISCIPLINAS = [
  'Arte',
  'Biologia',
  'Química',
  'Física',
  'Matemática',
  'Língua Portuguesa',
  'Inglês',
  'Educação Financeira',
  'Educação Física',
  'Filosofia',
  'Sociologia',
  'Projeto de Vida',
  'Redação e Leitura',
  'Orientação de Estudos de Matemática',
  'Orientação de Estudos de Língua Portuguesa',
  'Fundamentos da Logística',
  'Matemática Aplicada à Administração',
  'Carreira e Competências para o Mercado de Trabalho',
  'História',
  'Geografia',
  'Tecnologia',
  'Ciências',
  'Introdução à Administração, Legislação e Pessoas',
].sort();

const DIAS_SEMANA = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

type NotaType = 3 | 0 | -3;

export const Limpeza = () => {
  const { loggedUser, activeContext, loggedProfessor } = useERP();

  const [turmas, setTurmas] = useState<any[]>([]);
  const [pontos, setPontos] = useState<any[]>([]);
  const [atribuicoes, setAtribuicoes] = useState<any[]>([]);
  const [professores, setProfessores] = useState<any[]>([]);
  const [gestores, setGestores] = useState<any[]>([]);
  const [horarios, setHorarios] = useState<any[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // ============================================================================
  // GESTÃO DE IDENTIDADE (RBAC) - ISOLAMENTO ESTRITO DO DOCENTE
  // ============================================================================
  const HIGH_COMMAND = [
    'MASTER',
    'Coordenador Geral',
    'Vice-Coordenador Geral',
  ];
  const isHighCommand = HIGH_COMMAND.includes(activeContext?.cargo || '');

  const profAuth = loggedProfessor;
  const isGestorLimpeza = profAuth?.is_gestor === true;

  // Variável de Isolamento Absoluto
  const isProfessorLocal = !!profAuth && !profAuth.is_gestor;

  const canManageScore = isHighCommand || isGestorLimpeza || isProfessorLocal;
  const canViewAnalytics = isHighCommand || isGestorLimpeza;

  const [activeTab, setActiveTab] = useState<
    | 'LEADERBOARD'
    | 'ANALYTICS'
    | 'AUDITORIA'
    | 'ADMIN_TURMAS'
    | 'ADMIN_PROFS'
    | 'ADMIN_GESTORES'
    | 'ADMIN_HORARIOS'
  >(isGestorLimpeza || isProfessorLocal ? 'AUDITORIA' : 'LEADERBOARD');

  // Formulários Administrativos
  const [novaTurma, setNovaTurma] = useState<{
    nome: string;
    turno: string;
    disciplinas: string[];
  }>({ nome: '', turno: 'Manhã', disciplinas: [] });
  const [novoProf, setNovoProf] = useState({ nome: '', senha: '' });
  const [novoGestor, setNovoGestor] = useState({
    nome: '',
    senha: '',
    cargo: 'Coordenador',
  });
  const [novoHorario, setNovoHorario] = useState({
    idTurma: '',
    idProfessor: '',
    disciplina: '',
    diaSemana: 'Segunda-feira',
    horaInicio: '07:00',
    horaFim: '07:50',
  });

  // Atribuições
  const [profSelecionado, setProfSelecionado] = useState('');
  const [turmaProfSelecionada, setTurmaProfSelecionada] = useState('');
  const [discProfSelecionadas, setDiscProfSelecionadas] = useState<string[]>(
    []
  );

  // Motor de Auditoria
  const [turmaSelecionada, setTurmaSelecionada] = useState('');
  const [disciplinasAtuais, setDisciplinasAtuais] = useState<string[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<Record<string, NotaType>>({});
  const [fotoProva, setFotoProva] = useState<File | null>(null);

  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginForm, setLoginForm] = useState({ nome: '', senha: '' });

  // ============================================================================
  // COMUNICAÇÃO DE REDE
  // ============================================================================
  const execLimpeza = async (payload: any) => {
    const response = await fetch(LIMPEZA_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });
    return await response.json();
  };

  const fetchLimpezaData = async () => {
    setIsLoading(true);
    try {
      const res = await LimpezaService.fetchLimpezaData();
      if (res.status === 'success') {
        setTurmas(res.data.turmas || []);
        setPontos(res.data.pontos || []);
        setAtribuicoes(res.data.atribuicoes || []);
        setProfessores(res.data.professores || []);
        setGestores(res.data.gestores || []);
        setHorarios(res.data.horarios || []);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (LIMPEZA_API_URL !== 'COLE_AQUI_A_URL_DA_API') fetchLimpezaData();
  }, []);

  // ============================================================================
  // TIME-BASED ACCESS CONTROL (TBAC) E ROW-LEVEL SECURITY (RLS) PARA DOCENTES
  // ============================================================================
  const turmasPermitidas = useMemo(() => {
    if (isHighCommand || isGestorLimpeza) return turmas;
    if (isProfessorLocal) {
      // O docente SÓ VÊ as turmas onde tem horário cadastrado no dia de HOJE
      const diaHoje = DIAS_SEMANA[new Date().getDay()];
      const turmasComAulaHoje = horarios
        .filter(
          (h) =>
            String(h.id_professor).trim() ===
              String(profAuth.id_professor).trim() && h.diasemana === diaHoje
        )
        .map((h) => h.id_turma);

      return turmas.filter((t) => turmasComAulaHoje.includes(t.id_turma));
    }
    return [];
  }, [
    turmas,
    horarios,
    isHighCommand,
    isGestorLimpeza,
    isProfessorLocal,
    profAuth,
  ]);

  useEffect(() => {
    if (!turmaSelecionada) {
      setAvaliacoes({});
      setDisciplinasAtuais([]);
      setFotoProva(null);
      return;
    }
    const turmaInfo = turmas.find((t) => t.id_turma === turmaSelecionada);
    if (turmaInfo && turmaInfo.disciplinas) {
      try {
        let discParsed: string[] = JSON.parse(turmaInfo.disciplinas);

        if (isProfessorLocal) {
          // O docente SÓ AVALIA as disciplinas que leciona HOJE nesta turma específica
          const diaHoje = DIAS_SEMANA[new Date().getDay()];
          const disciplinasLecionadasHoje = horarios
            .filter(
              (h) =>
                String(h.id_professor).trim() ===
                  String(profAuth.id_professor).trim() &&
                h.id_turma === turmaSelecionada &&
                h.diasemana === diaHoje
            )
            .map((h) => h.disciplina);

          discParsed = discParsed.filter((d) =>
            disciplinasLecionadasHoje.includes(d)
          );
        }

        setDisciplinasAtuais(discParsed);
        const defaultState: Record<string, NotaType> = {};
        discParsed.forEach((disciplina) => {
          defaultState[disciplina] = 0;
        });
        setAvaliacoes(defaultState);
        setFotoProva(null);
      } catch (e) {
        setDisciplinasAtuais([]);
        setAvaliacoes({});
      }
    }
  }, [turmaSelecionada, turmas, isProfessorLocal, profAuth, horarios]);

  const totalPontosCalculado = useMemo(
    () => Object.values(avaliacoes).reduce((acc, curr) => acc + curr, 0),
    [avaliacoes]
  );

  // ============================================================================
  // PREDICTIVE ANALYTICS & LEADERBOARD
  // ============================================================================
  const analyticsData = useMemo(() => {
    const infracoesPorDisciplina: Record<string, number> = {};
    const evolucaoDiaria: Record<string, number> = {};

    pontos.forEach((p) => {
      const dataStr = new Date(p.data).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
      });
      if (!evolucaoDiaria[dataStr]) evolucaoDiaria[dataStr] = 0;
      evolucaoDiaria[dataStr] += Number(p.pontos);

      if (String(p.motivo).includes('Avaliações:')) {
        try {
          const avaliacoesAta = JSON.parse(p.motivo.split('Avaliações: ')[1]);
          Object.entries(avaliacoesAta).forEach(([disc, nota]) => {
            if (Number(nota) < 0) {
              if (!infracoesPorDisciplina[disc])
                infracoesPorDisciplina[disc] = 0;
              infracoesPorDisciplina[disc] += 1;
            }
          });
        } catch (e) {}
      }
    });

    const heatmapArray = Object.keys(infracoesPorDisciplina)
      .map((disc) => ({
        disciplina: disc,
        infracoes: infracoesPorDisciplina[disc],
      }))
      .sort((a, b) => b.infracoes - a.infracoes)
      .slice(0, 10);
    const timelineArray = Object.keys(evolucaoDiaria).map((data) => ({
      data,
      pontosDia: evolucaoDiaria[data],
    }));
    return { heatmapArray, timelineArray };
  }, [pontos]);

  const leaderboard = useMemo(() => {
    return turmas
      .map((t) => {
        const pTurma = pontos.filter((p) => p.id_turma === t.id_turma);
        let totalPts = 0;
        let positivas = 0;
        let negativas = 0;
        pTurma.forEach((p) => {
          const val = Number(p.pontos);
          totalPts += val;
          if (val > 0) positivas++;
          if (val < 0) negativas++;
        });
        return {
          ...t,
          pontos: totalPts,
          vitorias: positivas,
          derrotas: negativas,
          saldo: positivas - negativas,
        };
      })
      .sort((a, b) =>
        b.pontos !== a.pontos ? b.pontos - a.pontos : b.saldo - a.saldo
      );
  }, [turmas, pontos]);

  // ============================================================================
  // UPLOAD DE EVIDÊNCIA ESTRICTO (PDF E JPG SEM LIMITES DE TAMANHO)
  // ============================================================================
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files ? e.target.files[0] : null;
    if (file) {
      const validTypes = ['image/jpeg', 'image/jpg', 'application/pdf'];
      if (!validTypes.includes(file.type)) {
        alert(
          'Erro de Formato: Apenas ficheiros JPG ou PDF são permitidos para provas visuais.'
        );
        e.target.value = '';
        setFotoProva(null);
        return;
      }
      setFotoProva(file);
    }
  };

  const handleAuditoria = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageScore || !turmaSelecionada) return;
    if (
      totalPontosCalculado < 0 &&
      !fotoProva &&
      !window.confirm(
        'Aplicar penalidade sem prova em PDF/JPG? O Alerta será disparado. Continuar?'
      )
    )
      return;

    setIsProcessing(true);
    setUploadProgress(10);
    try {
      let fileData = null;
      let mimeType = null;
      let fileName = null;

      if (fotoProva) {
        setUploadProgress(30);
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(fotoProva);
          reader.onload = () => {
            const result = reader.result as string;
            resolve(result.includes(',') ? result.split(',')[1] : result);
          };
          reader.onerror = (error) => reject(error);
        });

        fileData = base64;
        mimeType = fotoProva.type;
        const isPdf = mimeType === 'application/pdf';
        fileName = `PROVA_${turmaSelecionada}_${new Date().getTime()}${
          isPdf ? '.pdf' : '.jpg'
        }`;

        setUploadProgress(70);
      }

      const registrador = isGestorLimpeza
        ? `${profAuth.cargo} ${profAuth.nome_professor}`
        : isProfessorLocal
        ? `Prof. ${profAuth.nome_professor}`
        : loggedUser?.nome;

      const res = await execLimpeza({
        action: 'addPoints',
        idTurma: turmaSelecionada,
        pontos: totalPontosCalculado,
        motivo: `Auditoria Diária | Avaliações: ${JSON.stringify(avaliacoes)}`,
        loggedUser: registrador,
        folderId: DRIVE_FOLDER_ID_LIMPEZA,
        fileData,
        mimeType,
        fileName,
      });

      if (res.status === 'success') {
        setUploadProgress(100);
        const nomeDaTurma =
          turmas.find((t) => t.id_turma === turmaSelecionada)?.nome_turma ||
          'Turma';
        alert(
          `✅ Auditoria de ${nomeDaTurma} arquivada no Cofre de Evidências!`
        );
        setTurmaSelecionada('');
        setFotoProva(null);
        fetchLimpezaData();
        setActiveTab('LEADERBOARD');
      } else alert(res.message);
    } finally {
      setTimeout(() => {
        setIsProcessing(false);
        setUploadProgress(0);
      }, 500);
    }
  };

  // ============================================================================
  // ADMINISTRAÇÃO E CADASTROS
  // ============================================================================
  const handleRegisterTurma = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHighCommand || novaTurma.disciplinas.length === 0) return;
    setIsProcessing(true);
    try {
      const res = await execLimpeza({ action: 'registerTurma', ...novaTurma });
      if (res.status === 'success') {
        alert('✅ Turma inserida!');
        setNovaTurma({ nome: '', turno: 'Manhã', disciplinas: [] });
        fetchLimpezaData();
      } else alert(res.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRegisterProfessor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHighCommand) return;
    setIsProcessing(true);
    try {
      const res = await execLimpeza({
        action: 'registerProfessor',
        ...novoProf,
      });
      if (res.status === 'success') {
        alert('✅ Professor cadastrado!');
        setNovoProf({ nome: '', senha: '' });
        fetchLimpezaData();
      } else alert(res.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRegisterGestor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHighCommand) return;
    setIsProcessing(true);
    try {
      const res = await execLimpeza({
        action: 'registerGestor',
        ...novoGestor,
      });
      if (res.status === 'success') {
        alert('✅ Gestor cadastrado!');
        setNovoGestor({ nome: '', senha: '', cargo: 'Coordenador' });
        fetchLimpezaData();
      } else alert(res.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRegisterHorario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !isHighCommand ||
      !novoHorario.idTurma ||
      !novoHorario.idProfessor ||
      !novoHorario.disciplina
    )
      return;
    setIsProcessing(true);
    try {
      const res = await execLimpeza({
        action: 'registerHorario',
        ...novoHorario,
      });
      if (res.status === 'success') {
        alert('✅ Horário adicionado à grade!');
        fetchLimpezaData();
      } else alert(res.message);
    } finally {
      setIsProcessing(false);
    }
  };

  // ✅ CORREÇÃO APLICADA AQUI: Função reinserida perfeitamente
  const handleRegisterAtribuicao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHighCommand || !profSelecionado || !turmaProfSelecionada) return;
    setIsProcessing(true);
    try {
      const res = await execLimpeza({
        action: 'registerAtribuicao',
        idProfessor: profSelecionado,
        idTurma: turmaProfSelecionada,
        disciplinas: discProfSelecionadas,
      });
      if (res.status === 'success') {
        alert('✅ Permissões atualizadas!');
        setProfSelecionado('');
        setTurmaProfSelecionada('');
        setDiscProfSelecionadas([]);
        fetchLimpezaData();
      } else alert(res.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteRecord = async (
    idRegistro: string,
    actionType: 'deleteRecord' | 'deleteHorario' = 'deleteRecord'
  ) => {
    if (!isHighCommand && !isGestorLimpeza) return;
    if (!window.confirm('Confirmar exclusão?')) return;
    setIsProcessing(true);
    try {
      const payload =
        actionType === 'deleteHorario'
          ? { action: 'deleteHorario', idHorario: idRegistro }
          : { action: 'deleteRecord', idRegistro };
      const res = await execLimpeza(payload);
      if (res.status === 'success') fetchLimpezaData();
    } finally {
      setIsProcessing(false);
    }
  };

  const disciplinasDaTurmaParaProf = useMemo(() => {
    if (!turmaProfSelecionada) return [];
    const t = turmas.find((t) => t.id_turma === turmaProfSelecionada);
    if (!t || !t.disciplinas) return [];
    try {
      return JSON.parse(t.disciplinas);
    } catch {
      return [];
    }
  }, [turmaProfSelecionada, turmas]);

  const disciplinasDaTurmaParaHorario = useMemo(() => {
    if (!novoHorario.idTurma) return [];
    const t = turmas.find((t) => t.id_turma === novoHorario.idTurma);
    if (!t || !t.disciplinas) return [];
    try {
      return JSON.parse(t.disciplinas);
    } catch {
      return [];
    }
  }, [novoHorario.idTurma, turmas]);

  useEffect(() => {
    setDiscProfSelecionadas([]);
  }, [turmaProfSelecionada]);

  const handleLoginProfessor = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    try {
      const res = await execLimpeza({ action: 'loginProfessor', ...loginForm });
      if (res.status === 'success') window.location.reload();
      else alert(res.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      {/* HEADER E PORTAL DO DOCENTE */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-800 pb-6 gap-6">
        <div>
          <h1
            className={`text-3xl font-black text-white flex items-center gap-3`}
          >
            <Trophy
              className={
                isGestorLimpeza
                  ? 'text-amber-500'
                  : isProfessorLocal
                  ? 'text-blue-500'
                  : 'text-emerald-500'
              }
              size={32}
            />{' '}
            Projeto Escola Limpa
          </h1>
          <p className="text-slate-400 text-sm mt-2">
            Auditoria Curricular Dinâmica e Gestão Docente
          </p>
        </div>
        <div className="flex items-center gap-3">
          {!isHighCommand && !profAuth && (
            <button
              onClick={() => setLoginModalOpen(true)}
              className="flex items-center gap-2 px-4 py-3 bg-blue-600/10 hover:bg-blue-600 text-blue-500 hover:text-white border border-blue-500/20 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
            >
              <Key size={16} /> Acesso Docente Local
            </button>
          )}
          {profAuth && (
            <div className="flex items-center gap-4 bg-slate-900 border border-slate-800 p-2 pl-4 rounded-xl">
              <div>
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                  {isGestorLimpeza ? 'Sessão Administrativa' : 'Sessão Docente'}
                </p>
                <p
                  className={`text-xs font-bold uppercase ${
                    isGestorLimpeza ? 'text-amber-500' : 'text-blue-500'
                  }`}
                >
                  {profAuth.nome_professor}
                </p>
              </div>
            </div>
          )}
          <button
            onClick={fetchLimpezaData}
            disabled={isLoading}
            className="p-3 bg-slate-900 border border-slate-800 rounded-xl hover:text-white transition-all text-slate-500"
          >
            <RefreshCw size={20} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {LIMPEZA_API_URL === 'COLE_AQUI_A_URL_DA_API' && (
        <div className="bg-amber-500/10 border border-amber-500 text-amber-500 p-6 rounded-2xl flex items-start gap-4">
          <AlertTriangle className="shrink-0" />
          <div>
            <h3 className="font-black uppercase tracking-widest">
              Setup Incompleto
            </h3>
            <p className="text-sm">Insira a URL da API Limpeza.</p>
          </div>
        </div>
      )}

      {/* ======================================================================
          ABAS DE NAVEGAÇÃO - BLINDAGEM ESTRUTURAL (HARD BLOCK PARA PROFESSORES)
      ====================================================================== */}
      <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-2">
        <button
          onClick={() => setActiveTab('LEADERBOARD')}
          className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'LEADERBOARD'
              ? isProfessorLocal
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-emerald-600 text-white shadow-lg'
              : 'bg-slate-900 text-slate-500 hover:text-white border border-slate-800'
          }`}
        >
          <Trophy size={16} /> Campeonato
        </button>

        {canManageScore && (
          <button
            onClick={() => setActiveTab('AUDITORIA')}
            className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === 'AUDITORIA'
                ? isProfessorLocal
                  ? 'bg-blue-600 text-white shadow-blue-900/20'
                  : 'bg-emerald-600 text-white shadow-emerald-900/20'
                : 'bg-slate-900 text-slate-500 hover:text-white border border-slate-800'
            }`}
          >
            <ClipboardCheck size={16} /> Auditoria In Loco
          </button>
        )}

        {/* 🔒 BLINDAGEM ABSOLUTA: Oculto para Docentes */}
        {!isProfessorLocal && (
          <>
            {canViewAnalytics && (
              <button
                onClick={() => setActiveTab('ANALYTICS')}
                className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all whitespace-nowrap ${
                  activeTab === 'ANALYTICS'
                    ? 'bg-amber-600 text-white shadow-lg shadow-amber-900/20'
                    : 'bg-slate-900 text-amber-500 hover:bg-amber-500/10 border border-amber-500/20'
                }`}
              >
                <BarChart3 size={16} /> BI & Heatmap
              </button>
            )}

            {isHighCommand && (
              <>
                <button
                  onClick={() => setActiveTab('ADMIN_TURMAS')}
                  className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all whitespace-nowrap ${
                    activeTab === 'ADMIN_TURMAS'
                      ? 'bg-slate-800 text-white border-slate-600'
                      : 'bg-slate-900 text-slate-500 hover:text-white border border-slate-800'
                  }`}
                >
                  <Settings size={16} /> Turmas
                </button>
                <button
                  onClick={() => setActiveTab('ADMIN_PROFS')}
                  className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all whitespace-nowrap ${
                    activeTab === 'ADMIN_PROFS'
                      ? 'bg-slate-800 text-white border-slate-600'
                      : 'bg-slate-900 text-slate-500 hover:text-white border border-slate-800'
                  }`}
                >
                  <UserCheck size={16} /> Docentes
                </button>
                <button
                  onClick={() => setActiveTab('ADMIN_HORARIOS')}
                  className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all whitespace-nowrap ${
                    activeTab === 'ADMIN_HORARIOS'
                      ? 'bg-slate-800 text-white border-slate-600'
                      : 'bg-slate-900 text-slate-500 hover:text-white border border-slate-800'
                  }`}
                >
                  <Calendar size={16} /> Calendário (Grade)
                </button>
                <button
                  onClick={() => setActiveTab('ADMIN_GESTORES')}
                  className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all whitespace-nowrap ${
                    activeTab === 'ADMIN_GESTORES'
                      ? 'bg-slate-800 text-white border-slate-600'
                      : 'bg-slate-900 text-slate-500 hover:text-white border border-slate-800'
                  }`}
                >
                  <Briefcase size={16} /> Coordenação
                </button>
              </>
            )}
          </>
        )}
      </div>

      {/* ======================================================================
          ABA 1: LEADERBOARD E FEED DE AUDITORIA
      ====================================================================== */}
      {activeTab === 'LEADERBOARD' && (
        <div className="grid lg:grid-cols-3 gap-8 animate-in slide-in-from-right-8">
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-[40px] overflow-hidden shadow-2xl">
            <div className="p-8 border-b border-slate-800 bg-slate-950/50 flex items-center gap-3">
              <Medal
                className={
                  isProfessorLocal ? 'text-blue-500' : 'text-emerald-500'
                }
                size={24}
              />
              <h3 className="text-sm font-black text-white uppercase tracking-widest">
                Classificação Geral
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[500px]">
                <thead>
                  <tr className="bg-slate-950/80 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-800">
                    <th className="p-6 w-16 text-center">POS</th>
                    <th className="p-6">Turma Concorrente</th>
                    <th className="p-6 text-center">Pontos Acumulados</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {leaderboard.map((t, i) => (
                    <tr
                      key={t.id_turma}
                      className={`transition-colors ${
                        i === 0
                          ? isProfessorLocal
                            ? 'bg-blue-500/5'
                            : 'bg-emerald-500/5'
                          : 'hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="p-6 text-center">
                        {i === 0 ? (
                          <Star
                            size={20}
                            className="text-amber-500 fill-amber-500 mx-auto"
                          />
                        ) : (
                          <span className="font-black text-slate-600">
                            {i + 1}º
                          </span>
                        )}
                      </td>
                      <td className="p-6">
                        <p className="font-bold text-white text-sm uppercase">
                          {t.nome_turma}
                        </p>
                        <p className="text-[10px] text-slate-500 font-black tracking-widest uppercase mt-1">
                          {t.turno}
                        </p>
                      </td>
                      <td className="p-6 text-center">
                        <span
                          className={`text-xl font-black ${
                            t.pontos > 0
                              ? isProfessorLocal
                                ? 'text-blue-500'
                                : 'text-emerald-500'
                              : t.pontos < 0
                              ? 'text-red-500'
                              : 'text-slate-400'
                          }`}
                        >
                          {t.pontos}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-[40px] p-8 shadow-2xl flex flex-col h-full max-h-[600px]">
            <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6 border-b border-slate-800 pb-4">
              Feed de Auditorias
            </h3>
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-2">
              {pontos
                .slice()
                .reverse()
                .map((p, i) => {
                  const turmaAlvo =
                    turmas.find((t) => t.id_turma === p.id_turma)?.nome_turma ||
                    'Turma Excluída';
                  const isPositivo = Number(p.pontos) >= 0;
                  return (
                    <div
                      key={i}
                      className="bg-slate-950 border border-slate-800 p-4 rounded-2xl flex flex-col group"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <p className="font-bold text-white text-xs uppercase">
                          {turmaAlvo}
                        </p>
                        <span
                          className={`text-sm font-black ${
                            isPositivo
                              ? isProfessorLocal
                                ? 'text-blue-500'
                                : 'text-emerald-500'
                              : 'text-red-500'
                          }`}
                        >
                          {isPositivo ? '+' : ''}
                          {p.pontos}
                        </span>
                      </div>
                      <p
                        className="text-[9px] text-slate-500 line-clamp-2"
                        title={p.motivo}
                      >
                        {p.motivo}
                      </p>

                      <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-800/50">
                        <p className="text-[8px] font-mono text-slate-600">
                          Por: {p.registradopor}
                        </p>
                        <div className="flex gap-3 items-center">
                          {p.anexourl && (
                            <a
                              href={p.anexourl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[9px] font-black text-blue-500 uppercase tracking-widest flex items-center gap-1 hover:text-white transition-colors bg-blue-500/10 px-2 py-1 rounded"
                            >
                              <FileText size={10} /> Prova
                            </a>
                          )}
                          {!isProfessorLocal &&
                            (isHighCommand || isGestorLimpeza) && (
                              <button
                                onClick={() =>
                                  handleDeleteRecord(p.id_registro)
                                }
                                className="text-slate-700 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          ABA 2: BI PREDITIVO (VISÍVEL APENAS PARA ADMIN E GESTORES)
      ====================================================================== */}
      {activeTab === 'ANALYTICS' && canViewAnalytics && (
        <div className="grid lg:grid-cols-2 gap-8 animate-in slide-in-from-right-8">
          <div className="bg-slate-900 border border-slate-800 rounded-[40px] p-8 shadow-2xl">
            <h3 className="text-sm font-black text-amber-500 uppercase tracking-widest flex items-center gap-2 mb-6">
              <AlertTriangle size={18} /> Heatmap de Infrações por Disciplina
            </h3>
            <div className="h-[300px] w-full">
              {analyticsData.heatmapArray.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analyticsData.heatmapArray}
                    layout="vertical"
                    margin={{ top: 0, right: 30, left: 20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#1e293b"
                      horizontal={false}
                    />
                    <XAxis type="number" stroke="#64748b" fontSize={10} />
                    <YAxis
                      dataKey="disciplina"
                      type="category"
                      stroke="#64748b"
                      fontSize={9}
                      width={120}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#1e293b',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="infracoes"
                      name="Salas Sujas (-3)"
                      fill="#ef4444"
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-600 text-xs font-bold uppercase">
                  Sem ocorrências.
                </div>
              )}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-[40px] p-8 shadow-2xl">
            <h3 className="text-sm font-black text-amber-500 uppercase tracking-widest flex items-center gap-2 mb-6">
              <Activity size={18} /> Volume Diário (Pontos)
            </h3>
            <div className="h-[300px] w-full">
              {analyticsData.timelineArray.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={analyticsData.timelineArray}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#1e293b"
                      vertical={false}
                    />
                    <XAxis dataKey="data" stroke="#64748b" fontSize={10} />
                    <YAxis stroke="#64748b" fontSize={10} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#1e293b',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="pontosDia"
                      name="Balanço do Dia"
                      stroke="#10b981"
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#10b981', strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-600 text-xs font-bold uppercase">
                  Sem fluxo de pontos.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          ABA 3: AUDITORIA CURRICULAR E UPLOAD DE PROVA (PDF/JPG)
      ====================================================================== */}
      {activeTab === 'AUDITORIA' && canManageScore && (
        <div className="bg-slate-900 border border-slate-800 rounded-[40px] p-8 md:p-12 shadow-2xl animate-in slide-in-from-right-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-6 border-b border-slate-800 pb-8">
            <div className="w-full md:w-1/2">
              <label
                className={`text-[10px] font-black ${
                  isProfessorLocal ? 'text-blue-500' : 'text-emerald-500'
                } uppercase tracking-widest mb-2 block`}
              >
                1. Selecionar Turma In Loco
              </label>
              <select
                className={`w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white font-bold outline-none focus:border-${
                  isProfessorLocal ? 'blue' : 'emerald'
                }-500`}
                value={turmaSelecionada}
                onChange={(e) => setTurmaSelecionada(e.target.value)}
              >
                <option value="">
                  {turmasPermitidas.length > 0
                    ? 'Aguardando seleção...'
                    : 'Nenhuma turma atribuída a você para hoje.'}
                </option>
                {turmasPermitidas.map((t) => (
                  <option key={t.id_turma} value={t.id_turma}>
                    {t.nome_turma} ({t.turno})
                  </option>
                ))}
              </select>
            </div>
            {turmaSelecionada && (
              <div className="w-full md:w-1/3 bg-slate-950 p-4 rounded-2xl border border-slate-800 flex justify-between items-center">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Saldo Auditado:
                </span>
                <span
                  className={`text-4xl font-black ${
                    totalPontosCalculado > 0
                      ? isProfessorLocal
                        ? 'text-blue-500'
                        : 'text-emerald-500'
                      : totalPontosCalculado < 0
                      ? 'text-red-500'
                      : 'text-slate-500'
                  }`}
                >
                  {totalPontosCalculado > 0 ? '+' : ''}
                  {totalPontosCalculado}
                </span>
              </div>
            )}
          </div>

          {turmaSelecionada && disciplinasAtuais.length > 0 && (
            <form
              onSubmit={handleAuditoria}
              className="space-y-8 animate-in fade-in"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {disciplinasAtuais.map((disciplina) => (
                  <div
                    key={disciplina}
                    className="bg-slate-950 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between"
                  >
                    <h4 className="font-bold text-white text-sm mb-4 flex items-center gap-2">
                      <BookOpen
                        size={14}
                        className={
                          isProfessorLocal
                            ? 'text-blue-500'
                            : 'text-emerald-500'
                        }
                      />{' '}
                      {disciplina}
                    </h4>
                    <div className="flex bg-slate-900 rounded-xl p-1 border border-slate-800">
                      <button
                        type="button"
                        onClick={() =>
                          setAvaliacoes((prev) => ({
                            ...prev,
                            [disciplina]: 3,
                          }))
                        }
                        className={`flex-1 py-2 text-[10px] font-black uppercase rounded-lg transition-all ${
                          avaliacoes[disciplina] === 3
                            ? isProfessorLocal
                              ? 'bg-blue-500 text-white'
                              : 'bg-emerald-500 text-white'
                            : 'text-slate-500 hover:text-white'
                        }`}
                      >
                        Limpo (+3)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAvaliacoes((prev) => ({
                            ...prev,
                            [disciplina]: 0,
                          }))
                        }
                        className={`flex-1 py-2 text-[10px] font-black uppercase rounded-lg transition-all ${
                          avaliacoes[disciplina] === 0
                            ? 'bg-slate-700 text-white shadow-lg'
                            : 'text-slate-500 hover:text-white'
                        }`}
                      >
                        Regular (0)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAvaliacoes((prev) => ({
                            ...prev,
                            [disciplina]: -3,
                          }))
                        }
                        className={`flex-1 py-2 text-[10px] font-black uppercase rounded-lg transition-all ${
                          avaliacoes[disciplina] === -3
                            ? 'bg-red-500 text-white shadow-lg'
                            : 'text-slate-500 hover:text-red-400'
                        }`}
                      >
                        Sujo (-3)
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* UPLOAD RESTRITO E BLINDADO: APENAS JPG E PDF */}
              {totalPontosCalculado < 0 && (
                <div className="bg-red-500/10 border border-red-500/30 p-6 rounded-3xl animate-in zoom-in-95">
                  <h3 className="text-sm font-black text-red-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                    <FileText size={18} /> Anexar Prova Visual da Infração
                  </h3>
                  <p className="text-xs text-red-500/70 mb-4 font-bold">
                    Opcional: Respalde a avaliação negativa anexando um
                    documento (Apenas JPG ou PDF). O arquivo será salvo no Cofre
                    de Evidências.
                  </p>
                  <input
                    type="file"
                    accept=".pdf, .jpg, .jpeg"
                    onChange={handleFileChange}
                    className="w-full text-xs text-slate-500 file:mr-4 file:py-3 file:px-6 file:rounded-xl file:border-0 file:text-xs file:font-black file:uppercase file:bg-red-600 file:text-white hover:file:bg-red-500 cursor-pointer transition-all"
                  />
                </div>
              )}

              <div className="border-t border-slate-800 pt-8 flex justify-end">
                <button
                  type="submit"
                  disabled={isProcessing}
                  className={`relative overflow-hidden hover:bg-opacity-80 text-white px-10 py-5 rounded-2xl font-black uppercase tracking-widest flex items-center gap-3 shadow-xl ${
                    isProfessorLocal
                      ? 'bg-blue-600 shadow-blue-900/20'
                      : 'bg-emerald-600 shadow-emerald-900/20'
                  }`}
                >
                  {isProcessing ? (
                    <>
                      <div className="absolute inset-0 bg-slate-900/80 flex items-center justify-center z-10">
                        <span className="text-xs tracking-widest">
                          {uploadProgress}% - A Enviar...
                        </span>
                        <div
                          className="absolute bottom-0 left-0 h-1 bg-white transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                      <RefreshCw className="animate-spin opacity-0" size={20} />
                    </>
                  ) : (
                    <CheckCircle size={20} />
                  )}{' '}
                  Protocolar Auditoria
                </button>
              </div>
            </form>
          )}

          {turmaSelecionada && disciplinasAtuais.length === 0 && (
            <div className="py-10 text-center opacity-50 flex flex-col items-center">
              <LayoutGrid size={48} className="text-slate-600 mb-4" />
              <h3 className="text-lg font-black text-slate-500 uppercase tracking-widest">
                Sem Acesso / Sem Aulas Hoje
              </h3>
              <p className="text-slate-500 text-sm mt-2">
                Você não possui aulas agendadas para hoje nesta turma.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ======================================================================
          ADMINISTRATION PANELS (Restritos a MASTER / GESTORES)
      ====================================================================== */}
      {!isProfessorLocal && activeTab === 'ADMIN_TURMAS' && isHighCommand && (
        <div className="bg-slate-900 border border-slate-800 rounded-[40px] p-8 md:p-12 shadow-2xl relative overflow-hidden animate-in slide-in-from-right-8 max-w-5xl mx-auto">
          <h2 className="text-2xl font-black text-white uppercase tracking-tighter mb-8">
            Inscrição de Turmas e Matrizes
          </h2>
          <form onSubmit={handleRegisterTurma} className="space-y-8">
            <div className="flex gap-4">
              <input
                type="text"
                required
                placeholder="Nome da Turma"
                className="flex-1 bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-emerald-500"
                value={novaTurma.nome}
                onChange={(e) =>
                  setNovaTurma({ ...novaTurma, nome: e.target.value })
                }
              />
              <select
                className="w-1/3 bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white font-bold outline-none focus:border-emerald-500"
                value={novaTurma.turno}
                onChange={(e) =>
                  setNovaTurma({ ...novaTurma, turno: e.target.value })
                }
              >
                <option value="Manhã">Manhã</option>
                <option value="Tarde">Tarde</option>
                <option value="Noite">Noite</option>
                <option value="Integral">Integral</option>
              </select>
            </div>
            <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl">
              <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-4">
                <h3 className="text-xs font-black text-emerald-500 uppercase tracking-widest flex items-center gap-2">
                  <BookOpen size={16} /> Matriz Curricular da Turma
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {LISTA_GLOBAL_DISCIPLINAS.map((disc) => {
                  const isChecked = novaTurma.disciplinas.includes(disc);
                  return (
                    <div
                      key={disc}
                      onClick={() =>
                        setNovaTurma((prev) => ({
                          ...prev,
                          disciplinas: isChecked
                            ? prev.disciplinas.filter((d) => d !== disc)
                            : [...prev.disciplinas, disc],
                        }))
                      }
                      className={`flex items-start gap-3 cursor-pointer p-3 rounded-xl border transition-all ${
                        isChecked
                          ? 'bg-emerald-600/10 border-emerald-500 text-emerald-400'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <div className="mt-0.5">
                        {isChecked ? (
                          <CheckSquare size={16} className="text-emerald-500" />
                        ) : (
                          <Square size={16} className="text-slate-600" />
                        )}
                      </div>
                      <span className="text-[10px] font-bold uppercase leading-tight select-none">
                        {disc}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end pt-4">
              <button
                type="submit"
                disabled={isProcessing}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-10 py-5 rounded-2xl font-black uppercase tracking-widest"
              >
                <PlusCircle size={20} className="inline mr-2" /> REGISTRAR TURMA
              </button>
            </div>
          </form>
        </div>
      )}

      {!isProfessorLocal && activeTab === 'ADMIN_PROFS' && isHighCommand && (
        <div className="grid lg:grid-cols-2 gap-8 animate-in slide-in-from-right-8">
          <div className="bg-slate-900 border border-slate-800 rounded-[40px] p-8 shadow-2xl">
            <h2 className="text-xl font-black text-white uppercase tracking-tighter mb-2">
              Cadastrar Professor
            </h2>
            <form onSubmit={handleRegisterProfessor} className="space-y-4 mt-8">
              <input
                type="text"
                required
                placeholder="Nome do Professor"
                className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-emerald-500"
                value={novoProf.nome}
                onChange={(e) =>
                  setNovoProf({ ...novoProf, nome: e.target.value })
                }
              />
              <input
                type="password"
                required
                placeholder="Senha de Acesso"
                className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-emerald-500"
                value={novoProf.senha}
                onChange={(e) =>
                  setNovoProf({ ...novoProf, senha: e.target.value })
                }
              />
              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-4 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl font-black uppercase tracking-widest flex justify-center gap-2"
              >
                <UserPlus size={18} /> Cadastrar Docente
              </button>
            </form>
            <div className="mt-8 border-t border-slate-800 pt-6">
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-4">
                Professores Cadastrados
              </h3>
              <div className="flex flex-wrap gap-2">
                {professores.map((p: any) => (
                  <span
                    key={p.id_professor}
                    className="bg-slate-950 border border-slate-800 text-slate-300 text-[10px] font-bold uppercase px-3 py-1.5 rounded-lg"
                  >
                    {p.nome_professor}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-[40px] p-8 shadow-2xl">
            <h2 className="text-xl font-black text-white uppercase tracking-tighter mb-2">
              Atribuição de Aulas (RLS Básica)
            </h2>
            <form
              onSubmit={handleRegisterAtribuicao}
              className="space-y-6 mt-8"
            >
              <select
                required
                className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white font-bold outline-none focus:border-emerald-500"
                value={profSelecionado}
                onChange={(e) => setProfSelecionado(e.target.value)}
              >
                <option value="">Selecionar Professor...</option>
                {professores.map((p: any) => (
                  <option key={p.id_professor} value={p.id_professor}>
                    {p.nome_professor}
                  </option>
                ))}
              </select>
              <select
                required
                className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white font-bold outline-none focus:border-emerald-500"
                value={turmaProfSelecionada}
                onChange={(e) => setTurmaProfSelecionada(e.target.value)}
              >
                <option value="">Selecionar Turma Alvo...</option>
                {turmas.map((t) => (
                  <option key={t.id_turma} value={t.id_turma}>
                    {t.nome_turma} ({t.turno})
                  </option>
                ))}
              </select>

              {turmaProfSelecionada && (
                <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl max-h-[250px] overflow-y-auto custom-scrollbar">
                  <h3 className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-3">
                    Matérias Lecionadas na Turma
                  </h3>
                  <div className="flex flex-col gap-2">
                    {disciplinasDaTurmaParaProf.map((disc: string) => {
                      const isChecked = discProfSelecionadas.includes(disc);
                      return (
                        <div
                          key={disc}
                          onClick={() =>
                            setDiscProfSelecionadas((prev) =>
                              prev.includes(disc)
                                ? prev.filter((d) => d !== disc)
                                : [...prev, disc]
                            )
                          }
                          className={`flex items-center gap-3 cursor-pointer p-2 rounded-lg border transition-all ${
                            isChecked
                              ? 'bg-emerald-600/20 border-emerald-500 text-emerald-400'
                              : 'border-slate-800 text-slate-400'
                          }`}
                        >
                          {isChecked ? (
                            <CheckSquare
                              size={14}
                              className="text-emerald-500"
                            />
                          ) : (
                            <Square size={14} className="text-slate-600" />
                          )}
                          <span className="text-[10px] font-bold uppercase select-none">
                            {disc}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <button
                type="submit"
                disabled={
                  isProcessing || !profSelecionado || !turmaProfSelecionada
                }
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white rounded-2xl font-black uppercase tracking-widest transition-all"
              >
                SALVAR ATRIBUIÇÃO
              </button>
            </form>
          </div>
        </div>
      )}

      {!isProfessorLocal && activeTab === 'ADMIN_HORARIOS' && isHighCommand && (
        <div className="bg-slate-900 border border-slate-800 rounded-[40px] p-8 shadow-2xl max-w-5xl mx-auto animate-in slide-in-from-right-8">
          <h2 className="text-2xl font-black text-white uppercase tracking-tighter mb-2">
            Grade Horária Escolar (TBAC)
          </h2>
          <div className="grid lg:grid-cols-3 gap-8 mt-8">
            <div className="lg:col-span-1 space-y-4">
              <form
                onSubmit={handleRegisterHorario}
                className="space-y-4 bg-slate-950 border border-slate-800 p-6 rounded-3xl"
              >
                <h3 className="text-xs font-black text-emerald-500 uppercase tracking-widest mb-4">
                  Adicionar Horário
                </h3>
                <select
                  required
                  className="w-full bg-slate-900 border border-slate-800 p-3 rounded-xl text-white text-xs font-bold outline-none"
                  value={novoHorario.idTurma}
                  onChange={(e) =>
                    setNovoHorario({
                      ...novoHorario,
                      idTurma: e.target.value,
                      disciplina: '',
                    })
                  }
                >
                  <option value="">1. Turma...</option>
                  {turmas.map((t) => (
                    <option key={t.id_turma} value={t.id_turma}>
                      {t.nome_turma}
                    </option>
                  ))}
                </select>
                <select
                  required
                  className="w-full bg-slate-900 border border-slate-800 p-3 rounded-xl text-white text-xs font-bold outline-none"
                  value={novoHorario.idProfessor}
                  onChange={(e) =>
                    setNovoHorario({
                      ...novoHorario,
                      idProfessor: e.target.value,
                    })
                  }
                >
                  <option value="">2. Professor...</option>
                  {professores.map((p: any) => (
                    <option key={p.id_professor} value={p.id_professor}>
                      {p.nome_professor}
                    </option>
                  ))}
                </select>
                <select
                  required
                  className="w-full bg-slate-900 border border-slate-800 p-3 rounded-xl text-white text-xs font-bold outline-none"
                  value={novoHorario.disciplina}
                  onChange={(e) =>
                    setNovoHorario({
                      ...novoHorario,
                      disciplina: e.target.value,
                    })
                  }
                >
                  <option value="">3. Disciplina...</option>
                  {disciplinasDaTurmaParaHorario.map((disc: string) => (
                    <option key={disc} value={disc}>
                      {disc}
                    </option>
                  ))}
                </select>
                <select
                  required
                  className="w-full bg-slate-900 border border-slate-800 p-3 rounded-xl text-white text-xs font-bold outline-none"
                  value={novoHorario.diaSemana}
                  onChange={(e) =>
                    setNovoHorario({
                      ...novoHorario,
                      diaSemana: e.target.value,
                    })
                  }
                >
                  {DIAS_SEMANA.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <input
                    type="time"
                    required
                    className="flex-1 bg-slate-900 border border-slate-800 p-3 rounded-xl text-white text-xs font-bold outline-none"
                    value={novoHorario.horaInicio}
                    onChange={(e) =>
                      setNovoHorario({
                        ...novoHorario,
                        horaInicio: e.target.value,
                      })
                    }
                  />
                  <input
                    type="time"
                    required
                    className="flex-1 bg-slate-900 border border-slate-800 p-3 rounded-xl text-white text-xs font-bold outline-none"
                    value={novoHorario.horaFim}
                    onChange={(e) =>
                      setNovoHorario({
                        ...novoHorario,
                        horaFim: e.target.value,
                      })
                    }
                  />
                </div>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black uppercase tracking-widest mt-4"
                >
                  Gravar na Grade
                </button>
              </form>
            </div>
            <div className="lg:col-span-2">
              <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 h-full max-h-[500px] overflow-y-auto custom-scrollbar">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <Clock size={16} /> Horários Cadastrados
                </h3>
                <div className="space-y-3">
                  {horarios.map((h, i) => {
                    const tNome =
                      turmas.find((t) => t.id_turma === h.id_turma)
                        ?.nome_turma || 'N/A';
                    const pNome =
                      professores.find((p) => p.id_professor === h.id_professor)
                        ?.nome_professor || 'N/A';
                    return (
                      <div
                        key={i}
                        className="flex justify-between items-center bg-slate-900 p-3 rounded-xl border border-slate-800 group"
                      >
                        <div>
                          <p className="text-xs font-bold text-white uppercase">
                            {tNome}{' '}
                            <span className="text-emerald-500 mx-2">•</span>{' '}
                            {h.disciplina}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            {h.diasemana} das {h.horainicio} às {h.horafim} |
                            Prof: {pNome}
                          </p>
                        </div>
                        <button
                          onClick={() =>
                            handleDeleteRecord(h.id_horario, 'deleteHorario')
                          }
                          className="text-slate-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                  {horarios.length === 0 && (
                    <p className="text-xs text-slate-600 italic">
                      Nenhum horário cadastrado.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {!isProfessorLocal && activeTab === 'ADMIN_GESTORES' && isHighCommand && (
        <div className="bg-slate-900 border border-slate-800 rounded-[40px] p-8 shadow-2xl max-w-2xl mx-auto animate-in slide-in-from-right-8">
          <h2 className="text-xl font-black text-white uppercase tracking-tighter mb-2">
            Cadastrar Gestão Exclusiva (Limpeza)
          </h2>
          <form onSubmit={handleRegisterGestor} className="space-y-4 mt-8">
            <input
              type="text"
              required
              placeholder="Nome do Gestor"
              className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-amber-500"
              value={novoGestor.nome}
              onChange={(e) =>
                setNovoGestor({ ...novoGestor, nome: e.target.value })
              }
            />
            <select
              required
              className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white font-bold outline-none focus:border-amber-500"
              value={novoGestor.cargo}
              onChange={(e) =>
                setNovoGestor({ ...novoGestor, cargo: e.target.value })
              }
            >
              <option value="Coordenador">Coordenador Pedagógico</option>
              <option value="Diretor">Diretor(a)</option>
            </select>
            <input
              type="password"
              required
              placeholder="Senha de Acesso"
              className="w-full bg-slate-950 border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-amber-500"
              value={novoGestor.senha}
              onChange={(e) =>
                setNovoGestor({ ...novoGestor, senha: e.target.value })
              }
            />
            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-4 bg-amber-600 hover:bg-amber-500 text-white rounded-2xl font-black uppercase tracking-widest flex justify-center gap-2"
            >
              <Briefcase size={18} /> Cadastrar Gestor
            </button>
          </form>
          <div className="mt-8 border-t border-slate-800 pt-6">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-4">
              Gestores Cadastrados
            </h3>
            <div className="flex flex-wrap gap-2">
              {gestores.map((g: any) => (
                <span
                  key={g.id_gestor}
                  className="bg-amber-500/10 border border-amber-500/30 text-amber-500 text-[10px] font-bold uppercase px-3 py-1.5 rounded-lg"
                >
                  {g.cargo}: {g.nome_gestor}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* LOGIN DOCENTE MODAL */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm bg-slate-900 border border-blue-500/30 rounded-[32px] shadow-2xl shadow-blue-900/20 overflow-hidden">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950/50">
              <h3 className="text-sm font-black text-blue-500 uppercase tracking-widest flex items-center gap-2">
                <Key size={16} /> Acesso Docente Local
              </h3>
              <button
                onClick={() => setLoginModalOpen(false)}
                className="text-slate-500 hover:text-red-500"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleLoginProfessor} className="p-8 space-y-6">
              <input
                type="text"
                required
                placeholder="Seu Nome Cadastrado"
                className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white font-bold outline-none focus:border-blue-500"
                value={loginForm.nome}
                onChange={(e) =>
                  setLoginForm({ ...loginForm, nome: e.target.value })
                }
              />
              <input
                type="password"
                required
                placeholder="Sua Senha"
                className="w-full bg-slate-950 border border-slate-800 p-4 rounded-xl text-white font-bold outline-none focus:border-blue-500"
                value={loginForm.senha}
                onChange={(e) =>
                  setLoginForm({ ...loginForm, senha: e.target.value })
                }
              />
              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all"
              >
                {isProcessing ? (
                  <RefreshCw className="animate-spin" size={18} />
                ) : (
                  'INICIAR SESSÃO'
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
