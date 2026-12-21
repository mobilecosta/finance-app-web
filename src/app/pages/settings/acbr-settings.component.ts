import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  PoButtonModule,
  PoFieldModule,
  PoLoadingModule,
  PoNotificationService,
  PoPageModule,
  PoWidgetModule,
} from '@po-ui/ng-components';
import { NfseApiService, extractHttpError } from '../../core/nfse-api.service';

@Component({
  selector: 'app-acbr-settings',
  standalone: true,
  imports: [
    FormsModule,
    PoPageModule,
    PoWidgetModule,
    PoFieldModule,
    PoButtonModule,
    PoLoadingModule,
  ],
  template: `
    <po-page-default
      p-title="Configurações — ACBr"
      p-subtitle="Gerencie as credenciais de acesso à ACBr API salvas na tabela de configurações do backend"
    >
      @if (loading()) {
        <po-loading-overlay p-text="Processando..."></po-loading-overlay>
      }

      <po-widget p-title="Credenciais ACBr API">
        <div class="po-row">
          <div class="po-md-6">
            <po-input
              name="clientId"
              p-label="Client ID"
              p-placeholder="Informe o Client ID da ACBr API"
              [(ngModel)]="clientId"
            ></po-input>
          </div>
          <div class="po-md-6">
            <po-password
              name="clientSecret"
              p-label="Client Secret"
              p-placeholder="Informe o Client Secret da ACBr API"
              [(ngModel)]="clientSecret"
            ></po-password>
          </div>
        </div>

        <div class="fp-mt-2 fp-actions-row">
          <po-button p-label="Salvar Credenciais" p-kind="primary" (p-click)="saveCreds()"></po-button>
          <po-button p-label="Remover" p-danger="true" (p-click)="clearCreds()"></po-button>
        </div>
      </po-widget>
    </po-page-default>
  `,
})
export class AcbrSettingsComponent implements OnInit {
  private readonly api = inject(NfseApiService);
  private readonly notification = inject(PoNotificationService);

  readonly loading = signal(false);
  clientId = '';
  clientSecret = '';

  async ngOnInit(): Promise<void> {
    this.loading.set(true);
    try {
      const saved = await this.api.loadCredentialsFromBackend();
      if (saved) {
        this.clientId = saved.clientId;
        this.clientSecret = saved.clientSecret;
      }
    } catch {
      const local = this.api.getCredentials();
      if (local) {
        this.clientId = local.clientId;
        this.clientSecret = local.clientSecret;
      }
    } finally {
      this.loading.set(false);
    }
  }

  async saveCreds(): Promise<void> {
    if (!this.clientId.trim() || !this.clientSecret.trim()) {
      this.notification.warning('Preencha Client ID e Client Secret.');
      return;
    }
    this.loading.set(true);
    try {
      await this.api.saveCredentialsToBackend({
        clientId: this.clientId.trim(),
        clientSecret: this.clientSecret.trim(),
      });
      this.notification.success('Credenciais ACBr salvas no backend!');
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  async clearCreds(): Promise<void> {
    this.loading.set(true);
    try {
      await this.api.clearCredentialsFromBackend();
      this.clientId = '';
      this.clientSecret = '';
      this.notification.information('Credenciais removidas do backend.');
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }
}
