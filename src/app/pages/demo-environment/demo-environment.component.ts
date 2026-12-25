import { Component, inject, signal } from '@angular/core';
import { PoButtonModule, PoLoadingModule, PoPageModule } from '@po-ui/ng-components';
import { DemoEnvironmentResult, FinanceApiService } from '../../core/finance-api.service';

@Component({
  selector: 'app-demo-environment',
  standalone: true,
  imports: [PoPageModule, PoButtonModule, PoLoadingModule],
  template: `
    <po-page-default
      p-title="Inicializar ambiente de testes"
      p-subtitle="Cria o tenant de demonstração, o usuário demo e os dados de teste de 2026"
    >
      @if (loading()) {
        <po-loading-overlay p-text="Inicializando ambiente de testes..."></po-loading-overlay>
      }

      <p class="po-font-text">
        Esta ação usa as credenciais já configuradas no backend. Ela cria o tenant vinculado ao usuário
        demo, a conta Conta Padrao, as categorias de teste e transações em todos os meses de 2026.
        Se o ambiente já existir, os dados que faltarem são completados.
      </p>

      <div class="fp-mt-2">
        <po-button
          p-label="Inicializar ambiente de testes"
          p-kind="primary"
          [p-disabled]="loading()"
          (p-click)="initialize()"
        ></po-button>
      </div>

      @if (error()) {
        <p class="fp-mt-2 fp-text-negative">{{ error() }}</p>
      }

      @if (result(); as data) {
        <div class="fp-mt-2">
          <p><strong>{{ data.message }}</strong></p>
          <p>Tenant: {{ data.tenantName }} ({{ data.tenantId }})</p>
          <p>Usuário para entrar: {{ data.login }}</p>
          <p>Senha: demo@2027</p>
          <p>Conta: {{ data.account }}</p>
          <p>Categorias: {{ data.categories.join(', ') }}</p>
          <p>Transações: {{ data.transactions }} em {{ data.months.length }} meses de 2026</p>
        </div>
      }
    </po-page-default>
  `,
})
export class DemoEnvironmentComponent {
  private readonly api = inject(FinanceApiService);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly result = signal<DemoEnvironmentResult | null>(null);

  async initialize(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.result.set(await this.api.initializeDemoEnvironment());
    } catch (err: any) {
      this.result.set(null);
      this.error.set(err?.error?.message || err?.message || 'Não foi possível inicializar o ambiente de testes.');
    } finally {
      this.loading.set(false);
    }
  }
}
