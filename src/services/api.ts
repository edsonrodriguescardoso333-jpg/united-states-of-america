// ============================================================================
// SERVIÇO DE CONEXÃO (BRIDGE) - v24.10 (UNIVERSE INTEGRATION)
// Protocolo: Escopo Exclusivo Grêmio Enterprise + Limpeza Microservice
// ============================================================================

// ✅ URL GRÊMIO MASTER (MANTIDA INTACTA)
const API_URL =
  'https://script.google.com/macros/s/AKfycbwqtLJDQ9YTVJoH88WZZrCtd0d4ClVT1_r9DZwKAJFsTE_fom6rZil7LRXjaW3rzvaeMg/exec';

// 🔴 INSIRA AQUI A URL DO APPS SCRIPT DO PROJETO LIMPEZA 🔴
const LIMPEZA_API_URL =
  'https://script.google.com/macros/s/AKfycbx37BelM21QBpL5NAgy5ZzSedFH_f-MakR59bHfEJHNYObOjxsLabyCgeNqk27trdw_/exec';

interface ApiResponse {
  status: 'success' | 'error';
  message?: string;
  data?: any;
  user?: any;
  professor?: any;
  uid?: string;
}

// ============================================================================
// MOTOR CENTRAL 1: GRÊMIO MASTER (INTACTO)
// ============================================================================
const sendRequest = async (
  action: string,
  payload: any = {}
): Promise<ApiResponse> => {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...payload }),
      redirect: 'follow',
    });
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch (e) {
      return { status: 'error', message: 'Erro no servidor do Grêmio.' };
    }
  } catch (error) {
    return { status: 'error', message: 'Erro de conexão com o Grêmio.' };
  }
};

// ============================================================================
// MOTOR CENTRAL 2: PROJETO LIMPEZA (NOVO MICROSERVIÇO)
// ============================================================================
const sendLimpezaRequest = async (
  action: string,
  payload: any = {}
): Promise<ApiResponse> => {
  try {
    const response = await fetch(LIMPEZA_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...payload }),
      redirect: 'follow',
    });
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch (e) {
      return { status: 'error', message: 'Erro no servidor da Limpeza.' };
    }
  } catch (error) {
    return { status: 'error', message: 'Erro de conexão com a Limpeza.' };
  }
};

export const ApiService = {
  // --- NÚCLEO DO GRÊMIO (INTACTO) ---
  loginGremio: async (user: string, pass: string) =>
    await sendRequest('loginGremio', { user, pass }),
  fetchGremioData: async (isMaster: boolean = false) =>
    await sendRequest('getGremioData', { isMaster }),
  registerMember: async (data: any) =>
    await sendRequest('registerMember', data),
  revokeAccess: async (uid: string, loggedUser: string) =>
    await sendRequest('revokeAccess', { uid, loggedUser }),
  deleteMember: async (
    targetUid: string,
    adminUid: string,
    loggedUser: string
  ) => await sendRequest('deleteMember', { targetUid, adminUid, loggedUser }),
  updateOfficial: async (data: { cargo: string; nome: string }) =>
    await sendRequest('updateOfficial', data),
  saveProject: async (data: any, loggedUser: string) =>
    await sendRequest('saveProject', { ...data, loggedUser }),
  createPauta: async (data: any, loggedUser: string) =>
    await sendRequest('createPauta', { ...data, loggedUser }),
  castVote: async (pautaId: string, voto: string, loggedUser: string) =>
    await sendRequest('castVote', { pautaId, voto, loggedUser }),
  updatePauta: async (
    pautaData: { pautaId: string; status: string },
    loggedUser: string
  ) => await sendRequest('updatePauta', { ...pautaData, loggedUser }),
  saveTransaction: async (data: any, loggedUser: string) =>
    await sendRequest('saveTransaction', { ...data, loggedUser }),
};

export const LimpezaService = {
  // --- NÚCLEO DO PROJETO LIMPEZA (NOVO) ---
  loginProfessor: async (nome: string, senha: string) =>
    await sendLimpezaRequest('loginProfessor', { nome, senha }),
  fetchLimpezaData: async () => await sendLimpezaRequest('getLimpezaData'),
  registerProfessor: async (data: any) =>
    await sendLimpezaRequest('registerProfessor', data),
  registerTurma: async (data: any) =>
    await sendLimpezaRequest('registerTurma', data),
  registerAtribuicao: async (data: any) =>
    await sendLimpezaRequest('registerAtribuicao', data),
  addPoints: async (data: any) => await sendLimpezaRequest('addPoints', data),
  deleteRecord: async (idRegistro: string) =>
    await sendLimpezaRequest('deleteRecord', { idRegistro }),
};
