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
  color?: string;
  icon?: string;
  isActive?: boolean;
  createdAt?: string;
};

export type Category = {
  id: number;
  name: string;
  type: 'income' | 'expense' | 'both' | string;
  color?: string;
  icon?: string;
  isActive?: boolean;
};

export type Transaction = {
  id: number;
  description?: string;
  type: 'income' | 'expense';
  amount: number;
  date: string;
  status: string;
  categoryId: number;
  accountId: number;
  category?: { id: number; name: string } | null;
  account?: { id: number; name: string } | null;
};

export type SaldoFinanceiro = {
  id?: number;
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
  monthlyData?: Array<{ month: string; income: number; expense: number }>;
  categoryDistribution?: Array<{ category: string; amount: number; percentage: number }>;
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

export function getDashboard(period: 'month' | 'quarter' | 'year', year: number, month: number) {
  return request<DashboardMetrics>(
    `/finance/dashboard/metrics?period=${period}&year=${year}&month=${month}`
  );
}

export function listAccounts(page: number, pageSize = 9) {
  return request<Paginated<Account>>(`/finance/accounts?page=${page}&pageSize=${pageSize}`);
}

export function getAccount(id: number) {
  return request<Account>(`/finance/accounts/${id}`);
}

export function createAccount(data: Partial<Account>) {
  return request<Account>('/finance/accounts', { method: 'POST', body: JSON.stringify(data) });
}

export function updateAccount(id: number, data: Partial<Account>) {
  return request<Account>(`/finance/accounts/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export function deleteAccount(id: number) {
  return request<{ message: string }>(`/finance/accounts/${id}`, { method: 'DELETE' });
}

export function listCategories(page: number, pageSize = 9) {
  return request<Paginated<Category>>(`/finance/categories?page=${page}&pageSize=${pageSize}`);
}

export function getCategory(id: number) {
  return request<Category>(`/finance/categories/${id}`);
}

export function createCategory(data: Partial<Category>) {
  return request<Category>('/finance/categories', { method: 'POST', body: JSON.stringify(data) });
}

export function updateCategory(id: number, data: Partial<Category>) {
  return request<Category>(`/finance/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export function deleteCategory(id: number) {
  return request<{ message: string }>(`/finance/categories/${id}`, { method: 'DELETE' });
}

export function listTransactions(page: number, year: number, month: number) {
  return request<Paginated<Transaction>>(
    `/finance/transactions?page=${page}&pageSize=9&year=${year}&month=${month}`
  );
}

export function createTransaction(data: Partial<Transaction>) {
  return request<Transaction>('/finance/transactions', { method: 'POST', body: JSON.stringify(data) });
}

export function updateTransaction(id: number, data: Partial<Transaction>) {
  return request<Transaction>(`/finance/transactions/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export function deleteTransaction(id: number) {
  return request<{ message: string }>(`/finance/transactions/${id}`, { method: 'DELETE' });
}

export function listSaldos(page: number) {
  return request<Paginated<SaldoFinanceiro>>(`/finance/saldos-financeiros/lista?page=${page}&pageSize=9`);
}

export function getMigrationTabs() {
  return request<{ tabsText: string }>('/finance/settings/migration-tabs');
}

export function previewSheet(tab: string) {
  return request<{ tab: string; validRows: number; totalIncome: number; totalExpense: number; rows: Array<Record<string, unknown>> }>(
    `/migration/sheet-preview?tab=${encodeURIComponent(tab)}&limit=20`
  );
}
