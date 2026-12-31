export type EntryType = 'in' | 'out';
export type RecurrenceFreq = 'monthly' | 'weekly';

export interface TreasuryCategory {
  id: string;
  name: string;
  type: EntryType;
}

export interface TreasuryClass {
  id: string;
  name: string;
  fee: number; // cents
}

export interface TreasuryEntry {
  id: string;
  type: EntryType;
  categoryId: string;
  amount: number; // cents
  description: string;
  date: string; // ISO date YYYY-MM-DD
  recurrenceId?: string;
  installmentGroup?: string; // shared id across installments
  installmentIndex?: number;
  installmentTotal?: number;
}

export interface TreasuryMember {
  id: string;
  name: string;
  phone?: string;
  birthday?: string; // YYYY-MM-DD
  position?: string;
  number?: number;
  classId: string;
  customFee?: number; // cents, overrides class fee
  entryMonth: string; // YYYY-MM
  exitMonth?: string; // YYYY-MM
}

export interface TreasuryPayment {
  id: string;
  memberId: string;
  month: string; // YYYY-MM
  paidAt: string; // ISO datetime
}

export interface TreasuryRecurrence {
  id: string;
  type: EntryType;
  categoryId: string;
  amount: number; // cents
  description: string;
  freq: RecurrenceFreq;
  startDate: string; // YYYY-MM-DD
  endDate?: string;
}

export interface TreasurySettings {
  openingBalance: number; // cents
  dueDay: number; // 1-28
}

export interface TreasuryData {
  entries: TreasuryEntry[];
  members: TreasuryMember[];
  payments: TreasuryPayment[];
  categories: TreasuryCategory[];
  classes: TreasuryClass[];
  recurrences: TreasuryRecurrence[];
  settings: TreasurySettings;
}

export const DEFAULT_TREASURY_DATA: TreasuryData = {
  entries: [],
  members: [],
  payments: [],
  categories: [
    { id: 'cat-mensalidade', name: 'Mensalidade', type: 'in' },
    { id: 'cat-patrocinio', name: 'Patrocínio', type: 'in' },
    { id: 'cat-arbitragem', name: 'Arbitragem', type: 'out' },
    { id: 'cat-aluguel', name: 'Aluguel de campo', type: 'out' },
    { id: 'cat-materiais', name: 'Materiais esportivos', type: 'out' },
    { id: 'cat-outros-in', name: 'Outros (entrada)', type: 'in' },
    { id: 'cat-outros-out', name: 'Outros (saída)', type: 'out' },
  ],
  classes: [
    { id: 'class-padrao', name: 'Padrão', fee: 5000 },
  ],
  recurrences: [],
  settings: {
    openingBalance: 0,
    dueDay: 10,
  },
};
