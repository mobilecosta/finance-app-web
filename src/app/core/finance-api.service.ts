import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

export interface PaginatedResponse<T> {
  items: T[];
  hasNext: boolean;
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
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
  totalIncome: number;
  totalExpense: number;
  transactionCount: number;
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
  getDashboardMetrics(period: 'month' | 'quarter' | 'year' = 'month'): Promise<DashboardMetrics> {
    return firstValueFrom(
      this.http.get<DashboardMetrics>(`${this.baseUrl}/finance/dashboard/metrics`, {
        params: new HttpParams().set('period', period),
      })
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
}
