import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { JsonPipe } from '@angular/common';
import {
  PoButtonModule,
  PoFieldModule,
  PoLoadingModule,
  PoModalComponent,
  PoModalModule,
  PoNotificationService,
  PoPageModule,
  PoSelectOption,
  PoTableAction,
  PoTableColumn,
  PoTableModule,
  PoTabsModule,
  PoWidgetModule,
} from '@po-ui/ng-components';
import {
  NfseApiService,
  NfseDetalhe,
  NfseListagemItem,
  extractHttpError,
} from '../../core/nfse-api.service';

@Component({
  selector: 'app-nfse',
  standalone: true,
  imports: [
    FormsModule,
    JsonPipe,
    PoPageModule,
    PoTabsModule,
    PoFieldModule,
    PoButtonModule,
    PoTableModule,
    PoWidgetModule,
    PoModalModule,
    PoLoadingModule,
  ],
  template: `
    <po-page-default p-title="NFS-e ACBr" p-subtitle="Consumo da API ACBr para Nota Fiscal de Serviços Eletrônica">
      @if (loading()) {
        <po-loading-overlay p-text="Consultando ACBr API..."></po-loading-overlay>
      }

      <div class="po-row fp-mb-2">
        <div class="po-md-4">
          <po-select name="ambiente" p-label="Ambiente ACBr" [p-options]="ambienteOptions" [ngModel]="ambiente" (p-change)="ambiente = $event"></po-select>
        </div>
      </div>

      <po-tabs>
        <po-tab p-label="Credenciais" [p-active]="true">
          <po-widget p-title="Credenciais ACBr API">
            <div class="po-row">
              <div class="po-md-6">
                <po-input name="clientId" p-label="Client ID" [(ngModel)]="clientId"></po-input>
              </div>
              <div class="po-md-6">
                <po-password name="clientSecret" p-label="Client Secret" [(ngModel)]="clientSecret"></po-password>
              </div>
            </div>
            <div class="fp-mt-2 fp-actions-row">
              <po-button p-label="Salvar Credenciais" p-kind="primary" (p-click)="saveCreds()"></po-button>
              <po-button p-label="Remover" p-danger="true" (p-click)="clearCreds()"></po-button>
            </div>
          </po-widget>
        </po-tab>

        <po-tab p-label="Listar">
          <div class="po-row fp-mb-2" style="align-items:flex-end;">
            <div class="po-md-4">
              <po-input name="listCnpj" p-label="CPF/CNPJ do Prestador" [(ngModel)]="listCnpj"></po-input>
            </div>
            <div class="po-md-3" style="padding-bottom:0.5rem;">
              <po-button p-label="Listar NFS-e" p-kind="primary" (p-click)="listar(1)"></po-button>
            </div>
          </div>

          <po-table
            [p-columns]="listColumns"
            [p-items]="listItems()"
            [p-actions]="listActions"
            [p-striped]="true"
          ></po-table>

          @if (listTotal() > 0) {
            <div class="fp-mt-2 fp-flex-between">
              <span class="po-font-text-small">Página {{ listPage() }} — Total: {{ listTotal() }} registros</span>
              <div class="fp-actions-row">
                <po-button p-label="Anterior" [p-disabled]="listPage() <= 1" (p-click)="listar(listPage() - 1)"></po-button>
                <po-button p-label="Próximo" [p-disabled]="listPage() * 10 >= listTotal()" (p-click)="listar(listPage() + 1)"></po-button>
              </div>
            </div>
          }
        </po-tab>

        <po-tab p-label="Consultar">
          <po-widget p-title="Consultar NFS-e por ID">
            <div class="po-row" style="align-items:flex-end;">
              <div class="po-md-6">
                <po-input name="consultId" p-label="ID da NFS-e" [(ngModel)]="consultId"></po-input>
              </div>
              <div class="po-md-3" style="padding-bottom:0.5rem;">
                <po-button p-label="Consultar" p-kind="primary" (p-click)="consultar()"></po-button>
              </div>
            </div>
            @if (consultResult()) {
              <pre class="fp-pre fp-mt-2">{{ consultResult() | json }}</pre>
            }
          </po-widget>
        </po-tab>

        <po-tab p-label="Emitir">
          <po-widget p-title="Emitir NFS-e (DPS — Padrão Nacional)">
            <div class="po-row">
              <div class="po-md-3">
                <po-select name="emitProvedor" p-label="Provedor" [p-options]="provedorOptions" [ngModel]="emitProvedor" (p-change)="emitProvedor = $event"></po-select>
              </div>
              <div class="po-md-3">
                <po-input name="emitPrest" p-label="CPF/CNPJ Prestador" p-placeholder="Somente números" [p-required]="true" [(ngModel)]="emitCnpjPrest"></po-input>
              </div>
              <div class="po-md-3">
                <po-input name="emitTom" p-label="CPF/CNPJ Tomador" p-placeholder="Somente números" [p-required]="true" [(ngModel)]="emitCnpjTom"></po-input>
              </div>
              <div class="po-md-3">
                <po-input name="emitNomeTom" p-label="Nome do Tomador" [p-required]="true" [(ngModel)]="emitNomeTom"></po-input>
              </div>
            </div>

            <div class="po-row">
              <div class="po-md-3">
                <po-input name="emitLocPrest" p-label="Cód. IBGE Município" p-placeholder="Ex: 3543303" [p-required]="true" [(ngModel)]="emitLocPrest"></po-input>
              </div>
              <div class="po-md-3">
                <po-input name="emitCTribNac" p-label="Cód. Tributação Nacional" p-placeholder="Ex: 010700" [p-required]="true" [(ngModel)]="emitCTribNac"></po-input>
              </div>
              <div class="po-md-3">
                <po-input name="emitCNBS" p-label="Código NBS" p-placeholder="Ex: 101010000" [(ngModel)]="emitCNBS"></po-input>
              </div>
              <div class="po-md-3">
                <po-decimal name="emitAliq" p-label="Alíquota ISS (%)" [(ngModel)]="emitAliq"></po-decimal>
              </div>
            </div>

            <div class="po-row">
              <div class="po-md-8">
                <po-input name="emitDesc" p-label="Descrição do Serviço" [p-required]="true" [(ngModel)]="emitDescServ"></po-input>
              </div>
              <div class="po-md-4">
                <po-decimal name="emitValor" p-label="Valor dos Serviços (R$)" [p-required]="true" [(ngModel)]="emitValor"></po-decimal>
              </div>
            </div>

            <div class="fp-mt-2">
              <po-button p-label="Emitir NFS-e" p-kind="primary" (p-click)="emitir()"></po-button>
            </div>

            @if (emitResult()) {
              <pre class="fp-pre fp-mt-2">{{ emitResult() | json }}</pre>
            }
          </po-widget>
        </po-tab>

        <po-tab p-label="Cancelar">
          <po-widget p-title="Cancelar NFS-e">
            <div class="po-row" style="align-items:flex-end;">
              <div class="po-md-6">
                <po-input name="cancelId" p-label="ID da NFS-e" [(ngModel)]="cancelId"></po-input>
              </div>
              <div class="po-md-3" style="padding-bottom:0.5rem;">
                <po-button p-label="Cancelar NFS-e" p-danger="true" (p-click)="cancelar()"></po-button>
              </div>
            </div>
          </po-widget>
        </po-tab>
      </po-tabs>

      <po-modal #detailModal p-title="Detalhes da NFS-e" p-size="lg">
        @if (detailTarget()) {
          <pre class="fp-pre">{{ detailTarget() | json }}</pre>
        }
      </po-modal>
    </po-page-default>
  `,
})
export class NfseComponent implements OnInit {
  @ViewChild('detailModal') detailModal!: PoModalComponent;

  private readonly api = inject(NfseApiService);
  private readonly notification = inject(PoNotificationService);

  readonly loading = signal(false);
  readonly listItems = signal<NfseListagemItem[]>([]);
  readonly listPage = signal(1);
  readonly listTotal = signal(0);
  readonly detailTarget = signal<NfseDetalhe | null>(null);
  readonly consultResult = signal<NfseDetalhe | null>(null);
  readonly emitResult = signal<any | null>(null);

  ambiente: 'homologacao' | 'producao' = 'homologacao';
  emitProvedor: 'nacional' | 'padrao' = 'nacional';
  clientId = '';
  clientSecret = '';
  listCnpj = '';
  consultId = '';
  emitCnpjPrest = '';
  emitCnpjTom = '';
  emitNomeTom = '';
  emitLocPrest = '3543303';
  emitCTribNac = '010700';
  emitCNBS = '101010000';
  emitAliq = 2;
  emitDescServ = '';
  emitValor = 0;
  cancelId = '';

  readonly ambienteOptions: PoSelectOption[] = [
    { label: 'Homologação', value: 'homologacao' },
    { label: 'Produção', value: 'producao' },
  ];

  readonly provedorOptions: PoSelectOption[] = [
    { label: 'Nacional', value: 'nacional' },
    { label: 'Padrão', value: 'padrao' },
  ];

  readonly listColumns: PoTableColumn[] = [
    { property: 'numero', label: 'Número' },
    {
      property: 'status',
      label: 'Status',
      type: 'label',
      labels: [
        { value: 'autorizado', color: 'color-11', label: 'Autorizado' },
        { value: 'processando', color: 'color-08', label: 'Processando' },
        { value: 'cancelado', color: 'color-07', label: 'Cancelado' },
        { value: 'rejeitado', color: 'color-07', label: 'Rejeitado' },
      ],
    },
    { property: 'data_emissao', label: 'Emissão' },
    { property: 'id', label: 'ID' },
  ];

  readonly listActions: PoTableAction[] = [
    { label: 'Ver detalhes', icon: 'an an-eye', action: (row: NfseListagemItem) => this.verDetalhes(row) },
  ];

  ngOnInit(): void {
    const saved = this.api.getCredentials();
    if (saved) {
      this.clientId = saved.clientId;
      this.clientSecret = saved.clientSecret;
    }
  }

  saveCreds(): void {
    if (!this.clientId || !this.clientSecret) {
      this.notification.warning('Preencha Client ID e Client Secret.');
      return;
    }
    this.api.saveCredentials({ clientId: this.clientId.trim(), clientSecret: this.clientSecret.trim() });
    this.notification.success('Credenciais ACBr salvas!');
  }

  clearCreds(): void {
    this.api.clearCredentials();
    this.clientId = '';
    this.clientSecret = '';
    this.notification.information('Credenciais removidas.');
  }

  async listar(page: number): Promise<void> {
    if (!this.listCnpj) {
      this.notification.warning('Informe o CPF/CNPJ.');
      return;
    }
    this.loading.set(true);
    try {
      const res = await this.api.listarNfse(this.listCnpj, this.ambiente, 10, (page - 1) * 10);
      this.listItems.set(res.data || []);
      this.listTotal.set(res['@count'] || 0);
      this.listPage.set(page);
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  async verDetalhes(item: NfseListagemItem): Promise<void> {
    this.loading.set(true);
    try {
      const res = await this.api.consultarNfse(item.id, this.ambiente);
      this.detailTarget.set(res);
      this.detailModal.open();
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  async consultar(): Promise<void> {
    if (!this.consultId) {
      this.notification.warning('Informe o ID da NFS-e.');
      return;
    }
    this.loading.set(true);
    try {
      this.consultResult.set(await this.api.consultarNfse(this.consultId, this.ambiente));
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  async emitir(): Promise<void> {
    const prestDoc = this.emitCnpjPrest.replace(/\D/g, '');
    const tomDoc = this.emitCnpjTom.replace(/\D/g, '');
    if (!prestDoc || !tomDoc || !this.emitNomeTom.trim() || !this.emitLocPrest.trim() || !this.emitCTribNac.trim() || !this.emitDescServ.trim() || !this.emitValor) {
      this.notification.warning('Preencha todos os campos obrigatórios para emissão da NFS-e.');
      return;
    }
    this.loading.set(true);
    this.emitResult.set(null);
    const vServ = Number(this.emitValor);
    const pAliq = Number(this.emitAliq || 0);
    const vISSQN = Number(((vServ * pAliq) / 100).toFixed(2));
    const emissionDate = new Date(Date.now() - 5 * 60 * 1000);
    try {
      const res = await this.api.emitirNfse({
        provedor: this.emitProvedor,
        ambiente: this.ambiente,
        referencia: `NFSE-${Date.now()}`,
        infDPS: {
          tpAmb: this.ambiente === 'producao' ? 1 : 2,
          dhEmi: emissionDate.toISOString(),
          dCompet: emissionDate.toISOString().split('T')[0],
          prest: prestDoc.length === 11 ? { CPF: prestDoc } : { CNPJ: prestDoc },
          toma: {
            ...(tomDoc.length === 11 ? { CPF: tomDoc } : { CNPJ: tomDoc }),
            xNome: this.emitNomeTom.trim(),
          },
          serv: {
            locPrest: { cLocPrestacao: this.emitLocPrest.trim() },
            cServ: {
              cTribNac: this.emitCTribNac.trim(),
              ...(this.emitCNBS.trim() ? { cNBS: this.emitCNBS.trim() } : {}),
              xDescServ: this.emitDescServ.trim(),
            },
          },
          valores: {
            vServPrest: { vServ },
            trib: {
              tribMun: {
                tribISSQN: 1,
                pAliq,
                vISSQN,
              },
              totTrib: {
                indTotTrib: 0,
              },
            },
          },
        },
      });
      this.emitResult.set(res);
      this.notification.success(`NFS-e enviada! Nº ${res.numero || res.id} (${res.status})`);
    } catch (err: any) {
      const details = err?.error?.details || err?.error;
      if (details) this.emitResult.set(details);
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  async cancelar(): Promise<void> {
    if (!this.cancelId) {
      this.notification.warning('Informe o ID da NFS-e.');
      return;
    }
    this.loading.set(true);
    try {
      const res = await this.api.cancelarNfse(this.cancelId, this.ambiente);
      this.notification.success(`Cancelamento solicitado: ${res.status}`);
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }
}
