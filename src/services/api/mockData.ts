// --- MOCK DATA ISOLADO (SEM DEPENDÊNCIAS EXTERNAS) ---
// Definimos as interfaces aqui dentro para evitar erros de importação.

interface LocalGradeRow {
  Matéria: string;
  'Bimestre 1': number | string;
  'Bimestre 2': number | string;
  'Bimestre 3': number | string;
  'Bimestre 4': number | string;
  Recuperação: number | string;
  Extra: number | string;
  'Média Final': number | string;
  Aprovação: boolean | string;
  'Desempenho Visual': string;
  Observações: string;
}

interface LocalStudyLog {
  'Carimbo de data/hora': string;
  Data: string;
  Matéria: string;
  'Tempo (min)': number | string;
  Descrição: string;
  'Tópico Estudado': string;
  'Revisão Completa': boolean | string;
}

interface LocalSchedule {
  'Dia da Semana': string;
  Matéria: string;
  'Hora Início': string;
  'Hora Fim': string;
  Professor: string;
  Sala: string;
  'Tipo de Aula': string;
}

interface LocalFile {
  'ID do Arquivo': string;
  'Nome do Arquivo': string;
  Link: string;
  'Data Criação': string;
  Matéria: string;
  'Tipo de Conteúdo': string;
  'Tamanho (KB)': number | string;
}

interface LocalActivity {
  ID: string;
  Atividade: string;
  Matéria: string;
  Prazo: string;
  Status: 'PENDENTE' | 'ENTREGUE' | 'ATRASADO';
  Prioridade: 'ALTA' | 'MEDIA' | 'BAIXA';
}

// --- 1. DADOS DE NOTAS ---
export const MOCK_GRADES: LocalGradeRow[] = [
  {
    Matéria: 'Matemática',
    'Bimestre 1': 5.5,
    'Bimestre 2': 6.0,
    'Bimestre 3': '',
    'Bimestre 4': '',
    Recuperação: '',
    Extra: 0.5,
    'Média Final': '',
    Aprovação: 'FALSE',
    'Desempenho Visual': '---|',
    Observações: 'Atenção em Álgebra',
  },
  {
    Matéria: 'Biologia',
    'Bimestre 1': 9.0,
    'Bimestre 2': 8.5,
    'Bimestre 3': '',
    'Bimestre 4': '',
    Recuperação: '',
    Extra: '',
    'Média Final': '',
    Aprovação: 'FALSE',
    'Desempenho Visual': '||||',
    Observações: 'Excelente desempenho',
  },
  {
    Matéria: 'Física',
    'Bimestre 1': 4.0,
    'Bimestre 2': 5.0,
    'Bimestre 3': '',
    'Bimestre 4': '',
    Recuperação: '',
    Extra: '',
    'Média Final': '',
    Aprovação: 'FALSE',
    'Desempenho Visual': '--',
    Observações: 'Risco de Reprovação',
  },
];

// --- 2. DADOS DE LOGS ---
export const MOCK_LOGS: LocalStudyLog[] = [
  {
    'Carimbo de data/hora': '12/12/2025 17:01:42',
    Data: '12/12/2025',
    Matéria: 'Biologia',
    'Tempo (min)': 240,
    Descrição: 'Estudo realizado com base no material',
    'Tópico Estudado': 'Ciclos Biogeoquímicos',
    'Revisão Completa': 'FALSE',
  },
  {
    'Carimbo de data/hora': '13/12/2025 14:30:00',
    Data: '13/12/2025',
    Matéria: 'Matemática',
    'Tempo (min)': 120,
    Descrição: 'Resolução de exercícios',
    'Tópico Estudado': 'Funções',
    'Revisão Completa': 'TRUE',
  },
];

// --- 3. DADOS DE AGENDA ---
export const MOCK_SCHEDULE: LocalSchedule[] = [
  {
    'Dia da Semana': 'Segunda',
    Matéria: 'Educação Financeira',
    'Hora Início': '07:00:00',
    'Hora Fim': '08:40:00',
    Professor: 'Dechen',
    Sala: 'Sala 04',
    'Tipo de Aula': 'Teórica',
  },
  {
    'Dia da Semana': 'Segunda',
    Matéria: 'Geografia',
    'Hora Início': '08:40:00',
    'Hora Fim': '10:40:00',
    Professor: 'Carminha',
    Sala: 'Sala 12',
    'Tipo de Aula': 'Teórica',
  },
];

// --- 4. DADOS DE ARQUIVOS ---
export const MOCK_FILES: LocalFile[] = [
  {
    'ID do Arquivo': '1-abc',
    'Nome do Arquivo': 'Resumo Biologia',
    Link: '#',
    'Data Criação': '25/11/2025',
    Matéria: 'Biologia',
    'Tipo de Conteúdo': 'DOC',
    'Tamanho (KB)': 4.2,
  },
];

// --- 5. DADOS DE ATIVIDADES ---
export const MOCK_ACTIVITIES: LocalActivity[] = [
  {
    ID: 'task-01',
    Atividade: 'Lista de Exercícios: Estequiometria',
    Matéria: 'Química',
    Prazo: '2026-02-28',
    Status: 'PENDENTE',
    Prioridade: 'ALTA',
  },
  {
    ID: 'task-02',
    Atividade: 'Redação: O Papel da IA',
    Matéria: 'Língua Portuguesa',
    Prazo: '2026-03-05',
    Status: 'PENDENTE',
    Prioridade: 'MEDIA',
  },
  {
    ID: 'task-03',
    Atividade: 'Maquete de Relevo',
    Matéria: 'Geografia',
    Prazo: '2026-01-10',
    Status: 'PENDENTE',
    Prioridade: 'BAIXA',
  },
];
