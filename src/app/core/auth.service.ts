import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

export interface User {
  id: string;
  email: string;
  name?: string;
  createdAt: string;
}

interface AuthResponse {
  token?: string | null;
  requiresEmailConfirmation?: boolean;
  user?: User;
  message?: string;
}

function readStoredToken(): string | null {
  const token = localStorage.getItem('authToken');
  if (!token || token === 'undefined' || token === 'null') {
    localStorage.removeItem('authToken');
    return null;
  }
  return token;
}

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.trim().replace(/\/+$/, '');

  readonly token = signal<string | null>(readStoredToken());
  readonly user = signal<User | null>(readStoredUser());
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly isAuthenticated = computed(() => !!this.token());

  async signin(email: string, password: string): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const res = await firstValueFrom(
        this.http.post<AuthResponse>(`${this.baseUrl}/auth/signin`, { email, password })
      );
      if (!res.token) {
        const message = 'Token de autenticação não recebido do servidor';
        this.error.set(message);
        throw new Error(message);
      }
      localStorage.setItem('authToken', res.token);
      if (res.user) {
        localStorage.setItem('user', JSON.stringify(res.user));
      }
      this.token.set(res.token);
      this.user.set(res.user ?? null);
    } catch (err: any) {
      const rawMessage = err?.error?.message;
      const message =
        rawMessage === 'fetch failed'
          ? 'Serviço de autenticação indisponível no momento. Tente novamente em instantes.'
          : rawMessage || err?.message || 'Erro ao fazer login';
      this.error.set(message);
      throw new Error(message);
    } finally {
      this.loading.set(false);
    }
  }

  async signup(email: string, password: string, fullName?: string): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const res = await firstValueFrom(
        this.http.post<AuthResponse>(`${this.baseUrl}/auth/signup`, { email, password, fullName })
      );
      if (!res.token || res.requiresEmailConfirmation) {
        const message = 'Conta criada! Verifique seu email para confirmar o cadastro antes de fazer login.';
        this.error.set(message);
        throw new Error(message);
      }
      localStorage.setItem('authToken', res.token);
      if (res.user) {
        localStorage.setItem('user', JSON.stringify(res.user));
      }
      this.token.set(res.token);
      this.user.set(res.user ?? null);
    } catch (err: any) {
      const rawMessage = err?.error?.message;
      const message =
        rawMessage === 'fetch failed'
          ? 'Serviço de autenticação indisponível no momento. Tente novamente em instantes.'
          : rawMessage || err?.message || 'Erro ao criar conta';
      this.error.set(message);
      throw new Error(message);
    } finally {
      this.loading.set(false);
    }
  }

  async signout(): Promise<void> {
    this.loading.set(true);
    try {
      await firstValueFrom(this.http.post(`${this.baseUrl}/auth/signout`, {}));
    } catch {
      // ignore signout error
    } finally {
      this.clearSession();
      this.loading.set(false);
    }
  }

  async loadUser(): Promise<void> {
    if (!this.token()) return;
    try {
      const user = await firstValueFrom(this.http.get<User>(`${this.baseUrl}/auth/user`));
      this.user.set(user);
      localStorage.setItem('user', JSON.stringify(user));
    } catch {
      this.clearSession();
    }
  }

  setToken(token: string): void {
    localStorage.setItem('authToken', token);
    this.token.set(token);
  }

  clearSession(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    this.token.set(null);
    this.user.set(null);
  }

  clearError(): void {
    this.error.set(null);
  }
}
