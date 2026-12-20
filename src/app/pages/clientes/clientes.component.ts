import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { from, map } from 'rxjs';
import {
  PoButtonModule,
  PoDialogService,
  PoFieldModule,
  PoLoadingModule,
  PoLookupColumn,
  PoLookupFilter,
  PoLookupFilteredItemsParams,
  PoNotificationService,
  PoPageModule,
  PoTableAction,
  PoTableColumn,
  PoTableModule,
  PoTabsModule,
  PoWidgetModule,
} from '@po-ui/ng-components';
import { Client, FinanceApiService, IbgeMunicipioItem } from '../../core/finance-api.service';
import { NfseApiService, extractHttpError } from '../../core/nfse-api.service';

function createEmptyClient(): Client {
  return {
    cpfCnpj: '',
    nomeRazaoSocial: '',
    nomeFantasia: '',
    inscricaoEstadual: '',
    inscricaoMunicipal: '',
    fone: '',
    email: '',
    logradouro: '',
    numero: '',
    complemento: '',
    bairro: '',
    codigoMunicipio: '',
    cidade: '',
    uf: '',
    cep: '',
    codigoPais: '1058',
    pais: 'Brasil',
  };
}

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [
    FormsModule,
    PoPageModule,
    PoTabsModule,
    PoTableModule,
    PoFieldModule,
    PoButtonModule,
    PoWidgetModule,
    PoLoadingModule,
  ],
  template: `
    <po-page-default p-title="Clientes" p-subtitle="Cadastro de clientes (tomadores de serviço) para emissão de NFS-e e gestão financeira">
      @if (loading()) {
        <po-loading-overlay p-text="Processando..."></po-loading-overlay>
      }

      <po-tabs>
        <po-tab p-label="Lista" [p-active]="activeTab() === 'lista'" (p-click)="activeTab.set('lista')">
          <div class="po-row fp-mb-2" style="align-items:flex-end;">
            <div class="po-md-4">
              <po-input
                name="filterSearch"
                p-label="Filtrar por CPF/CNPJ ou Nome"
                p-placeholder="Digite CPF/CNPJ, razão social ou email"
                [(ngModel)]="filterSearch"
              ></po-input>
            </div>
            <div class="po-md-4 fp-actions-row" style="padding-bottom:0.5rem;">
              <po-button p-label="Buscar" p-kind="primary" (p-click)="loadClients()"></po-button>
              <po-button p-label="Novo Cliente" (p-click)="openNew()"></po-button>
            </div>
          </div>

          <po-table
            [p-columns]="columns"
            [p-items]="items()"
            [p-actions]="tableActions"
            [p-striped]="true"
          ></po-table>
        </po-tab>

        <po-tab
          [p-label]="editMode() ? 'Editar Cliente' : 'Cadastrar Cliente'"
          [p-active]="activeTab() === 'cadastrar'"
          (p-click)="activeTab.set('cadastrar')"
        >
          <po-widget [p-title]="editMode() ? 'Alterar Cliente' : 'Novo Cliente'">
            <div class="po-row" style="align-items:flex-end;">
              <div class="po-md-3">
                <po-input
                  name="cpfCnpj"
                  p-label="CPF/CNPJ"
                  p-placeholder="Somente números"
                  [p-required]="true"
                  [(ngModel)]="form.cpfCnpj"
                ></po-input>
              </div>
              <div class="po-md-2" style="padding-bottom:0.5rem;">
                <po-button
                  p-label="Consultar CNPJ"
                  p-icon="an an-magnifying-glass"
                  (p-click)="consultarCnpj()"
                ></po-button>
              </div>
              <div class="po-md-4">
                <po-input
                  name="nomeRazaoSocial"
                  p-label="Razão Social / Nome"
                  [p-required]="true"
                  [(ngModel)]="form.nomeRazaoSocial"
                ></po-input>
              </div>
              <div class="po-md-3">
                <po-input
                  name="nomeFantasia"
                  p-label="Nome Fantasia"
                  [(ngModel)]="form.nomeFantasia"
                ></po-input>
              </div>
            </div>

            <div class="po-row">
              <div class="po-md-4">
                <po-email
                  name="email"
                  p-label="Email"
                  [p-required]="true"
                  [(ngModel)]="form.email"
                ></po-email>
              </div>
              <div class="po-md-4">
                <po-input name="fone" p-label="Telefone" [(ngModel)]="form.fone"></po-input>
              </div>
              <div class="po-md-2">
                <po-input name="ie" p-label="Insc. Estadual" [(ngModel)]="form.inscricaoEstadual"></po-input>
              </div>
              <div class="po-md-2">
                <po-input name="im" p-label="Insc. Municipal" [(ngModel)]="form.inscricaoMunicipal"></po-input>
              </div>
            </div>

            <div class="po-row">
              <div class="po-md-5">
                <po-input name="logradouro" p-label="Logradouro" [(ngModel)]="form.logradouro"></po-input>
              </div>
              <div class="po-md-2">
                <po-input name="numero" p-label="Número" [(ngModel)]="form.numero"></po-input>
              </div>
              <div class="po-md-3">
                <po-input name="bairro" p-label="Bairro" [(ngModel)]="form.bairro"></po-input>
              </div>
              <div class="po-md-2">
                <po-input name="cep" p-label="CEP" [(ngModel)]="form.cep"></po-input>
              </div>
            </div>

            <div class="po-row">
              <div class="po-md-4">
                <po-input name="complemento" p-label="Complemento" [(ngModel)]="form.complemento"></po-input>
              </div>
              <div class="po-md-4">
                <po-lookup
                  name="codigoMunicipio"
                  p-label="Município (IBGE)"
                  p-placeholder="Pesquisar município IBGE"
                  p-field-label="label"
                  p-field-value="codigo"
                  [p-columns]="ibgeColumns"
                  [p-filter-service]="ibgeLookupService"
                  [(ngModel)]="form.codigoMunicipio"
                  (p-selected)="onIbgeSelected($event)"
                ></po-lookup>
              </div>
              <div class="po-md-3">
                <po-input name="cidade" p-label="Cidade" [(ngModel)]="form.cidade"></po-input>
              </div>
              <div class="po-md-1">
                <po-input name="uf" p-label="UF" [(ngModel)]="form.uf"></po-input>
              </div>
            </div>

            <div class="fp-mt-2 fp-actions-row">
              <po-button
                [p-label]="editMode() ? 'Salvar Alterações' : 'Cadastrar'"
                p-kind="primary"
                (p-click)="saveClient()"
              ></po-button>
              <po-button p-label="Limpar" (p-click)="openNew()"></po-button>
            </div>
          </po-widget>
        </po-tab>
      </po-tabs>
    </po-page-default>
  `,
})
export class ClientesComponent implements OnInit {
  private readonly api = inject(FinanceApiService);
  private readonly nfseApi = inject(NfseApiService);
  private readonly notification = inject(PoNotificationService);
  private readonly dialog = inject(PoDialogService);

  readonly loading = signal(false);
  readonly activeTab = signal<'lista' | 'cadastrar'>('lista');
  readonly editMode = signal(false);
  readonly items = signal<any[]>([]);

  filterSearch = '';
  form: Client = createEmptyClient();

  readonly columns: PoTableColumn[] = [
    { property: 'nomeRazaoSocial', label: 'Razão Social / Nome' },
    { property: 'cpfCnpj', label: 'CPF/CNPJ' },
    { property: 'email', label: 'Email' },
    { property: 'localidade', label: 'Cidade/UF' },
  ];

  readonly ibgeColumns: PoLookupColumn[] = [
    { property: 'codigo', label: 'Código IBGE' },
    { property: 'nome', label: 'Município' },
    { property: 'uf', label: 'UF' },
  ];

  readonly ibgeLookupService: PoLookupFilter = {
    getFilteredItems: (params: PoLookupFilteredItemsParams) =>
      from(
        this.api.lookupIbge({
          search: params.filter || '',
          page: params.page || 1,
          pageSize: params.pageSize || 20,
        })
      ),
    getObjectByValue: (value: string | Array<any>) => {
      const code = Array.isArray(value) ? String(value[0] || '') : String(value || '');
      return from(this.api.lookupIbge({ search: code, page: 1, pageSize: 10 })).pipe(
        map((res) => res.items.find((i) => i.codigo === code) || res.items[0] || { codigo: code, nome: code, uf: '', label: code })
      );
    },
  };

  readonly tableActions: PoTableAction[] = [
    { label: 'Editar', icon: 'an an-pencil', action: (row: any) => this.editClient(row._raw) },
    { label: 'Excluir', icon: 'an an-trash', type: 'danger', action: (row: any) => this.confirmDelete(row._raw) },
  ];

  ngOnInit(): void {
    this.loadClients();
  }

  onIbgeSelected(item: IbgeMunicipioItem | null): void {
    if (!item) return;
    if (item.nome) this.form.cidade = item.nome;
    if (item.uf) this.form.uf = item.uf;
  }

  async loadClients(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await this.api.listClients({
        page: 1,
        pageSize: 100,
        search: this.filterSearch.trim() || undefined,
      });
      this.items.set(
        (res.items || []).map((c) => ({
          ...c,
          localidade: c.cidade || c.uf ? `${c.cidade || ''}/${c.uf || ''}` : '-',
          _raw: c,
        }))
      );
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  openNew(): void {
    this.form = createEmptyClient();
    this.editMode.set(false);
    this.activeTab.set('cadastrar');
  }

  editClient(client: Client): void {
    this.form = { ...createEmptyClient(), ...client };
    this.editMode.set(true);
    this.activeTab.set('cadastrar');
  }

  async consultarCnpj(): Promise<void> {
    const digits = (this.form.cpfCnpj || '').replace(/\D/g, '');
    if (digits.length !== 14) {
      this.notification.warning('Informe um CNPJ válido com 14 dígitos para consultar na ReceitaWS.');
      return;
    }
    this.loading.set(true);
    try {
      const dados = await this.nfseApi.consultarDadosPorCnpj(digits);
      this.form.cpfCnpj = dados.cpf_cnpj;
      if (dados.nome_razao_social) this.form.nomeRazaoSocial = dados.nome_razao_social;
      if (dados.nome_fantasia) this.form.nomeFantasia = dados.nome_fantasia;
      if (dados.inscricao_estadual) this.form.inscricaoEstadual = dados.inscricao_estadual;
      if (dados.inscricao_municipal) this.form.inscricaoMunicipal = dados.inscricao_municipal;
      if (dados.email) this.form.email = dados.email;
      if (dados.fone) this.form.fone = dados.fone;
      if (dados.logradouro) this.form.logradouro = dados.logradouro;
      if (dados.numero) this.form.numero = dados.numero;
      if (dados.complemento) this.form.complemento = dados.complemento;
      if (dados.bairro) this.form.bairro = dados.bairro;
      if (dados.codigo_municipio) this.form.codigoMunicipio = dados.codigo_municipio;
      if (dados.cidade) this.form.cidade = dados.cidade;
      if (dados.uf) this.form.uf = dados.uf;
      if (dados.cep) this.form.cep = dados.cep;
      this.notification.success('Dados do CNPJ recuperados da ReceitaWS!');
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  async saveClient(): Promise<void> {
    if (!this.form.cpfCnpj?.trim() || !this.form.nomeRazaoSocial?.trim() || !this.form.email?.trim()) {
      this.notification.warning('CPF/CNPJ, Razão Social / Nome e Email são obrigatórios.');
      return;
    }

    this.loading.set(true);
    try {
      if (this.editMode() && this.form.id) {
        await this.api.updateClient(this.form.id, this.form);
        this.notification.success('Cliente alterado com sucesso!');
      } else {
        await this.api.createClient(this.form);
        this.notification.success('Cliente cadastrado com sucesso!');
      }
      this.openNew();
      this.activeTab.set('lista');
      await this.loadClients();
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  confirmDelete(client: Client): void {
    if (!client.id) return;
    this.dialog.confirm({
      title: 'Excluir cliente',
      message: `Tem certeza que deseja excluir o cliente ${client.nomeRazaoSocial} (${client.cpfCnpj})?`,
      confirm: async () => {
        this.loading.set(true);
        try {
          await this.api.deleteClient(client.id!);
          this.notification.success('Cliente excluído.');
          await this.loadClients();
        } catch (err) {
          this.notification.error(extractHttpError(err));
        } finally {
          this.loading.set(false);
        }
      },
    });
  }
}
