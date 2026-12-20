import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  PoButtonModule,
  PoFieldModule,
  PoNotificationService,
  PoPageModule,
  PoWidgetModule,
} from '@po-ui/ng-components';
import { NfseApiService } from '../../core/nfse-api.service';

@Component({
  selector: 'app-acbr-settings',
  standalone: true,
  imports: [
    FormsModule,
    PoPageModule,
    PoWidgetModule,
    PoFieldModule,
    PoButtonModule,
  ],
  template: `
    <po-page-default
      p-title="Configurações — ACBr"
      p-subtitle="Gerencie as credenciais de acesso à ACBr API utilizadas em Empresas, Clientes e NFS-e"
    >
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

  clientId = '';
  clientSecret = '';

  ngOnInit(): void {
    const saved = this.api.getCredentials();
    if (saved) {
      this.clientId = saved.clientId;
      this.clientSecret = saved.clientSecret;
    }
  }

  saveCreds(): void {
    if (!this.clientId.trim() || !this.clientSecret.trim()) {
      this.notification.warning('Preencha Client ID e Client Secret.');
      return;
    }
    this.api.saveCredentials({
      clientId: this.clientId.trim(),
      clientSecret: this.clientSecret.trim(),
    });
    this.notification.success('Credenciais ACBr salvas!');
  }

  clearCreds(): void {
    this.api.clearCredentials();
    this.clientId = '';
    this.clientSecret = '';
    this.notification.information('Credenciais removidas.');
  }
}
