import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  PoButtonModule,
  PoContainerModule,
  PoFieldModule,
  PoNotificationService,
} from '@po-ui/ng-components';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [FormsModule, RouterLink, PoContainerModule, PoFieldModule, PoButtonModule],
  template: `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:1rem;background:var(--color-neutral-light-05,#f5f6f7);">
      <div style="width:100%;max-width:440px;">
        <po-container>
          <div style="padding:1rem;">
            <h1 class="po-font-title po-mb-1">Criar Conta — Finance Pro</h1>
            <p class="po-font-text-small po-mb-3">Preencha seus dados para acessar o painel financeiro.</p>

            @if (errorMsg()) {
              <div class="po-mb-2" style="padding:0.75rem;border-radius:4px;background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;">
                {{ errorMsg() }}
              </div>
            }

            <form (ngSubmit)="onSubmit()">
              <po-input
                name="fullName"
                p-label="Nome Completo"
                p-placeholder="Seu nome"
                [p-required]="true"
                [(ngModel)]="fullName"
              ></po-input>

              <po-email
                name="email"
                p-label="Email"
                p-placeholder="seu@email.com"
                [p-required]="true"
                [(ngModel)]="email"
              ></po-email>

              <po-password
                name="password"
                p-label="Senha"
                p-placeholder="Mínimo 6 caracteres"
                [p-required]="true"
                [(ngModel)]="password"
              ></po-password>

              <div class="po-mt-3" style="display:flex;flex-direction:column;gap:0.75rem;">
                <po-button
                  p-label="Criar Conta"
                  p-kind="primary"
                  [p-loading]="auth.loading()"
                  (p-click)="onSubmit()"
                ></po-button>

                <a routerLink="/login" class="po-font-text-small" style="text-align:center;">
                  Já possui conta? Voltar para o Login
                </a>
              </div>
            </form>
          </div>
        </po-container>
      </div>
    </div>
  `,
})
export class SignupComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notification = inject(PoNotificationService);

  fullName = '';
  email = '';
  password = '';
  readonly errorMsg = signal('');

  async onSubmit(): Promise<void> {
    this.errorMsg.set('');
    if (!this.fullName.trim() || !this.email.trim() || !this.password) {
      this.errorMsg.set('Nome, email e senha são obrigatórios.');
      return;
    }
    try {
      await this.auth.signup(this.email.trim(), this.password, this.fullName.trim());
      this.notification.success('Conta criada com sucesso!');
      this.router.navigate(['/dashboard']);
    } catch (err: any) {
      const msg = err?.message || 'Erro ao criar conta';
      this.errorMsg.set(msg);
      this.notification.warning(msg);
    }
  }
}
