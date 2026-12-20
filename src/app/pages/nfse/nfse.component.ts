import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { JsonPipe } from '@angular/common';
import { from, map } from 'rxjs';
import {
  PoButtonModule,
  PoFieldModule,
  PoLoadingModule,
  PoLookupColumn,
  PoLookupFilter,
  PoLookupFilteredItemsParams,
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
  Empresa,
  NfseApiService,
  NfseDetalhe,
  NfseListagemItem,
  extractHttpError,
} from '../../core/nfse-api.service';
import { Client, FinanceApiService } from '../../core/finance-api.service';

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
            <div class="po-md-5">
              <po-lookup
                name="listCnpj"
                p-label="Prestador (Empresa)"
                p-placeholder="Pesquisar empresa prestadora"
                p-field-label="displayLabel"
                p-field-value="cpf_cnpj"
                [p-columns]="prestadorColumns"
                [p-filter-service]="prestadorLookupService"
                [(ngModel)]="listCnpj"
              ></po-lookup>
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
              <div class="po-md-2">
                <po-select name="emitProvedor" p-label="Provedor" [p-options]="provedorOptions" [ngModel]="emitProvedor" (p-change)="emitProvedor = $event"></po-select>
              </div>
              <div class="po-md-4">
                <po-lookup
                  name="emitPrest"
                  p-label="Prestador (Empresa)"
                  p-placeholder="Selecionar empresa cadastrada"
                  p-field-label="displayLabel"
                  p-field-value="cpf_cnpj"
                  [p-required]="true"
                  [p-columns]="prestadorColumns"
                  [p-filter-service]="prestadorLookupService"
                  [(ngModel)]="emitCnpjPrest"
                  (p-selected)="onPrestadorSelected($event)"
                ></po-lookup>
              </div>
              <div class="po-md-3">
                <po-lookup
                  name="emitTom"
                  p-label="Tomador (Cliente)"
                  p-placeholder="Selecionar cliente cadastrado"
                  p-field-label="displayLabel"
                  p-field-value="cpfCnpj"
                  [p-required]="true"
                  [p-columns]="tomadorColumns"
                  [p-filter-service]="tomadorLookupService"
                  [(ngModel)]="emitCnpjTom"
                  (p-selected)="onTomadorSelected($event)"
                ></po-lookup>
              </div>
              <div class="po-md-3">
                <po-input name="emitNomeTom" p-label="Nome do Tomador" [p-required]="true" [(ngModel)]="emitNomeTom"></po-input>
              </div>
            </div>

            <div class="po-row">
              <div class="po-md-3">
                <po-lookup
                  name="emitLocPrest"
                  p-label="Município (IBGE)"
                  p-placeholder="Pesquisar município IBGE"
                  p-field-label="label"
                  p-field-value="codigo"
                  [p-required]="true"
                  [p-columns]="ibgeColumns"
                  [p-filter-service]="ibgeLookupService"
                  [(ngModel)]="emitLocPrest"
                ></po-lookup>
              </div>
              <div class="po-md-4">
                <po-lookup
                  name="emitCTribNac"
                  p-label="Cód. Tributação Nacional"
                  p-placeholder="Pesquisar código cTribNac"
                  p-field-label="displayLabel"
                  p-field-value="codigo"
                  [p-required]="true"
                  [p-columns]="cTribNacColumns"
                  [p-filter-service]="cTribNacLookupService"
                  [(ngModel)]="emitCTribNac"
                ></po-lookup>
              </div>
              <div class="po-md-3">
                <po-lookup
                  name="emitCNBS"
                  p-label="Código NBS"
                  p-placeholder="Pesquisar código NBS"
                  p-field-label="displayLabel"
                  p-field-value="codigo"
                  [p-columns]="nbsColumns"
                  [p-filter-service]="nbsLookupService"
                  [(ngModel)]="emitCNBS"
                ></po-lookup>
              </div>
              <div class="po-md-2">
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
  private readonly financeApi = inject(FinanceApiService);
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

  readonly prestadorColumns: PoLookupColumn[] = [
    { property: 'cpf_cnpj', label: 'CPF/CNPJ' },
    { property: 'nome_razao_social', label: 'Razão Social' },
    { property: 'cidadeUf', label: 'Cidade/UF' },
  ];

  readonly tomadorColumns: PoLookupColumn[] = [
    { property: 'cpfCnpj', label: 'CPF/CNPJ' },
    { property: 'nomeRazaoSocial', label: 'Razão Social / Nome' },
    { property: 'email', label: 'Email' },
  ];

  readonly ibgeColumns: PoLookupColumn[] = [
    { property: 'codigo', label: 'Código IBGE' },
    { property: 'nome', label: 'Município' },
    { property: 'uf', label: 'UF' },
  ];

  readonly cTribNacColumns: PoLookupColumn[] = [
    { property: 'codigo', label: 'Código' },
    { property: 'descricao', label: 'Descrição' },
  ];

  readonly nbsColumns: PoLookupColumn[] = [
    { property: 'codigo', label: 'Código NBS' },
    { property: 'descricao', label: 'Descrição' },
  ];

  readonly prestadorLookupService: PoLookupFilter = {
    getFilteredItems: (params: PoLookupFilteredItemsParams) =>
      from(this.api.listarEmpresas()).pipe(
        map((res) => {
          const term = (params.filter || '').trim().toLowerCase();
          const all = (res.data || []).map((e) => ({
            ...e,
            cidadeUf: e.endereco?.cidade || e.endereco?.uf ? `${e.endereco?.cidade || ''}/${e.endereco?.uf || ''}` : '-',
            displayLabel: `${e.cpf_cnpj} - ${e.nome_razao_social}`,
          }));
          const filtered = term
            ? all.filter(
                (e) =>
                  e.cpf_cnpj.toLowerCase().includes(term) ||
                  e.nome_razao_social.toLowerCase().includes(term) ||
                  (e.nome_fantasia || '').toLowerCase().includes(term)
              )
            : all;
          const page = params.page || 1;
          const pageSize = params.pageSize || 10;
          const start = (page - 1) * pageSize;
          return {
            items: filtered.slice(start, start + pageSize),
            hasNext: start + pageSize < filtered.length,
          };
        })
      ),
    getObjectByValue: (value: string | Array<any>) => {
      const cnpj = Array.isArray(value) ? String(value[0] || '') : String(value || '');
      return from(this.api.listarEmpresas(cnpj ? { cpf_cnpj: cnpj } : undefined)).pipe(
        map((res) => {
          const found = (res.data || []).find((e) => e.cpf_cnpj === cnpj) || (res.data || [])[0];
          if (found) {
            return {
              ...found,
              displayLabel: `${found.cpf_cnpj} - ${found.nome_razao_social}`,
            };
          }
          return { cpf_cnpj: cnpj, nome_razao_social: cnpj, displayLabel: cnpj };
        })
      );
    },
  };

  readonly tomadorLookupService: PoLookupFilter = {
    getFilteredItems: (params: PoLookupFilteredItemsParams) =>
      from(
        this.financeApi.listClients({
          search: params.filter || '',
          page: params.page || 1,
          pageSize: params.pageSize || 10,
        })
      ).pipe(
        map((res) => ({
          items: (res.items || []).map((c) => ({
            ...c,
            displayLabel: `${c.cpfCnpj} - ${c.nomeRazaoSocial}`,
          })),
          hasNext: res.hasNext,
        }))
      ),
    getObjectByValue: (value: string | Array<any>) => {
      const doc = Array.isArray(value) ? String(value[0] || '') : String(value || '');
      return from(this.financeApi.listClients({ search: doc, page: 1, pageSize: 10 })).pipe(
        map((res) => {
          const found = (res.items || []).find((c) => c.cpfCnpj === doc) || (res.items || [])[0];
          if (found) {
            return {
              ...found,
              displayLabel: `${found.cpfCnpj} - ${found.nomeRazaoSocial}`,
            };
          }
          return { cpfCnpj: doc, nomeRazaoSocial: this.emitNomeTom || doc, displayLabel: doc };
        })
      );
    },
  };

  readonly ibgeLookupService: PoLookupFilter = {
    getFilteredItems: (params: PoLookupFilteredItemsParams) =>
      from(
        this.financeApi.lookupIbge({
          search: params.filter || '',
          page: params.page || 1,
          pageSize: params.pageSize || 20,
        })
      ),
    getObjectByValue: (value: string | Array<any>) => {
      const code = Array.isArray(value) ? String(value[0] || '') : String(value || '');
      return from(this.financeApi.lookupIbge({ search: code, page: 1, pageSize: 10 })).pipe(
        map((res) => res.items.find((i) => i.codigo === code) || res.items[0] || { codigo: code, nome: code, uf: '', label: code })
      );
    },
  };

  readonly cTribNacLookupService: PoLookupFilter = {
    getFilteredItems: (params: PoLookupFilteredItemsParams) =>
      from(
        this.financeApi.lookupCTribNac({
          search: params.filter || '',
          page: params.page || 1,
          pageSize: params.pageSize || 20,
        })
      ).pipe(
        map((res) => ({
          items: (res.items || []).map((item) => ({
            ...item,
            displayLabel: `${item.codigo} - ${item.descricao}`,
          })),
          hasNext: res.hasNext,
        }))
      ),
    getObjectByValue: (value: string | Array<any>) => {
      const code = Array.isArray(value) ? String(value[0] || '') : String(value || '');
      return from(this.financeApi.lookupCTribNac({ search: code, page: 1, pageSize: 10 })).pipe(
        map((res) => {
          const found = res.items.find((i) => i.codigo === code) || res.items[0];
          if (found) {
            return { ...found, displayLabel: `${found.codigo} - ${found.descricao}` };
          }
          return { codigo: code, descricao: code, displayLabel: code };
        })
      );
    },
  };

  readonly nbsLookupService: PoLookupFilter = {
    getFilteredItems: (params: PoLookupFilteredItemsParams) =>
      from(
        this.financeApi.lookupNbs({
          search: params.filter || '',
          page: params.page || 1,
          pageSize: params.pageSize || 20,
        })
      ).pipe(
        map((res) => ({
          items: (res.items || []).map((item) => ({
            ...item,
            displayLabel: `${item.codigo} - ${item.descricao}`,
          })),
          hasNext: res.hasNext,
        }))
      ),
    getObjectByValue: (value: string | Array<any>) => {
      const code = Array.isArray(value) ? String(value[0] || '') : String(value || '');
      return from(this.financeApi.lookupNbs({ search: code, page: 1, pageSize: 10 })).pipe(
        map((res) => {
          const found = res.items.find((i) => i.codigo === code) || res.items[0];
          if (found) {
            return { ...found, displayLabel: `${found.codigo} - ${found.descricao}` };
          }
          return { codigo: code, descricao: code, displayLabel: code };
        })
      );
    },
  };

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

  onPrestadorSelected(empresa: Empresa | null): void {
    if (!empresa) return;
    if (empresa.cpf_cnpj) {
      this.emitCnpjPrest = empresa.cpf_cnpj;
    }
    if (empresa.endereco?.codigo_municipio) {
      this.emitLocPrest = empresa.endereco.codigo_municipio;
    }
  }

  onTomadorSelected(client: Client | null): void {
    if (!client) return;
    if (client.cpfCnpj) {
      this.emitCnpjTom = client.cpfCnpj;
    }
    if (client.nomeRazaoSocial) {
      this.emitNomeTom = client.nomeRazaoSocial;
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
    const prestDoc = String(this.emitCnpjPrest || '').replace(/\D/g, '');
    const tomDoc = String(this.emitCnpjTom || '').replace(/\D/g, '');
    const locPrest = String(this.emitLocPrest || '').trim();
    const cTribNac = String(this.emitCTribNac || '').trim();
    const cNBS = String(this.emitCNBS || '').trim();
    if (!prestDoc || !tomDoc || !this.emitNomeTom.trim() || !locPrest || !cTribNac || !this.emitDescServ.trim() || !this.emitValor) {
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
            locPrest: { cLocPrestacao: locPrest },
            cServ: {
              cTribNac,
              ...(cNBS ? { cNBS } : {}),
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
