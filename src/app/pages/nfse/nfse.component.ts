import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { JsonPipe } from '@angular/common';
import { from, map } from 'rxjs';
import {
  PoButtonModule,
  PoComboOption,
  PoDialogService,
  PoFieldModule,
  PoLoadingModule,
  PoLookupColumn,
  PoLookupFilter,
  PoLookupFilteredItemsParams,
  PoModalComponent,
  PoModalModule,
  PoNotificationService,
  PoPageModule,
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

      <po-tabs>
        <po-tab p-label="Listar" [p-active]="true">
          <div class="po-row fp-mb-2" style="align-items:flex-end;">
            <div class="po-md-5">
              <po-combo
                name="listCnpj"
                p-label="Prestador (Empresa)"
                p-placeholder="Selecione a empresa prestadora"
                [p-options]="empresaOptions()"
                [ngModel]="listCnpj"
                (p-change)="onListCompanyChange($event)"
              ></po-combo>
            </div>
            <div class="po-md-5 fp-actions-row" style="padding-bottom:0.5rem;">
              <po-button p-label="Atualizar" p-kind="primary" (p-click)="listar(1)"></po-button>
              <po-button p-label="Emitir NFS-e" p-icon="an an-plus" (p-click)="openEmitModal()"></po-button>
            </div>
          </div>

          <po-table
            [p-columns]="listColumns"
            [p-items]="listItems()"
            [p-actions]="listActions"
            [p-striped]="true"
            [p-sort]="true"
          ></po-table>

          @if (listItems().length > 0 || listPage() > 1) {
            <div class="fp-mt-2 fp-flex-between">
              <span class="po-font-text-small">
                Página {{ listPage() }} de {{ listTotalPages() }}@if (listTotal() > 0) { — {{ listTotal() }} registros }
              </span>
              <div class="fp-actions-row">
                <po-button
                  p-label="Anterior"
                  [p-disabled]="listPage() <= 1"
                  (p-click)="listar(listPage() - 1)"
                ></po-button>
                <po-button
                  p-label="Próximo"
                  [p-disabled]="!listHasNext()"
                  (p-click)="listar(listPage() + 1)"
                ></po-button>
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
      </po-tabs>

      <po-modal #emitModal p-title="Emitir NFS-e (DPS — Padrão Nacional)" p-size="xl">
        <div class="po-row">
          <div class="po-md-6">
            <po-combo
              name="emitPrest"
              p-label="Prestador (Empresa)"
              p-placeholder="Selecione a empresa prestadora"
              [p-required]="true"
              [p-options]="empresaOptions()"
              [ngModel]="emitCnpjPrest"
              (p-change)="onPrestadorComboChange($event)"
            ></po-combo>
          </div>
          <div class="po-md-3">
            <po-input name="emitProvedorView" p-label="Provedor" [p-disabled]="true" [ngModel]="emitProvedorLabel"></po-input>
          </div>
          <div class="po-md-3">
            <po-input name="emitAmbienteView" p-label="Ambiente ACBr" [p-disabled]="true" [ngModel]="emitAmbienteLabel"></po-input>
          </div>
        </div>

        <div class="po-row">
          <div class="po-md-2">
            <po-input name="emitSerie" p-label="Série DPS" p-placeholder="Ex: 001" [(ngModel)]="emitSerie"></po-input>
          </div>
          <div class="po-md-2">
            <po-input name="emitNDps" p-label="Número DPS" p-placeholder="Ex: 1" [(ngModel)]="emitNDps"></po-input>
          </div>
        </div>

        <div class="po-row">
          <div class="po-md-12">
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
        </div>

        <div class="po-row">
          <div class="po-md-4">
            <po-input name="emitNomeTom" p-label="Nome do Tomador" [p-required]="true" [(ngModel)]="emitNomeTom"></po-input>
          </div>
          <div class="po-md-4">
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
        </div>

        <div class="po-row">
          <div class="po-md-4">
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
          <div class="po-md-3">
            <po-decimal name="emitValor" p-label="Valor dos Serviços (R$)" [p-required]="true" [(ngModel)]="emitValor"></po-decimal>
          </div>
          <div class="po-md-3">
            <po-input name="emitDesc" p-label="Descrição do Serviço" [p-required]="true" [(ngModel)]="emitDescServ"></po-input>
          </div>
        </div>

        <div class="fp-mt-2 fp-actions-row">
          <po-button p-label="Emitir NFS-e" p-kind="primary" (p-click)="emitir()"></po-button>
          <po-button p-label="Fechar" (p-click)="emitModal.close()"></po-button>
        </div>

        <div class="fp-mt-2">
          <strong>JSON montado para transmissão</strong>
          <pre class="fp-pre fp-mt-1">{{ emitPayloadPreview | json }}</pre>
        </div>

        @if (emitResult()) {
          <div class="fp-mt-2">
            <strong>Retorno da Transmissão</strong>
            <pre class="fp-pre fp-mt-1">{{ emitResult() | json }}</pre>
          </div>
        }
      </po-modal>

      <po-modal #detailModal p-title="Detalhes da NFS-e" p-size="lg">
        @if (detailTarget(); as det) {
          <div class="po-row fp-mb-2">
            <div class="po-md-3"><strong>Número:</strong> {{ det.numero || '-' }}</div>
            <div class="po-md-3"><strong>DPS:</strong> {{ det.DPS ? (det.DPS.serie + '/' + det.DPS.nDPS) : '-' }}</div>
            <div class="po-md-3"><strong>Status:</strong> {{ det.status || '-' }}</div>
            <div class="po-md-3"><strong>Ambiente:</strong> {{ det.ambiente === 'producao' ? 'Produção' : 'Homologação' }}</div>
          </div>
          <div class="po-row fp-mb-2">
            <div class="po-md-4"><strong>Emissão:</strong> {{ formatDateTime(det.data_emissao || det.created_at) }}</div>
            <div class="po-md-4"><strong>Referência:</strong> {{ det.referencia || '-' }}</div>
            <div class="po-md-4"><strong>Verificação/Chave:</strong> {{ det.codigo_verificacao || det.chave || '-' }}</div>
          </div>
          @if (det.mensagens?.length) {
            <div class="fp-mb-2">
              <strong>Mensagens da Transmissão:</strong>
              <ul>
                @for (m of det.mensagens; track $index) {
                  <li>
                    <strong>{{ m.codigo || 'MSG' }}:</strong> {{ m.descricao }}
                    @if (m.correcao) {
                      <span> ({{ m.correcao }})</span>
                    }
                  </li>
                }
              </ul>
            </div>
          }
          @if (det.link_url) {
            <div class="fp-mb-2">
              <a [href]="det.link_url" target="_blank" rel="noopener noreferrer">Abrir link da NFS-e</a>
            </div>
          }
          <pre class="fp-pre">{{ det | json }}</pre>
        }
      </po-modal>
    </po-page-default>
  `,
})
export class NfseComponent implements OnInit {
  @ViewChild('detailModal') detailModal!: PoModalComponent;
  @ViewChild('emitModal') emitModal!: PoModalComponent;

  private readonly api = inject(NfseApiService);
  private readonly financeApi = inject(FinanceApiService);
  private readonly notification = inject(PoNotificationService);
  private readonly dialog = inject(PoDialogService);

  readonly loading = signal(false);
  readonly listItems = signal<any[]>([]);
  readonly listPage = signal(1);
  readonly listTotal = signal(0);
  readonly listTotalPages = signal(1);
  readonly listHasNext = signal(false);
  private readonly listPageSize = 10;
  readonly detailTarget = signal<NfseDetalhe | null>(null);
  readonly consultResult = signal<NfseDetalhe | null>(null);
  readonly emitResult = signal<any | null>(null);
  readonly empresaOptions = signal<PoComboOption[]>([]);

  private empresas: Empresa[] = [];
  private companyEnvironments: Record<string, 'homologacao' | 'producao'> = {};
  private companyProviders: Record<string, 'nacional' | 'padrao'> = {};

  emitProvedor: 'nacional' | 'padrao' = 'nacional';
  emitSerie = '';
  emitNDps = '';
  listCnpj = '';
  consultId = '';
  emitCnpjPrest = '';
  emitCnpjTom = '';
  emitNomeTom = '';
  emitLocPrest = '3543303';
  emitCTribNac = '010701';
  emitCNBS = '101010000';
  emitAliq = 2;
  emitDescServ = '';
  emitValor = 0;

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
          provedor: this.emitProvedor,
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
      return from(
        this.financeApi.lookupCTribNac({
          search: code,
          page: 1,
          pageSize: 10,
          provedor: this.emitProvedor,
        })
      ).pipe(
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
    { property: 'numeroDisplay', label: 'Número' },
    { property: 'dpsDisplay', label: 'Série / DPS' },
    {
      property: 'status',
      label: 'Status',
      type: 'label',
      labels: [
        { value: 'autorizada', color: 'color-11', label: 'Autorizada' },
        { value: 'autorizado', color: 'color-11', label: 'Autorizado' },
        { value: 'processando', color: 'color-08', label: 'Processando' },
        { value: 'pendente', color: 'color-08', label: 'Pendente' },
        { value: 'cancelada', color: 'color-07', label: 'Cancelada' },
        { value: 'cancelado', color: 'color-07', label: 'Cancelado' },
        { value: 'negada', color: 'color-07', label: 'Negada' },
        { value: 'rejeitado', color: 'color-07', label: 'Rejeitado' },
        { value: 'erro', color: 'color-07', label: 'Erro' },
      ],
    },
    { property: 'dataEmissaoFormatted', label: 'Emissão' },
    { property: 'ambienteLabel', label: 'Ambiente' },
    { property: 'referenciaDisplay', label: 'Referência' },
    { property: 'codigoVerificacaoDisplay', label: 'Cód. Verificação / Chave' },
    { property: 'detalheTransmissao', label: 'Detalhes da Transmissão' },
    { property: 'id', label: 'ID' },
  ];

  readonly listActions: PoTableAction[] = [
    { label: 'Ver detalhes', icon: 'an an-eye', action: (row: any) => this.verDetalhes(row._raw || row) },
    {
      label: 'Abrir NFS-e',
      icon: 'an an-arrow-square-out',
      disabled: (row: any) => !(row._raw?.link_url || row.link_url),
      action: (row: any) => {
        const url = row._raw?.link_url || row.link_url;
        if (url) window.open(url, '_blank', 'noopener,noreferrer');
      },
    },
    {
      label: 'Cancelar NFS-e',
      icon: 'an an-x-circle',
      type: 'danger',
      disabled: (row: any) =>
        ['cancelado', 'cancelada', 'negada', 'rejeitado', 'erro'].includes(String(row.status || '').toLowerCase()),
      action: (row: any) => this.confirmarCancelamento(row._raw || row),
    },
  ];

  ngOnInit(): void {
    this.loadEmpresas();
  }

  private async loadEmpresas(): Promise<void> {
    try {
      const [res, envRes] = await Promise.all([
        this.api.listarEmpresas({ top: 100 }),
        this.financeApi.getCompanyAcbrEnvironments().catch(() => ({ environments: {}, providers: {} })),
      ]);
      this.empresas = res.data || [];
      this.companyEnvironments = envRes.environments || {};
      this.companyProviders = envRes.providers || {};
      this.empresaOptions.set(
        this.empresas.map((e) => {
          const env = this.getAmbienteForCompany(e.cpf_cnpj);
          const envLabel = env === 'producao' ? 'Produção' : 'Homologação';
          return {
            label: `${e.cpf_cnpj} - ${e.nome_razao_social} (${envLabel})`,
            value: e.cpf_cnpj,
          };
        })
      );
      if (!this.emitCnpjPrest && this.empresas[0]) {
        this.onPrestadorComboChange(this.empresas[0].cpf_cnpj);
      }
      if (!this.listCnpj && this.empresas[0]) {
        this.listCnpj = this.empresas[0].cpf_cnpj;
        await this.listar(1);
      }
    } catch {
      // credenciais podem não estar configuradas ainda
    }
  }

  onListCompanyChange(cpfCnpj: string): void {
    this.listCnpj = cpfCnpj || '';
    if (this.listCnpj) {
      this.onPrestadorComboChange(this.listCnpj);
      void this.listar(1);
    } else {
      this.listItems.set([]);
      this.listTotal.set(0);
      this.listPage.set(1);
      this.listTotalPages.set(1);
      this.listHasNext.set(false);
    }
  }

  formatDateTime(value?: string): string {
    if (!value) return '-';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleString('pt-BR');
  }

  private formatTransmissionDetails(item: NfseListagemItem): string {
    if (Array.isArray(item.mensagens) && item.mensagens.length > 0) {
      return item.mensagens
        .map((m) => [m.codigo ? `[${m.codigo}]` : '', m.descricao || '', m.correcao ? `(${m.correcao})` : ''].filter(Boolean).join(' '))
        .join(' | ');
    }
    const status = String(item.status || '').toLowerCase();
    if (status === 'autorizada' || status === 'autorizado') {
      return 'Autorizada com sucesso';
    }
    if (status === 'cancelada' || status === 'cancelado') {
      return 'Nota cancelada';
    }
    return '-';
  }

  private getAmbienteForCompany(cpfCnpj?: string): 'homologacao' | 'producao' {
    const digits = String(cpfCnpj || '').replace(/\D/g, '');
    return this.companyEnvironments[digits] === 'producao' ? 'producao' : 'homologacao';
  }

  private getProvedorForCompany(cpfCnpj?: string): 'nacional' | 'padrao' {
    const digits = String(cpfCnpj || '').replace(/\D/g, '');
    return this.companyProviders[digits] === 'padrao' ? 'padrao' : 'nacional';
  }

  get emitProvedorLabel(): string {
    return this.emitProvedor === 'padrao' ? 'Padrão' : 'Nacional';
  }

  get emitAmbienteLabel(): string {
    return this.getAmbienteForCompany(this.emitCnpjPrest) === 'producao' ? 'Produção' : 'Homologação';
  }

  private formatBrazilDpsDates(date: Date): { dhEmi: string; dCompet: string } {
    const brt = new Date(date.getTime() - 3 * 60 * 60 * 1000);
    const yyyy = brt.getUTCFullYear();
    const mm = String(brt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(brt.getUTCDate()).padStart(2, '0');
    const hh = String(brt.getUTCHours()).padStart(2, '0');
    const mi = String(brt.getUTCMinutes()).padStart(2, '0');
    const ss = String(brt.getUTCSeconds()).padStart(2, '0');
    const dCompet = `${yyyy}-${mm}-${dd}`;
    return {
      dhEmi: `${dCompet}T${hh}:${mi}:${ss}-03:00`,
      dCompet,
    };
  }

  onProvedorChange(provedor: 'nacional' | 'padrao'): void {
    this.emitProvedor = provedor === 'padrao' ? 'padrao' : 'nacional';
    const digits = String(this.emitCTribNac || '').replace(/\D/g, '');
    if (this.emitProvedor === 'padrao' && digits.length >= 4) {
      this.emitCTribNac = `${digits.slice(0, 2)}.${digits.slice(2, 4)}`;
    } else if (this.emitProvedor === 'nacional' && digits.length === 4) {
      this.emitCTribNac = `${digits}01`;
    }
  }

  onPrestadorComboChange(cpfCnpj: string): void {
    this.emitCnpjPrest = cpfCnpj || '';
    const empresa = this.empresas.find((e) => e.cpf_cnpj === this.emitCnpjPrest);
    if (empresa?.endereco?.codigo_municipio) {
      this.emitLocPrest = empresa.endereco.codigo_municipio;
    }
    this.onProvedorChange(this.getProvedorForCompany(this.emitCnpjPrest));
  }

  openEmitModal(): void {
    this.emitResult.set(null);
    if (this.listCnpj && !this.emitCnpjPrest) {
      this.onPrestadorComboChange(this.listCnpj);
    }
    this.emitModal.open();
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

  async listar(page: number): Promise<void> {
    if (!this.listCnpj) {
      this.notification.warning('Informe o CPF/CNPJ.');
      return;
    }
    this.loading.set(true);
    try {
      const safePage = Math.max(1, page);
      const ambiente = this.getAmbienteForCompany(this.listCnpj);
      const res = await this.api.listarNfse(
        this.listCnpj,
        ambiente,
        this.listPageSize,
        (safePage - 1) * this.listPageSize
      );
      const rawItems = res.data || [];
      this.listItems.set(
        rawItems.map((item) => ({
          ...item,
          numeroDisplay: item.numero || '-',
          dpsDisplay: item.DPS ? `${item.DPS.serie || '-'}/${item.DPS.nDPS || '-'}` : '-',
          dataEmissaoFormatted: this.formatDateTime(item.data_emissao || item.created_at),
          ambienteLabel: item.ambiente === 'producao' ? 'Produção' : 'Homologação',
          referenciaDisplay: item.referencia || '-',
          codigoVerificacaoDisplay: item.codigo_verificacao || item.chave || '-',
          detalheTransmissao: this.formatTransmissionDetails(item),
          _raw: item,
        }))
      );
      const count = typeof res['@count'] === 'number' ? res['@count'] : 0;
      this.listTotal.set(count);
      this.listPage.set(safePage);
      if (count > 0) {
        const totalPages = Math.max(1, Math.ceil(count / this.listPageSize));
        this.listTotalPages.set(totalPages);
        this.listHasNext.set(safePage < totalPages);
      } else {
        const hasNext = rawItems.length >= this.listPageSize;
        this.listHasNext.set(hasNext);
        this.listTotalPages.set(hasNext ? safePage + 1 : safePage);
      }
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  async verDetalhes(item: NfseListagemItem): Promise<void> {
    this.loading.set(true);
    try {
      const ambiente = this.getAmbienteForCompany(this.listCnpj);
      const res = await this.api.consultarNfse(item.id, ambiente);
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
      const ambiente = this.getAmbienteForCompany(this.listCnpj);
      this.consultResult.set(await this.api.consultarNfse(this.consultId, ambiente));
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  get emitPayloadPreview() {
    return this.buildEmitPayload('NFSE-PREVIEW');
  }

  private buildEmitPayload(referencia?: string) {
    const prestDoc = String(this.emitCnpjPrest || '').replace(/\D/g, '');
    const tomDoc = String(this.emitCnpjTom || '').replace(/\D/g, '');
    const locPrest = String(this.emitLocPrest || '').replace(/\D/g, '');
    const rawCTribNac = String(this.emitCTribNac || '').trim();
    const cTribNacDigits = rawCTribNac.replace(/\D/g, '');
    const cTribNac =
      this.emitProvedor === 'padrao' && cTribNacDigits.length >= 4
        ? `${cTribNacDigits.slice(0, 2)}.${cTribNacDigits.slice(2, 4)}`
        : cTribNacDigits || rawCTribNac;
    const cNBS = String(this.emitCNBS || '').trim();
    const vServ = Number(this.emitValor || 0);
    const pAliq = Number(this.emitAliq || 0);
    const vISSQN = Number(((vServ * pAliq) / 100).toFixed(2));
    const emissionDate = new Date(Date.now() - 5 * 60 * 1000);
    const { dhEmi, dCompet } = this.formatBrazilDpsDates(emissionDate);
    const ambiente = this.getAmbienteForCompany(prestDoc);

    const serie = String(this.emitSerie || '').trim();
    const nDPS = String(this.emitNDps || '').trim();

    return {
      provedor: this.emitProvedor,
      ambiente,
      referencia: referencia || `NFSE-${Date.now()}`,
      infDPS: {
        tpAmb: (ambiente === 'producao' ? 1 : 2) as 1 | 2,
        dhEmi,
        dCompet,
        ...(serie ? { serie } : {}),
        ...(nDPS ? { nDPS } : {}),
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
              ...(locPrest ? { cLocIncid: locPrest } : {}),
              pAliq,
              vISSQN,
            },
            totTrib: {
              indTotTrib: 0,
            },
          },
        },
      },
    };
  }

  async emitir(): Promise<void> {
    const prestDoc = String(this.emitCnpjPrest || '').replace(/\D/g, '');
    const tomDoc = String(this.emitCnpjTom || '').replace(/\D/g, '');
    const locPrest = String(this.emitLocPrest || '').trim();
    const cTribNac = String(this.emitCTribNac || '').trim();
    if (!prestDoc || !tomDoc || !this.emitNomeTom.trim() || !locPrest || !cTribNac || !this.emitDescServ.trim() || !this.emitValor) {
      this.notification.warning('Preencha todos os campos obrigatórios para emissão da NFS-e.');
      return;
    }
    this.loading.set(true);
    this.emitResult.set(null);
    const payload = this.buildEmitPayload();
    try {
      const res = await this.api.emitirNfse(payload);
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

  confirmarCancelamento(item: NfseListagemItem): void {
    if (!item?.id) return;
    this.dialog.confirm({
      title: 'Cancelar NFS-e',
      message: `Deseja realmente cancelar a NFS-e nº ${item.numero || item.id}?`,
      confirm: async () => {
        this.loading.set(true);
        try {
          const ambiente = this.getAmbienteForCompany(this.listCnpj);
          const res = await this.api.cancelarNfse(item.id, ambiente);
          this.notification.success(`Cancelamento solicitado: ${res.status}`);
          await this.listar(this.listPage());
        } catch (err) {
          this.notification.error(extractHttpError(err));
        } finally {
          this.loading.set(false);
        }
      },
    });
  }
}
