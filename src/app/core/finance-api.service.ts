import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

export interface PaginatedResponse<T> {
  items: T[];
  hasNext: boolean;
  total?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
  saldoFinanceiro?: SaldoFinanceiro | null;
}

export interface SaldoFinanceiro {
  ano: number;
  mes: number;
  totalEntradas: number;
  totalSaidas: number;
  saldoAnterior: number;
  saldo: number;
}

export interface ExtratoItem {
  data: string;
  descricao: string;
  conta: string;
  categoria: string;
  tipo: string;
  status: string;
  entrada: string;
  saida: string;
  saldo: string;
}

export interface ExtratoFinanceiro {
  reportName: string;
  generator: string;
  periodo: string;
  tenant: string;
  conta: string;
  saldoAnterior: string;
  totalEntradas: string;
  totalSaidas: string;
  saldoFinal: string;
  quantidade: number;
  items: ExtratoItem[];
  fileName: string;
  pdfBase64: string;
}

export interface DemoEnvironmentResult {
  message: string;
  tenantId: number;
  tenantName: string;
  login: string;
  account: string;
  categories: string[];
  transactions: number;
  months: number[];
  created: {
    tenant: boolean;
    user: boolean;
    account: boolean;
    categories: number;
    transactions: number;
  };
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
  search?: string;
  year?: number;
  month?: number;
}

export interface Client {
  id?: number;
  tenantId?: number;
  userId?: string;
  cpfCnpj: string;
  nomeRazaoSocial: string;
  nomeFantasia?: string;
  inscricaoEstadual?: string;
  inscricaoMunicipal?: string;
  fone?: string;
  email: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  codigoMunicipio?: string;
  cidade?: string;
  uf?: string;
  cep?: string;
  codigoPais?: string;
  pais?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface IbgeMunicipioItem {
  codigo: string;
  nome: string;
  uf: string;
  label: string;
}

export interface CTribNacItem {
  codigo: string;
  descricao: string;
}

export interface NbsItem {
  codigo: string;
  descricao: string;
}

export interface Account {
  id: number;
  userId: string;
  name: string;
  type: string;
  balance: number;
  color: string;
  icon: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: number;
  userId: string;
  name: string;
  type: 'income' | 'expense' | 'both';
  color: string;
  icon: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: number;
  userId: string;
  accountId: number;
  categoryId: number;
  type: 'income' | 'expense';
  amount: number;
  description?: string;
  date: string;
  status: 'completed' | 'pending' | 'cancelled';
  paymentMethod?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardMetrics {
  totalBalance: number;
  saldoAnterior?: number;
  totalIncome: number;
  totalExpense: number;
  transactionCount: number;
  saldoFinanceiro?: SaldoFinanceiro;
  monthlyData: Array<{
    month: string;
    income: number;
    expense: number;
  }>;
  categoryDistribution: Array<{
    category: string;
    amount: number;
    percentage: number;
  }>;
  recentTransactions: Transaction[];
}

@Injectable({ providedIn: 'root' })
export class FinanceApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.trim().replace(/\/+$/, '');

  // Dashboard
  getDashboardMetrics(
    period: 'month' | 'quarter' | 'year' = 'month',
    year?: number,
    month?: number
  ): Promise<DashboardMetrics> {
    let params = new HttpParams().set('period', period);
    if (year) params = params.set('year', String(year));
    if (month) params = params.set('month', String(month));
    return firstValueFrom(
      this.http.get<DashboardMetrics>(`${this.baseUrl}/finance/dashboard/metrics`, { params })
    );
  }

  // Accounts
  listAccounts(params?: PaginationParams): Promise<PaginatedResponse<Account>> {
    let httpParams = new HttpParams();
    if (params?.page) httpParams = httpParams.set('page', String(params.page));
    if (params?.pageSize) httpParams = httpParams.set('pageSize', String(params.pageSize));
    return firstValueFrom(
      this.http.get<PaginatedResponse<Account>>(`${this.baseUrl}/finance/accounts`, { params: httpParams })
    );
  }

  createAccount(data: Partial<Account>): Promise<Account> {
    return firstValueFrom(this.http.post<Account>(`${this.baseUrl}/finance/accounts`, data));
  }

  updateAccount(id: number, data: Partial<Account>): Promise<Account> {
    return firstValueFrom(this.http.put<Account>(`${this.baseUrl}/finance/accounts/${id}`, data));
  }

  deleteAccount(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.baseUrl}/finance/accounts/${id}`));
  }

  // Categories
  listCategories(params?: PaginationParams): Promise<PaginatedResponse<Category>> {
    let httpParams = new HttpParams();
    if (params?.page) httpParams = httpParams.set('page', String(params.page));
    if (params?.pageSize) httpParams = httpParams.set('pageSize', String(params.pageSize));
    return firstValueFrom(
      this.http.get<PaginatedResponse<Category>>(`${this.baseUrl}/finance/categories`, { params: httpParams })
    );
  }

  createCategory(data: Partial<Category>): Promise<Category> {
    return firstValueFrom(this.http.post<Category>(`${this.baseUrl}/finance/categories`, data));
  }

  updateCategory(id: number, data: Partial<Category>): Promise<Category> {
    return firstValueFrom(this.http.put<Category>(`${this.baseUrl}/finance/categories/${id}`, data));
  }

  deleteCategory(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.baseUrl}/finance/categories/${id}`));
  }

  // Transactions
  listTransactions(params?: PaginationParams): Promise<PaginatedResponse<Transaction>> {
    let httpParams = new HttpParams();
    if (params?.page) httpParams = httpParams.set('page', String(params.page));
    if (params?.pageSize) httpParams = httpParams.set('pageSize', String(params.pageSize));
    if (params?.year) httpParams = httpParams.set('year', String(params.year));
    if (params?.month) httpParams = httpParams.set('month', String(params.month));
    return firstValueFrom(
      this.http.get<PaginatedResponse<Transaction>>(`${this.baseUrl}/finance/transactions`, { params: httpParams })
    );
  }

  createTransaction(data: Partial<Transaction>): Promise<Transaction> {
    return firstValueFrom(this.http.post<Transaction>(`${this.baseUrl}/finance/transactions`, data));
  }

  updateTransaction(id: number, data: Partial<Transaction>): Promise<Transaction> {
    return firstValueFrom(this.http.put<Transaction>(`${this.baseUrl}/finance/transactions/${id}`, data));
  }

  deleteTransaction(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.baseUrl}/finance/transactions/${id}`));
  }

  listSaldosFinanceiros(params?: PaginationParams): Promise<PaginatedResponse<SaldoFinanceiro>> {
    let httpParams = new HttpParams();
    if (params?.page) httpParams = httpParams.set('page', String(params.page));
    if (params?.pageSize) httpParams = httpParams.set('pageSize', String(params.pageSize));
    return firstValueFrom(
      this.http.get<PaginatedResponse<SaldoFinanceiro>>(`${this.baseUrl}/finance/saldos-financeiros/lista`, {
        params: httpParams,
      })
    );
  }

  getSaldoFinanceiro(year: number, month: number): Promise<SaldoFinanceiro> {
    const params = new HttpParams().set('year', String(year)).set('month', String(month));
    return firstValueFrom(
      this.http.get<SaldoFinanceiro>(`${this.baseUrl}/finance/saldos-financeiros`, { params })
    );
  }

  initializeDemoEnvironment(): Promise<DemoEnvironmentResult> {
    return firstValueFrom(
      this.http.post<DemoEnvironmentResult>(`${this.baseUrl}/finance/demo-environment`, {})
    );
  }

  generateExtrato(year: number, month?: number, accountId?: number): Promise<ExtratoFinanceiro> {
    let params = new HttpParams().set('year', String(year));
    if (month) params = params.set('month', String(month));
    if (accountId) params = params.set('accountId', String(accountId));
    return firstValueFrom(
      this.http.get<ExtratoFinanceiro>(`${this.baseUrl}/finance/reports/extrato`, { params })
    );
  }

  recomposeSaldosFinanceiros(): Promise<{ message: string; competencias: number; saldos: SaldoFinanceiro[] }> {
    return firstValueFrom(
      this.http.post<{ message: string; competencias: number; saldos: SaldoFinanceiro[] }>(
        `${this.baseUrl}/finance/saldos-financeiros/recompose`,
        {}
      )
    );
  }

  // Tests
  listTests(page = 1, pageSize = 10): Promise<any> {
    return firstValueFrom(
      this.http.get<any>(`${this.baseUrl}/tests`, {
        params: new HttpParams().set('page', String(page)).set('pageSize', String(pageSize)),
      })
    );
  }

  getTestReport(id: number): Promise<any> {
    return firstValueFrom(this.http.get<any>(`${this.baseUrl}/tests/${id}`));
  }

  runAcbrTests(): Promise<any> {
    return firstValueFrom(this.http.post<any>(`${this.baseUrl}/acbr-tests/run`, {}));
  }

  // Sheet migration via backend
  getMigrationSheetPreview(tab: string, spreadsheetId: string, typeMode: string): Promise<any> {
    let params = new HttpParams().set('tab', tab).set('typeMode', typeMode);
    if (spreadsheetId.trim()) {
      params = params.set('spreadsheetId', spreadsheetId.trim());
    }
    return firstValueFrom(this.http.get<any>(`${this.baseUrl}/migration/sheet-preview`, { params }));
  }

  getMigrationTabsSetting(): Promise<{ tabsText: string }> {
    return firstValueFrom(
      this.http.get<{ tabsText: string }>(`${this.baseUrl}/finance/settings/migration-tabs`)
    );
  }

  saveMigrationTabsSetting(tabsText: string): Promise<{ tabsText: string }> {
    return firstValueFrom(
      this.http.put<{ tabsText: string }>(`${this.baseUrl}/finance/settings/migration-tabs`, { tabsText })
    );
  }

  getCompanyAcbrEnvironments(): Promise<{
    environments: Record<string, 'homologacao' | 'producao'>;
    providers?: Record<string, 'nacional' | 'padrao'>;
  }> {
    return firstValueFrom(
      this.http.get<{
        environments: Record<string, 'homologacao' | 'producao'>;
        providers?: Record<string, 'nacional' | 'padrao'>;
      }>(`${this.baseUrl}/finance/settings/company-acbr-environments`)
    );
  }

  saveCompanyAcbrEnvironment(
    cpfCnpj: string,
    ambiente: 'homologacao' | 'producao',
    provedor?: 'nacional' | 'padrao'
  ): Promise<{
    cpfCnpj: string;
    ambiente: 'homologacao' | 'producao';
    provedor?: 'nacional' | 'padrao';
    environments: Record<string, 'homologacao' | 'producao'>;
    providers?: Record<string, 'nacional' | 'padrao'>;
  }> {
    return firstValueFrom(
      this.http.put<{
        cpfCnpj: string;
        ambiente: 'homologacao' | 'producao';
        provedor?: 'nacional' | 'padrao';
        environments: Record<string, 'homologacao' | 'producao'>;
        providers?: Record<string, 'nacional' | 'padrao'>;
      }>(`${this.baseUrl}/finance/settings/company-acbr-environments`, {
        cpfCnpj,
        ambiente,
        ...(provedor ? { provedor } : {}),
      })
    );
  }

  // Clients
  listClients(params?: PaginationParams): Promise<PaginatedResponse<Client>> {
    let httpParams = new HttpParams();
    if (params?.page) httpParams = httpParams.set('page', String(params.page));
    if (params?.pageSize) httpParams = httpParams.set('pageSize', String(params.pageSize));
    if (params?.search) httpParams = httpParams.set('search', params.search);
    return firstValueFrom(
      this.http.get<PaginatedResponse<Client>>(`${this.baseUrl}/finance/clients`, { params: httpParams })
    );
  }

  getClient(id: number): Promise<Client> {
    return firstValueFrom(this.http.get<Client>(`${this.baseUrl}/finance/clients/${id}`));
  }

  createClient(data: Partial<Client>): Promise<Client> {
    return firstValueFrom(this.http.post<Client>(`${this.baseUrl}/finance/clients`, data));
  }

  updateClient(id: number, data: Partial<Client>): Promise<Client> {
    return firstValueFrom(this.http.put<Client>(`${this.baseUrl}/finance/clients/${id}`, data));
  }

  deleteClient(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.baseUrl}/finance/clients/${id}`));
  }

  // Lookups (IBGE, cTribNac, NBS)
  lookupIbge(params?: PaginationParams): Promise<PaginatedResponse<IbgeMunicipioItem>> {
    let httpParams = new HttpParams();
    if (params?.page) httpParams = httpParams.set('page', String(params.page));
    if (params?.pageSize) httpParams = httpParams.set('pageSize', String(params.pageSize));
    if (params?.search) httpParams = httpParams.set('search', params.search);
    return firstValueFrom(
      this.http.get<PaginatedResponse<IbgeMunicipioItem>>(`${this.baseUrl}/finance/lookups/ibge`, { params: httpParams })
    );
  }

  lookupCTribNac(params?: PaginationParams & { provedor?: 'nacional' | 'padrao' }): Promise<PaginatedResponse<CTribNacItem>> {
    let httpParams = new HttpParams();
    if (params?.page) httpParams = httpParams.set('page', String(params.page));
    if (params?.pageSize) httpParams = httpParams.set('pageSize', String(params.pageSize));
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.provedor) httpParams = httpParams.set('provedor', params.provedor);
    return firstValueFrom(
      this.http.get<PaginatedResponse<CTribNacItem>>(`${this.baseUrl}/finance/lookups/ctribnac`, { params: httpParams })
    );
  }

  lookupNbs(params?: PaginationParams): Promise<PaginatedResponse<NbsItem>> {
    let httpParams = new HttpParams();
    if (params?.page) httpParams = httpParams.set('page', String(params.page));
    if (params?.pageSize) httpParams = httpParams.set('pageSize', String(params.pageSize));
    if (params?.search) httpParams = httpParams.set('search', params.search);
    return firstValueFrom(
      this.http.get<PaginatedResponse<NbsItem>>(`${this.baseUrl}/finance/lookups/nbs`, { params: httpParams })
    );
  }
}
