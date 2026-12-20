import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import {
  PoContainerModule,
  PoInfoModule,
  PoPageModule,
  PoWidgetModule,
} from '@po-ui/ng-components';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [DatePipe, PoPageModule, PoWidgetModule, PoInfoModule, PoContainerModule],
  template: `
    <po-page-default p-title="Configurações" p-subtitle="Perfil e informações da aplicação">
      <div class="po-row">
        <div class="po-md-6 fp-mb-2">
          <po-widget p-title="Perfil do Usuário">
            <po-info p-label="Nome" [p-value]="auth.user()?.name || '-'"></po-info>
            <po-info p-label="Email" [p-value]="auth.user()?.email || '-'"></po-info>
            <po-info p-label="ID do Usuário" [p-value]="auth.user()?.id || '-'"></po-info>
            <po-info
              p-label="Membro desde"
              [p-value]="auth.user()?.createdAt ? (auth.user()?.createdAt | date:'dd/MM/yyyy') || '-' : '-'"
            ></po-info>
          </po-widget>
        </div>

        <div class="po-md-6 fp-mb-2">
          <po-widget p-title="Sobre o Finance Pro">
            <po-info p-label="Aplicação" p-value="Finance Pro Web"></po-info>
            <po-info p-label="Framework" p-value="Angular 22 + PO UI 22"></po-info>
            <po-info p-label="Versão" p-value="2.0.0"></po-info>
            <po-info
              p-label="Repositório"
              p-value="github.com/mobilecosta/finance-app-web"
              p-url="https://github.com/mobilecosta/finance-app-web"
            ></po-info>
          </po-widget>
        </div>
      </div>
    </po-page-default>
  `,
})
export class SettingsComponent {
  readonly auth = inject(AuthService);
}
