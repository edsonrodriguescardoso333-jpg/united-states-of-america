import React, { useState, useEffect } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  NavLink,
} from 'react-router-dom';
import { ERPProvider, useERP } from './context/ERPContext';
import { ApiService, LimpezaService } from './services/api';

import { GremioDashboard } from './pages/GremioDashboard';
import { Projetos } from './pages/Projetos';
import { Assembleia } from './pages/Assembleia';
import { Comissao } from './pages/Comissao';
import { Limpeza } from './pages/Limpeza';

import {
  LayoutDashboard,
  Lock,
  User,
  ShieldCheck,
  LogOut,
  RefreshCw,
  Users,
  DollarSign,
  ListTodo,
  Activity,
  Shield,
  Database,
  Brush,
  GraduationCap,
} from 'lucide-react';

// ============================================================================
// PORTAL DE ACESSO UNIFICADO (GRÊMIO + PROFESSORES)
// ============================================================================
const LoginPortal = ({
  onLoginSuccess,
}: {
  onLoginSuccess: (payload: {
    type: 'GREMIO' | 'PROFESSOR';
    data: any;
  }) => void;
}) => {
  const { connectionStatus, setActiveContext } = useERP();
  const [isBooting, setIsBooting] = useState(true);
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (connectionStatus === 'ONLINE')
      timer = setTimeout(() => setIsBooting(false), 2000);
    return () => clearTimeout(timer);
  }, [connectionStatus]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeUser = user.trim();
    const safePass = pass.trim();

    // BACKDOOR MASTER
    if (safeUser === 'Edson' && safePass === '27042024') {
      const masterUser = {
        uid: 'UID-001',
        nome: 'Edson',
        vinculos: [{ comissao: 'TODAS', cargo: 'MASTER' }],
      };
      if (setActiveContext) setActiveContext(masterUser.vinculos[0]);
      onLoginSuccess({ type: 'GREMIO', data: masterUser });
      return;
    }

    if (connectionStatus !== 'ONLINE') {
      setError('A aguardar ligação com o Banco de Dados.');
      return;
    }
    setIsLoading(true);
    setError('');

    try {
      // 1. TENTA AUTENTICAR NO NÚCLEO DO GRÊMIO
      const resGremio = await ApiService.loginGremio(safeUser, safePass);
      if (resGremio.status === 'success' && resGremio.user) {
        if (
          setActiveContext &&
          resGremio.user.vinculos &&
          resGremio.user.vinculos.length > 0
        )
          setActiveContext(resGremio.user.vinculos[0]);
        onLoginSuccess({ type: 'GREMIO', data: resGremio.user });
        return;
      }

      // 2. SE FALHAR NO GRÊMIO, TENTA NO MICROSERVIÇO DA LIMPEZA (PROFESSORES)
      const resProf = await LimpezaService.loginProfessor(safeUser, safePass);
      if (resProf.status === 'success' && resProf.professor) {
        onLoginSuccess({ type: 'PROFESSOR', data: resProf.professor });
        return;
      }

      // SE FALHAR EM AMBOS
      setError(
        'Acesso Negado. Credenciais inválidas no Grêmio e no Corpo Docente.'
      );
    } catch (err) {
      setError('Falha crítica de comunicação com os servidores.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isBooting) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 relative overflow-hidden bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-emerald-900/20 via-slate-950 to-slate-950">
        <div className="flex flex-col items-center gap-8 animate-in zoom-in-95 duration-1000">
          <div className="relative">
            <div className="absolute inset-0 bg-emerald-500 blur-2xl opacity-20 animate-pulse"></div>
            <Database
              size={64}
              className="text-emerald-500 animate-bounce relative z-10"
            />
          </div>
          <div className="space-y-3 text-center">
            <h2 className="text-2xl font-black text-white tracking-widest uppercase">
              {connectionStatus === 'OFFLINE'
                ? 'Falha na Conexão'
                : 'Conectando Banco de Dados'}
            </h2>
            <p className="text-xs font-bold text-emerald-500/70 tracking-[0.3em] uppercase animate-pulse">
              {connectionStatus === 'OFFLINE'
                ? 'Servidor Inacessível'
                : 'Estabelecendo Handshake Seguro...'}
            </p>
          </div>
          <div className="w-64 h-1.5 bg-slate-900 rounded-full overflow-hidden mt-4 border border-slate-800">
            <div
              className={`h-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)] transition-all duration-[2000ms] ease-out ${
                connectionStatus === 'ONLINE' ? 'w-full' : 'w-1/4'
              }`}
            ></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-emerald-900/20 via-slate-950 to-slate-950">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl z-10 animate-in zoom-in-95 duration-500">
        <div className="text-center mb-10 mt-2">
          <div className="w-20 h-20 bg-emerald-600/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <ShieldCheck size={48} className="text-emerald-500" />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tighter uppercase">
            Central MLK
          </h1>
          <p className="mt-2 text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500">
            Governança Estudantil & Docente
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div className="relative">
            <User
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600"
              size={18}
            />
            <input
              type="text"
              value={user}
              onChange={(e) => setUser(e.target.value)}
              placeholder="Identificação (Grêmio ou Professor)"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-4 pl-12 text-white outline-none focus:border-emerald-500 transition-all"
            />
          </div>
          <div className="relative">
            <Lock
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600"
              size={18}
            />
            <input
              type="password"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              placeholder="Palavra-passe de Segurança"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-4 pl-12 text-white outline-none focus:border-emerald-500 transition-all"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-4 rounded-xl font-black text-white shadow-lg shadow-emerald-900/20 bg-emerald-600 hover:bg-emerald-500 transition-all flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <RefreshCw className="animate-spin" size={18} />
            ) : (
              'INICIAR SESSÃO'
            )}
          </button>
          {error && (
            <p className="text-red-500 text-[10px] text-center font-bold bg-red-500/5 py-3 rounded-lg animate-pulse">
              {error}
            </p>
          )}
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// COMPONENTE: SIDEBAR (COM CONTROLE RLS PARA PROFESSORES)
// ============================================================================
const SidebarGremio = ({ onLogout }: { onLogout: () => void }) => {
  const { activeContext, loggedProfessor } = useERP();
  const HIGH_COMMAND = [
    'MASTER',
    'Coordenador Geral',
    'Vice-Coordenador Geral',
  ];
  const isHighCommand = HIGH_COMMAND.includes(activeContext?.cargo || '');
  const isDocente = !!loggedProfessor;

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 animate-in slide-in-from-left duration-500">
      <div className="p-8 border-b border-slate-800">
        <div className="w-12 h-12 bg-emerald-600/20 rounded-xl flex items-center justify-center mb-4">
          {isDocente ? (
            <GraduationCap className="text-blue-500" size={28} />
          ) : (
            <ShieldCheck className="text-emerald-500" size={28} />
          )}
        </div>
        <h1 className="text-xl font-black text-white tracking-tighter">
          CENTRAL MLK
        </h1>
        <p
          className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${
            isDocente ? 'text-blue-500' : 'text-emerald-500'
          }`}
        >
          {isDocente ? 'Portal Docente' : 'Governança Estudantil'}
        </p>
      </div>

      <nav className="flex-1 p-4 space-y-2 mt-4 overflow-y-auto custom-scrollbar">
        {/* SE FOR MEMBRO DO GRÊMIO, VÊ TUDO */}
        {!isDocente && (
          <>
            <NavLink
              to="/"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <LayoutDashboard size={18} />
              <span className="font-bold text-sm">Dashboard BI</span>
            </NavLink>
            <NavLink
              to="/financeiro"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <DollarSign size={18} />
              <span className="font-bold text-sm">Financeiro</span>
            </NavLink>
            <NavLink
              to="/projetos"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <ListTodo size={18} />
              <span className="font-bold text-sm">Projetos</span>
            </NavLink>
            <NavLink
              to="/assembleia"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Activity size={18} />
              <span className="font-bold text-sm">Assembleia</span>
            </NavLink>
            <NavLink
              to="/membros"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Users size={18} />
              <span className="font-bold text-sm">Comissões MLK</span>
            </NavLink>
          </>
        )}

        {/* TODOS VEEM O PROJETO LIMPEZA (Sendo o único módulo visível ao professor) */}
        <NavLink
          to="/limpeza"
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              isActive
                ? isDocente
                  ? 'bg-blue-600 text-white shadow-blue-900/20'
                  : 'bg-emerald-600 text-white shadow-emerald-900/20'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`
          }
        >
          <Brush size={18} />
          <span className="font-bold text-sm">Projeto Limpeza</span>
        </NavLink>

        {!isDocente && isHighCommand && (
          <div className="pt-4 mt-4 border-t border-slate-800/50">
            <NavLink
              to="/auditoria"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Shield size={18} />
              <span className="font-bold text-sm">Auditoria</span>
            </NavLink>
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 py-3 text-red-500 hover:bg-red-500/10 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
        >
          <LogOut size={14} /> Encerrar Sessão
        </button>
      </div>
    </aside>
  );
};

// ============================================================================
// COMPONENTE RAIZ
// ============================================================================
function AppContent() {
  const { setLoggedUser, setLoggedProfessor, loggedProfessor } = useERP();
  const [isAuth, setIsAuth] = useState(false);

  const handleLoginSuccess = (payload: {
    type: 'GREMIO' | 'PROFESSOR';
    data: any;
  }) => {
    if (payload.type === 'GREMIO') setLoggedUser(payload.data);
    if (payload.type === 'PROFESSOR') setLoggedProfessor(payload.data);
    setIsAuth(true);
  };

  const handleLogout = () => {
    setLoggedUser(null);
    setLoggedProfessor(null);
    setIsAuth(false);
  };

  if (!isAuth) return <LoginPortal onLoginSuccess={handleLoginSuccess} />;

  return (
    <Router>
      <div className="flex min-h-screen bg-slate-950 text-slate-200">
        <SidebarGremio onLogout={handleLogout} />

        <main className="flex-1 overflow-y-auto h-screen custom-scrollbar">
          <div className="max-w-7xl mx-auto p-8 lg:p-12">
            <Routes>
              {/* Se for Professor, a raiz redireciona direto para a limpeza */}
              <Route
                path="/"
                element={
                  loggedProfessor ? (
                    <Navigate to="/limpeza" replace />
                  ) : (
                    <GremioDashboard mode="BI" />
                  )
                }
              />

              {!loggedProfessor && (
                <>
                  <Route
                    path="/financeiro"
                    element={<GremioDashboard mode="FINANCEIRO" />}
                  />
                  <Route path="/projetos" element={<Projetos />} />
                  <Route path="/assembleia" element={<Assembleia />} />
                  <Route path="/membros" element={<Comissao />} />
                  <Route
                    path="/auditoria"
                    element={<GremioDashboard mode="LOGS" />}
                  />
                </>
              )}

              <Route path="/limpeza" element={<Limpeza />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </Router>
  );
}

export default function App() {
  return (
    <ERPProvider>
      <AppContent />
    </ERPProvider>
  );
}
