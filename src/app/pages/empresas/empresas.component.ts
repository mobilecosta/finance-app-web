import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  PoButtonModule,
  PoDialogService,
  PoFieldModule,
  PoInfoModule,
  PoLoadingModule,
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
  EmpresaCertificado,
  EmpresaConfigNfse,
  NfseApiService,
  extractHttpError,
} from '../../core/nfse-api.service';
import { FinanceApiService } from '../../core/finance-api.service';

function createEmptyEmpresa(): Empresa {
  return {
    cpf_cnpj: '',
    nome_razao_social: '',
    nome_fantasia: '',
    inscricao_estadual: '',
    inscricao_municipal: '',
    fone: '',
    email: '',
    endereco: {
      logradouro: '',
      numero: '',
      complemento: '',
      bairro: '',
      codigo_municipio: '',
      cidade: '',
      uf: '',
      cep: '',
      codigo_pais: '1058',
      pais: 'Brasil',
    },
  };
}

@Component({
  selector: 'app-empresas',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    PoPageModule,
    PoTabsModule,
    PoTableModule,
    PoFieldModule,
    PoButtonModule,
    PoWidgetModule,
    PoInfoModule,
    PoLoadingModule,
  ],
  template: `
    <po-page-default p-title="Empresas" p-subtitle="Gerencie empresas, certificado digital e configurações de NFS-e na ACBr API">
      @if (loading()) {
        <po-loading-overlay p-text="Processando..."></po-loading-overlay>
      }

      <po-tabs>
        <po-tab p-label="Lista" [p-active]="activeTab() === 'lista'" (p-click)="activeTab.set('lista')">
          <div class="po-row fp-mb-2" style="align-items:flex-end;">
            <div class="po-md-4">
              <po-input
                name="filterCnpj"
                p-label="Filtrar por CPF/CNPJ"
                p-placeholder="Somente números"
                [(ngModel)]="filterCnpj"
              ></po-input>
            </div>
            <div class="po-md-4 fp-actions-row" style="padding-bottom:0.5rem;">
              <po-button p-label="Buscar" p-kind="primary" (p-click)="loadEmpresas()"></po-button>
              <po-button p-label="Nova Empresa" (p-click)="openNew()"></po-button>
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
          [p-label]="editMode() ? 'Editar Empresa' : 'Cadastrar Empresa'"
          [p-active]="activeTab() === 'cadastrar'"
          (p-click)="activeTab.set('cadastrar')"
        >
          <po-widget [p-title]="editMode() ? 'Alterar Empresa' : 'Nova Empresa'">
            <div class="po-row" style="align-items:flex-end;">
              <div class="po-md-3">
                <po-input name="cpf_cnpj" p-label="CPF/CNPJ" [p-required]="true" [p-disabled]="editMode()" [(ngModel)]="form.cpf_cnpj"></po-input>
              </div>
              <div class="po-md-2" style="padding-bottom:0.5rem;">
                <po-button
                  p-label="Consultar CNPJ"
                  p-icon="an an-magnifying-glass"
                  (p-click)="consultarCnpj()"
                ></po-button>
              </div>
              <div class="po-md-4">
                <po-input name="nome_razao_social" p-label="Razão Social" [p-required]="true" [(ngModel)]="form.nome_razao_social"></po-input>
              </div>
              <div class="po-md-3">
                <po-input name="nome_fantasia" p-label="Nome Fantasia" [(ngModel)]="form.nome_fantasia"></po-input>
              </div>
            </div>

            <div class="po-row">
              <div class="po-md-4">
                <po-email name="email" p-label="Email" [p-required]="true" [(ngModel)]="form.email"></po-email>
              </div>
              <div class="po-md-4">
                <po-input name="fone" p-label="Telefone" [(ngModel)]="form.fone"></po-input>
              </div>
              <div class="po-md-2">
                <po-input name="ie" p-label="Insc. Estadual" [(ngModel)]="form.inscricao_estadual"></po-input>
              </div>
              <div class="po-md-2">
                <po-input name="im" p-label="Insc. Municipal" [(ngModel)]="form.inscricao_municipal"></po-input>
              </div>
            </div>

            <div class="po-row">
              <div class="po-md-5">
                <po-input name="logradouro" p-label="Logradouro" [(ngModel)]="form.endereco.logradouro"></po-input>
              </div>
              <div class="po-md-2">
                <po-input name="numero" p-label="Número" [(ngModel)]="form.endereco.numero"></po-input>
              </div>
              <div class="po-md-3">
                <po-input name="bairro" p-label="Bairro" [(ngModel)]="form.endereco.bairro"></po-input>
              </div>
              <div class="po-md-2">
                <po-input name="cep" p-label="CEP" [(ngModel)]="form.endereco.cep"></po-input>
              </div>
            </div>

            <div class="po-row">
              <div class="po-md-4">
                <po-input name="cidade" p-label="Cidade" [(ngModel)]="form.endereco.cidade"></po-input>
              </div>
              <div class="po-md-2">
                <po-input name="uf" p-label="UF" [(ngModel)]="form.endereco.uf"></po-input>
              </div>
              <div class="po-md-3">
                <po-input name="codigo_municipio" p-label="Código IBGE Município" [(ngModel)]="form.endereco.codigo_municipio"></po-input>
              </div>
              <div class="po-md-3">
                <po-select
                  name="formAmbiente"
                  p-label="Ambiente ACBr"
                  [p-options]="ambienteOptions"
                  [ngModel]="formAmbiente"
                  (p-change)="formAmbiente = $event"
                ></po-select>
              </div>
            </div>

            <div class="po-row">
              <div class="po-md-3">
                <po-select
                  name="formProvedor"
                  p-label="Provedor NFS-e"
                  [p-options]="provedorOptions"
                  [ngModel]="formProvedor"
                  (p-change)="formProvedor = $event"
                ></po-select>
              </div>
            </div>

            <div class="fp-mt-2 fp-actions-row">
              <po-button [p-label]="editMode() ? 'Salvar Alterações' : 'Cadastrar'" p-kind="primary" (p-click)="saveEmpresa()"></po-button>
              <po-button p-label="Limpar" (p-click)="openNew()"></po-button>
            </div>
          </po-widget>
        </po-tab>

        <po-tab p-label="Certificado Digital" [p-active]="activeTab() === 'certificado'" (p-click)="activeTab.set('certificado')">
          <po-widget p-title="Certificado Digital A1 (NFS-e)">
            <div class="po-row" style="align-items:flex-end;">
              <div class="po-md-4">
                <po-input
                  name="certCnpj"
                  p-label="CPF/CNPJ da Empresa"
                  p-placeholder="Somente números"
                  [p-required]="true"
                  [(ngModel)]="certCnpj"
                ></po-input>
              </div>
              <div class="po-md-4 fp-actions-row" style="padding-bottom:0.5rem;">
                <po-button p-label="Consultar Certificado Atual" (p-click)="loadCertificado(certCnpj)"></po-button>
              </div>
            </div>

            @if (certInfo(); as cert) {
              <div class="po-row fp-mt-2 fp-mb-2" style="padding:0.75rem;border:1px solid #d1d5db;border-radius:6px;">
                <div class="po-md-6">
                  <po-info p-label="Titular (Subject)" [p-value]="cert.subject_name || '-'"></po-info>
                  <po-info p-label="Emissor" [p-value]="cert.issuer_name || '-'"></po-info>
                </div>
                <div class="po-md-6">
                  <po-info p-label="Número de Série" [p-value]="cert.serial_number || '-'"></po-info>
                  <po-info
                    p-label="Validade"
                    [p-value]="(cert.not_valid_before ? (cert.not_valid_before | date:'dd/MM/yyyy') : '-') + ' até ' + (cert.not_valid_after ? (cert.not_valid_after | date:'dd/MM/yyyy') : '-')"
                  ></po-info>
                </div>
                <div class="po-md-12 fp-mt-2">
                  <po-button p-label="Remover Certificado" p-danger="true" (p-click)="confirmDeleteCertificado()"></po-button>
                </div>
              </div>
            }

            <div class="po-row fp-mt-2">
              <div class="po-md-6">
                <label class="po-field-title" style="display:block;margin-bottom:0.5rem;">
                  Arquivo do Certificado Digital (.pfx ou .p12) *
                </label>
                <input
                  type="file"
                  accept=".pfx,.p12"
                  (change)="onCertFileSelected($event)"
                  style="display:block;width:100%;padding:0.5rem;border:1px solid #cbd5e1;border-radius:4px;"
                />
                @if (certFileName()) {
                  <p class="po-font-text-small fp-mt-2">Arquivo selecionado: <strong>{{ certFileName() }}</strong></p>
                }
              </div>
              <div class="po-md-6">
                <po-password
                  name="certPassword"
                  p-label="Senha do Certificado"
                  p-placeholder="Digite a senha do certificado A1"
                  [p-required]="true"
                  [(ngModel)]="certPassword"
                ></po-password>
              </div>
            </div>

            <div class="fp-mt-2 fp-actions-row">
              <po-button
                p-label="Salvar Certificado Digital"
                p-kind="primary"
                (p-click)="saveCertificado()"
              ></po-button>
            </div>
          </po-widget>
        </po-tab>

        <po-tab p-label="Config NFS-e" [p-active]="activeTab() === 'config'" (p-click)="activeTab.set('config')">
          <po-widget p-title="Configuração de NFS-e da Empresa">
            <div class="po-row" style="align-items:flex-end;">
              <div class="po-md-4">
                <po-input name="configCnpj" p-label="CPF/CNPJ da Empresa" [(ngModel)]="configCnpj"></po-input>
              </div>
              <div class="po-md-3" style="padding-bottom:0.5rem;">
                <po-button p-label="Carregar Config" (p-click)="loadConfig(configCnpj)"></po-button>
              </div>
            </div>

            <div class="po-row">
              <div class="po-md-4">
                <po-select name="ambiente" p-label="Ambiente" [p-options]="ambienteOptions" [ngModel]="config.ambiente" (p-change)="config.ambiente = $event"></po-select>
              </div>
              <div class="po-md-2">
                <po-number name="lote" p-label="Lote RPS" [(ngModel)]="config.rps.lote"></po-number>
              </div>
              <div class="po-md-3">
                <po-input name="serie" p-label="Série RPS" [(ngModel)]="config.rps.serie"></po-input>
              </div>
              <div class="po-md-3">
                <po-number name="rpsNumero" p-label="Número RPS" [(ngModel)]="config.rps.numero"></po-number>
              </div>
            </div>

            <div class="fp-mt-2">
              <po-button p-label="Salvar Configuração NFS-e" p-kind="primary" (p-click)="saveConfig()"></po-button>
            </div>
          </po-widget>
        </po-tab>
      </po-tabs>
    </po-page-default>
  `,
})
export class EmpresasComponent implements OnInit {
  private readonly api = inject(NfseApiService);
  private readonly financeApi = inject(FinanceApiService);
  private readonly notification = inject(PoNotificationService);
  private readonly dialog = inject(PoDialogService);

  readonly loading = signal(false);
  readonly activeTab = signal<'lista' | 'cadastrar' | 'certificado' | 'config'>('lista');
  readonly editMode = signal(false);
  readonly items = signal<any[]>([]);

  // Certificado Digital
  readonly certInfo = signal<EmpresaCertificado | null>(null);
  readonly certFileName = signal('');
  certCnpj = '';
  certBase64 = '';
  certPassword = '';

  filterCnpj = '';
  form: Empresa = createEmptyEmpresa();
  formAmbiente: 'homologacao' | 'producao' = 'homologacao';
  formProvedor: 'nacional' | 'padrao' = 'nacional';
  private companyEnvironments: Record<string, 'homologacao' | 'producao'> = {};
  private companyProviders: Record<string, 'nacional' | 'padrao'> = {};
  configCnpj = '';
  config: EmpresaConfigNfse = {
    regTrib: { opSimpNac: 1, regApTribSN: 0, regEspTrib: 0 },
    rps: { lote: 1, serie: 'S', numero: 1 },
    incentivo_fiscal: false,
    ambiente: 'homologacao',
  };

  readonly ambienteOptions: PoSelectOption[] = [
    { label: 'Homologação', value: 'homologacao' },
    { label: 'Produção', value: 'producao' },
  ];

  readonly provedorOptions: PoSelectOption[] = [
    { label: 'Nacional', value: 'nacional' },
    { label: 'Padrão', value: 'padrao' },
  ];

  readonly columns: PoTableColumn[] = [
    { property: 'nome_razao_social', label: 'Razão Social' },
    { property: 'cpf_cnpj', label: 'CPF/CNPJ' },
    { property: 'ambienteLabel', label: 'Ambiente ACBr' },
    { property: 'provedorLabel', label: 'Provedor NFS-e' },
    { property: 'email', label: 'Email' },
    { property: 'localidade', label: 'Cidade/UF' },
  ];

  readonly tableActions: PoTableAction[] = [
    { label: 'Certificado', icon: 'an an-certificate', action: (row: any) => this.openCertificado(row.cpf_cnpj) },
    { label: 'Config NFS-e', icon: 'an an-file-text', action: (row: any) => this.loadConfig(row.cpf_cnpj) },
    { label: 'Editar', icon: 'an an-pencil', action: (row: any) => this.editEmpresa(row._raw) },
    { label: 'Excluir', icon: 'an an-trash', type: 'danger', action: (row: any) => this.confirmDelete(row.cpf_cnpj) },
  ];

  ngOnInit(): void {
    this.loadEmpresas();
  }

  async loadEmpresas(): Promise<void> {
    this.loading.set(true);
    try {
      const [res, envRes] = await Promise.all([
        this.api.listarEmpresas(this.filterCnpj ? { cpf_cnpj: this.filterCnpj } : undefined),
        this.financeApi.getCompanyAcbrEnvironments().catch(() => ({ environments: {}, providers: {} })),
      ]);
      this.companyEnvironments = envRes.environments || {};
      this.companyProviders = envRes.providers || {};
      this.items.set(
        (res.data || []).map((e) => {
          const digits = (e.cpf_cnpj || '').replace(/\D/g, '');
          const env = this.companyEnvironments[digits] || 'homologacao';
          const provedor = this.companyProviders[digits] || 'nacional';
          return {
            ...e,
            ambiente: env,
            ambienteLabel: env === 'producao' ? 'Produção' : 'Homologação',
            provedor,
            provedorLabel: provedor === 'padrao' ? 'Padrão' : 'Nacional',
            localidade: `${e.endereco?.cidade || ''}/${e.endereco?.uf || ''}`,
            _raw: e,
          };
        })
      );
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  openNew(): void {
    this.form = createEmptyEmpresa();
    this.formAmbiente = 'homologacao';
    this.formProvedor = 'nacional';
    this.editMode.set(false);
    this.activeTab.set('cadastrar');
  }

  editEmpresa(emp: Empresa): void {
    this.form = JSON.parse(JSON.stringify(emp));
    const digits = (emp.cpf_cnpj || '').replace(/\D/g, '');
    this.formAmbiente = this.companyEnvironments[digits] || 'homologacao';
    this.formProvedor = this.companyProviders[digits] || 'nacional';
    this.editMode.set(true);
    this.activeTab.set('cadastrar');
  }

  async consultarCnpj(): Promise<void> {
    const digits = (this.form.cpf_cnpj || '').replace(/\D/g, '');
    if (digits.length !== 14) {
      this.notification.warning('Informe um CNPJ válido com 14 dígitos para consultar na ReceitaWS.');
      return;
    }
    this.loading.set(true);
    try {
      const dados = await this.api.consultarDadosPorCnpj(digits);
      this.form.cpf_cnpj = dados.cpf_cnpj;
      if (dados.nome_razao_social) this.form.nome_razao_social = dados.nome_razao_social;
      if (dados.nome_fantasia) this.form.nome_fantasia = dados.nome_fantasia;
      if (dados.inscricao_estadual) this.form.inscricao_estadual = dados.inscricao_estadual;
      if (dados.inscricao_municipal) this.form.inscricao_municipal = dados.inscricao_municipal;
      if (dados.email) this.form.email = dados.email;
      if (dados.fone) this.form.fone = dados.fone;
      if (dados.logradouro) this.form.endereco.logradouro = dados.logradouro;
      if (dados.numero) this.form.endereco.numero = dados.numero;
      if (dados.complemento) this.form.endereco.complemento = dados.complemento;
      if (dados.bairro) this.form.endereco.bairro = dados.bairro;
      if (dados.codigo_municipio) this.form.endereco.codigo_municipio = dados.codigo_municipio;
      if (dados.cidade) this.form.endereco.cidade = dados.cidade;
      if (dados.uf) this.form.endereco.uf = dados.uf;
      if (dados.cep) this.form.endereco.cep = dados.cep;
      this.notification.success('Dados do CNPJ recuperados da ReceitaWS!');
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  async saveEmpresa(): Promise<void> {
    if (!this.form.cpf_cnpj || !this.form.nome_razao_social || !this.form.email) {
      this.notification.warning('CPF/CNPJ, Razão Social e Email são obrigatórios.');
      return;
    }
    this.loading.set(true);
    try {
      if (this.editMode()) {
        await this.api.alterarEmpresa(this.form.cpf_cnpj, this.form);
        this.notification.success('Empresa alterada com sucesso!');
      } else {
        await this.api.cadastrarEmpresa(this.form);
        this.notification.success('Empresa cadastrada com sucesso!');
      }
      await this.financeApi.saveCompanyAcbrEnvironment(this.form.cpf_cnpj, this.formAmbiente, this.formProvedor);
      this.openNew();
      this.activeTab.set('lista');
      this.loadEmpresas();
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  confirmDelete(cpfCnpj: string): void {
    this.dialog.confirm({
      title: 'Excluir empresa',
      message: `Tem certeza que deseja excluir a empresa ${cpfCnpj}?`,
      confirm: async () => {
        this.loading.set(true);
        try {
          await this.api.deletarEmpresa(cpfCnpj);
          this.notification.success('Empresa excluída.');
          this.loadEmpresas();
        } catch (err) {
          this.notification.error(extractHttpError(err));
        } finally {
          this.loading.set(false);
        }
      },
    });
  }

  openCertificado(cpfCnpj: string): void {
    this.certCnpj = cpfCnpj;
    this.certBase64 = '';
    this.certPassword = '';
    this.certFileName.set('');
    this.activeTab.set('certificado');
    this.loadCertificado(cpfCnpj);
  }

  async loadCertificado(cpfCnpj: string): Promise<void> {
    if (!cpfCnpj) {
      this.notification.warning('Informe o CPF/CNPJ da empresa.');
      return;
    }
    this.loading.set(true);
    this.certInfo.set(null);
    try {
      const cert = await this.api.consultarCertificado(cpfCnpj);
      this.certInfo.set(cert);
    } catch {
      this.notification.information('Nenhum certificado digital configurado para esta empresa.');
    } finally {
      this.loading.set(false);
    }
  }

  onCertFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.certFileName.set(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      this.certBase64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
    };
    reader.readAsDataURL(file);
  }

  async saveCertificado(): Promise<void> {
    if (!this.certCnpj || !this.certBase64 || !this.certPassword) {
      this.notification.warning('Informe o CPF/CNPJ, selecione o arquivo .pfx/.p12 e digite a senha do certificado.');
      return;
    }
    this.loading.set(true);
    try {
      const saved = await this.api.cadastrarCertificado(this.certCnpj, this.certBase64, this.certPassword);
      this.certInfo.set(saved);
      this.certPassword = '';
      this.notification.success('Certificado digital configurado com sucesso!');
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  confirmDeleteCertificado(): void {
    if (!this.certCnpj) return;
    this.dialog.confirm({
      title: 'Remover certificado digital',
      message: `Deseja remover o certificado digital da empresa ${this.certCnpj}?`,
      confirm: async () => {
        this.loading.set(true);
        try {
          await this.api.deletarCertificado(this.certCnpj);
          this.certInfo.set(null);
          this.notification.success('Certificado digital removido.');
        } catch (err) {
          this.notification.error(extractHttpError(err));
        } finally {
          this.loading.set(false);
        }
      },
    });
  }

  async loadConfig(cpfCnpj: string): Promise<void> {
    if (!cpfCnpj) return;
    this.configCnpj = cpfCnpj;
    this.loading.set(true);
    try {
      this.config = await this.api.consultarConfigNfse(cpfCnpj);
      this.activeTab.set('config');
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }

  async saveConfig(): Promise<void> {
    if (!this.configCnpj) return;
    this.loading.set(true);
    try {
      await this.api.alterarConfigNfse(this.configCnpj, this.config);
      await this.financeApi.saveCompanyAcbrEnvironment(this.configCnpj, this.config.ambiente);
      this.notification.success('Configuração NFS-e salva!');
    } catch (err) {
      this.notification.error(extractHttpError(err));
    } finally {
      this.loading.set(false);
    }
  }
}
