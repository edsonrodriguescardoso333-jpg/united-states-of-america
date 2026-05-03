import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import { ApiService } from '../services/api';

// (MANTIDO INTACTO)
export interface IGremioUsuario {
  uid: string;
  nome: string;
  login: string;
  status: string;
  datacriacao: string;
}
export interface IGremioVinculo {
  uid: string;
  comissao: string;
  cargo: string;
  dataingresso: string;
}
export interface IGremioCoord {
  cargo: string;
  nome: string;
  status: string;
  ultimaalt: string;
}
export interface IGremioProjeto {
  id: string;
  comissao: string;
  titulo: string;
  descricao: string;
  status: string;
  datalimite: string;
  anexourl?: string;
}
export interface IGremioLog {
  data: string;
  usuario: string;
  acao: string;
  detalhes: string;
}
export interface IGremioPauta {
  id: string;
  titulo: string;
  descricao: string;
  status: string;
  criadopor: string;
}
export interface IGremioVoto {
  id_pauta: string;
  uid_usuario: string;
  voto: string;
  data: string;
}
export interface IGremioFinanceiro {
  id: string;
  tipo: 'RECEITA' | 'DESPESA';
  valor: number | string;
  descricao: string;
  comissao: string;
  data: string;
  registradopor: string;
}

interface ERPContextType {
  loading: boolean;
  connectionStatus: 'CHECKING' | 'ONLINE' | 'OFFLINE';

  // Identidade Grêmio
  loggedUser: any | null;
  setLoggedUser: (user: any | null) => void;
  activeContext: any | null;
  setActiveContext: (ctx: any | null) => void;

  // Identidade Professor (NOVO - Isolado)
  loggedProfessor: any | null;
  setLoggedProfessor: (prof: any | null) => void;

  gremioUsuarios: IGremioUsuario[];
  gremioVinculos: IGremioVinculo[];
  gremioCoord: IGremioCoord[];
  gremioProjs: IGremioProjeto[];
  gremioLogs: IGremioLog[];
  gremioPautas: IGremioPauta[];
  gremioVotos: IGremioVoto[];
  gremioFinanceiro: IGremioFinanceiro[];

  refreshGremio: () => Promise<void>;
}

const ERPContext = createContext<ERPContextType | undefined>(undefined);

export const ERPProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<
    'CHECKING' | 'ONLINE' | 'OFFLINE'
  >('CHECKING');

  const [loggedUser, setLoggedUser] = useState<any | null>(null);
  const [activeContext, setActiveContext] = useState<any | null>(null);

  const [loggedProfessor, setLoggedProfessor] = useState<any | null>(null); // NOVO

  const [gremioUsuarios, setGremioUsuarios] = useState<IGremioUsuario[]>([]);
  const [gremioVinculos, setGremioVinculos] = useState<IGremioVinculo[]>([]);
  const [gremioCoord, setGremioCoord] = useState<IGremioCoord[]>([]);
  const [gremioProjs, setGremioProjs] = useState<IGremioProjeto[]>([]);
  const [gremioLogs, setGremioLogs] = useState<IGremioLog[]>([]);
  const [gremioPautas, setGremioPautas] = useState<IGremioPauta[]>([]);
  const [gremioVotos, setGremioVotos] = useState<IGremioVoto[]>([]);
  const [gremioFinanceiro, setGremioFinanceiro] = useState<IGremioFinanceiro[]>(
    []
  );

  const fetchGremio = useCallback(async () => {
    setLoading(true);
    try {
      const isMaster =
        loggedUser?.vinculos?.some((v: any) => v.cargo === 'MASTER') || false;
      const res = await ApiService.fetchGremioData(isMaster);

      if (res.status === 'success' && res.data) {
        setGremioUsuarios(res.data.usuarios || []);
        setGremioVinculos(res.data.vinculos || []);
        setGremioCoord(res.data.coordenacao || []);
        setGremioProjs(res.data.projetos || []);
        setGremioPautas(res.data.pautas || []);
        setGremioVotos(res.data.votos || []);
        setGremioFinanceiro(res.data.financeiro || []);
        setGremioLogs(res.data.logs || []);
        setConnectionStatus('ONLINE');
      } else setConnectionStatus('OFFLINE');
    } catch (error) {
      setConnectionStatus('OFFLINE');
    } finally {
      setLoading(false);
    }
  }, [loggedUser]);

  useEffect(() => {
    fetchGremio();
  }, [fetchGremio]);

  return (
    <ERPContext.Provider
      value={{
        loading,
        connectionStatus,
        loggedUser,
        setLoggedUser,
        activeContext,
        setActiveContext,
        loggedProfessor,
        setLoggedProfessor, // NOVO
        gremioUsuarios,
        gremioVinculos,
        gremioCoord,
        gremioProjs,
        gremioLogs,
        gremioPautas,
        gremioVotos,
        gremioFinanceiro,
        refreshGremio: fetchGremio,
      }}
    >
      {children}
    </ERPContext.Provider>
  );
};

export const useERP = () => {
  const context = useContext(ERPContext);
  if (!context) throw new Error('useERP must be used within ERPProvider');
  return context;
};
