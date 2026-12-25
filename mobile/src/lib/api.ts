import { readSession } from './session';

export const API_URL = 'https://finance-backend-mobile.vercel.app/api';

export type Paginated<T> = {
  items: T[];
  hasNext: boolean;
  total?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
  saldoFinanceiro?: SaldoFinanceiro | null;
};

export type Account = {
  id: number;
  name: string;
  type: string;
  balance: number;
};

export type Category = {
  id: number;
  name: string;
  type: string;
};

export type Transaction = {
  id: number;
  description?: string;
  type: 'income' | 'expense';
  amount: number;
  date: string;
  status: string;
  categoryId: number;
};

export type SaldoFinanceiro = {
  ano: number;
  mes: number;
  totalEntradas: number;
  totalSaidas: number;
  saldoAnterior: number;
  saldo: number;
};

export type DashboardMetrics = {
  totalBalance: number;
  saldoAnterior?: number;
  totalIncome: number;
  totalExpense: number;
  transactionCount: number;
  recentTransactions: Transaction[];
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const { token } = await readSession();
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body?.message || body?.error || 'Não foi possível concluir a solicitação.');
  }
  return body as T;
}

export function signIn(email: string, password: string) {
  return request<{ token?: string; user?: { id: string; email: string; name?: string }; message?: string }>(
    '/auth/signin',
    { method: 'POST', body: JSON.stringify({ email, password }) }
  );
}

export function getDashboard(year: number, month: number) {
  return request<DashboardMetrics>(`/finance/dashboard/metrics?period=month&year=${year}&month=${month}`);
}

export function listAccounts(page: number) {
  return request<Paginated<Account>>(`/finance/accounts?page=${page}&pageSize=20`);
}

export function listCategories(page: number) {
  return request<Paginated<Category>>(`/finance/categories?page=${page}&pageSize=20`);
}

export function listTransactions(page: number, year: number, month: number) {
  return request<Paginated<Transaction>>(
    `/finance/transactions?page=${page}&pageSize=20&year=${year}&month=${month}`
  );
}

export function listSaldos(page: number) {
  return request<Paginated<SaldoFinanceiro>>(`/finance/saldos-financeiros/lista?page=${page}&pageSize=20`);
}

export function getMigrationTabs() {
  return request<{ tabsText: string }>('/finance/settings/migration-tabs');
}

export function previewSheet(tab: string) {
  return request<{ tab: string; validRows: number; totalIncome: number; totalExpense: number; rows: Array<Record<string, unknown>> }>(
    `/migration/sheet-preview?tab=${encodeURIComponent(tab)}&limit=20`
  );
}
