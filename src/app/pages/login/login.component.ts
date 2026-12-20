import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PoNotificationService } from '@po-ui/ng-components';
import { PoPageLogin, PoPageLoginLiterals, PoPageLoginModule } from '@po-ui/ng-templates';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [PoPageLoginModule],
  template: `
    <po-page-login
      p-product-name="Finance Pro"
      p-register-url="/signup"
      [p-hide-remember-user]="true"
      [p-loading]="auth.loading()"
      [p-login-errors]="loginErrors()"
      [p-literals]="literals"
      (p-login-submit)="onLogin($event)"
    ></po-page-login>
  `,
})
export class LoginComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notification = inject(PoNotificationService);

  readonly loginErrors = signal<string[]>([]);

  readonly literals: PoPageLoginLiterals = {
    welcome: 'Bem-vindo ao Finance Pro',
    loginLabel: 'Email',
    loginPlaceholder: 'seu@email.com',
    passwordLabel: 'Senha',
    passwordPlaceholder: 'Digite sua senha',
    submitLabel: 'Entrar',
    registerUrl: 'Criar nova conta',
  };

  async onLogin(formData: PoPageLogin): Promise<void> {
    this.loginErrors.set([]);
    if (!formData.login || !formData.password) {
      this.loginErrors.set(['Email e senha são obrigatórios']);
      return;
    }
    try {
      await this.auth.signin(formData.login.trim(), formData.password);
      this.notification.success('Login realizado com sucesso!');
      this.router.navigate(['/dashboard']);
    } catch (err: any) {
      const message = err?.message || 'Erro ao fazer login';
      this.loginErrors.set([message]);
      this.notification.error(message);
    }
  }
}
