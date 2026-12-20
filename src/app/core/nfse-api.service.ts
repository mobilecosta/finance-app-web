import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

export interface NfseCredentials {
  clientId: string;
  clientSecret: string;
}

export interface NfseListagemItem {
  id: string;
  created_at: string;
  status: string;
  numero: string;
  codigo_verificacao: string;
  link_url: string;
  data_emissao: string;
  ambiente: string;
  referencia: string;
  DPS?: { serie: string; nDPS: string };
}

export interface NfseDetalhe extends NfseListagemItem {
  declaracao_prestacao_servico?: Record<string, unknown>;
  cancelamento?: Record<string, unknown>;
}

export interface NfseEmitirPayload {
  provedor?: 'nacional' | 'padrao';
  ambiente: 'homologacao' | 'producao';
  referencia?: string;
  infDPS: {
    tpAmb: 1 | 2;
    dhEmi: string;
    dCompet: string;
    prest: { CNPJ?: string; CPF?: string };
    toma: { CNPJ?: string; CPF?: string; xNome: string };
    serv: {
      locPrest: { cLocPrestacao: string };
      cServ: {
        cTribNac: string;
        cNBS?: string;
        xDescServ: string;
      };
    };
    valores: {
      vServPrest: { vServ: number };
      trib: {
        tribMun: {
          tribISSQN: number;
          pAliq: number;
          vISSQN: number;
        };
        totTrib: {
          indTotTrib: number;
        };
      };
    };
  };
}

export interface EmpresaEndereco {
  logradouro: string;
  numero?: string;
  complemento?: string;
  bairro: string;
  codigo_municipio: string;
  cidade: string;
  uf: string;
  codigo_pais?: string;
  pais?: string;
  cep: string;
}

export interface Empresa {
  cpf_cnpj: string;
  created_at?: string;
  updated_at?: string;
  inscricao_estadual?: string;
  inscricao_municipal?: string;
  nome_razao_social: string;
  nome_fantasia?: string;
  fone?: string;
  email: string;
  endereco: EmpresaEndereco;
}

export interface EmpresaCertificado {
  id?: string;
  created_at?: string;
  serial_number?: string;
  issuer_name?: string;
  not_valid_before?: string;
  not_valid_after?: string;
  thumbprint?: string;
  subject_name?: string;
  cpf_cnpj?: string;
  nome_razao_social?: string;
}

export interface CnpjConsultaResult {
  cpf_cnpj: string;
  nome_razao_social: string;
  nome_fantasia: string;
  inscricao_estadual: string;
  inscricao_municipal: string;
  email: string;
  fone: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  codigo_municipio: string;
  cidade: string;
  uf: string;
  cep: string;
}

export interface EmpresaConfigNfse {
  regTrib: {
    opSimpNac?: number;
    regApTribSN?: number;
    regEspTrib?: number;
  };
  rps: {
    lote: number;
    serie: string;
    numero: number;
  };
  prefeitura?: {
    login?: string;
    senha?: string;
    token?: string;
  };
  incentivo_fiscal?: boolean;
  ambiente: 'homologacao' | 'producao';
}

export function extractHttpError(err: any): string {
  return err?.error?.message || err?.message || 'Erro desconhecido';
}

@Injectable({ providedIn: 'root' })
export class NfseApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.trim().replace(/\/+$/, '');
  private cachedToken: { token: string; expiresAt: number } | null = null;

  saveCredentials(creds: NfseCredentials): void {
    localStorage.setItem('acbr_credentials', JSON.stringify(creds));
    this.cachedToken = null;
  }

  getCredentials(): NfseCredentials | null {
    try {
      const raw = localStorage.getItem('acbr_credentials');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  clearCredentials(): void {
    localStorage.removeItem('acbr_credentials');
    this.cachedToken = null;
  }

  private async getAccessToken(): Promise<string> {
    const creds = this.getCredentials();
    if (!creds?.clientId || !creds?.clientSecret) {
      throw new Error('Credenciais ACBr API não configuradas');
    }
    if (this.cachedToken && Date.now() < this.cachedToken.expiresAt - 60000) {
      return this.cachedToken.token;
    }
    const res = await firstValueFrom(
      this.http.post<{ access_token: string; expires_in?: number }>(`${this.baseUrl}/acbr/auth`, {
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
      })
    );
    this.cachedToken = {
      token: res.access_token,
      expiresAt: Date.now() + (res.expires_in || 3600) * 1000,
    };
    return res.access_token;
  }

  private async request<T>(
    path: string,
    options?: { method?: string; body?: unknown; query?: Record<string, string>; environment?: string }
  ): Promise<T> {
    const token = await this.getAccessToken();
    const ambiente = options?.environment === 'producao' ? 'producao' : 'homologacao';
    let params = new HttpParams().set('ambiente', ambiente);
    if (options?.query) {
      for (const [k, v] of Object.entries(options.query)) {
        params = params.set(k, v);
      }
    }
    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });
    return firstValueFrom(
      this.http.request<T>(options?.method ?? 'GET', `${this.baseUrl}/acbr${path}`, {
        params,
        body: options?.body,
        headers,
      })
    );
  }

  // NFS-e
  listarNfse(cpfCnpj: string, ambiente = 'homologacao', top = 10, skip = 0) {
    return this.request<{ '@count'?: number; data: NfseListagemItem[] }>('/nfse', {
      query: { cpf_cnpj: cpfCnpj, ambiente, $top: String(top), $skip: String(skip) },
      environment: ambiente,
    });
  }

  consultarNfse(id: string, ambiente = 'homologacao') {
    return this.request<NfseDetalhe>(`/nfse/${id}`, { environment: ambiente });
  }

  emitirNfse(payload: NfseEmitirPayload) {
    return this.request<{ id: string; status: string; numero: string; data_emissao: string }>('/nfse/dps', {
      method: 'POST',
      body: payload,
      environment: payload.ambiente,
    });
  }

  cancelarNfse(id: string, ambiente = 'homologacao', motivo?: string) {
    return this.request<{ id: string; status: string }>(`/nfse/${id}/cancelamento`, {
      method: 'POST',
      body: { motivo: motivo || 'Cancelamento solicitado pelo emitente' },
      environment: ambiente,
    });
  }

  // Empresas
  listarEmpresas(params?: { cpf_cnpj?: string; top?: number; skip?: number }) {
    const query: Record<string, string> = {
      $top: String(params?.top ?? 50),
      $skip: String(params?.skip ?? 0),
    };
    if (params?.cpf_cnpj) query['cpf_cnpj'] = params.cpf_cnpj;
    return this.request<{ '@count'?: number; data: Empresa[] }>('/empresas', { query });
  }

  cadastrarEmpresa(data: Empresa) {
    return this.request<Empresa>('/empresas', { method: 'POST', body: data });
  }

  alterarEmpresa(cpfCnpj: string, data: Empresa) {
    return this.request<Empresa>(`/empresas/${cpfCnpj}`, { method: 'PUT', body: data });
  }

  deletarEmpresa(cpfCnpj: string) {
    return this.request<void>(`/empresas/${cpfCnpj}`, { method: 'DELETE' });
  }

  consultarConfigNfse(cpfCnpj: string) {
    return this.request<EmpresaConfigNfse>(`/empresas/${cpfCnpj}/nfse`);
  }

  alterarConfigNfse(cpfCnpj: string, data: EmpresaConfigNfse) {
    return this.request<EmpresaConfigNfse>(`/empresas/${cpfCnpj}/nfse`, { method: 'PUT', body: data });
  }

  consultarCertificado(cpfCnpj: string) {
    return this.request<EmpresaCertificado>(`/empresas/${cpfCnpj}/certificado`);
  }

  cadastrarCertificado(cpfCnpj: string, certificado: string, password: string) {
    return this.request<EmpresaCertificado>(`/empresas/${cpfCnpj}/certificado`, {
      method: 'PUT',
      body: { certificado, password },
    });
  }

  deletarCertificado(cpfCnpj: string) {
    return this.request<void>(`/empresas/${cpfCnpj}/certificado`, { method: 'DELETE' });
  }

  consultarEmpresa(cpfCnpj: string) {
    const digits = cpfCnpj.replace(/\D/g, '');
    return this.request<Empresa>(`/empresas/${digits}`);
  }

  consultarCnpj(cnpj: string) {
    const digits = cnpj.replace(/\D/g, '');
    return this.request<any>(`/cnpj/${digits}`);
  }

  async consultarDadosPorCnpj(cnpj: string): Promise<CnpjConsultaResult> {
    const digits = cnpj.replace(/\D/g, '');
    if (digits.length !== 14) {
      throw new Error('Informe um CNPJ válido com 14 dígitos.');
    }

    try {
      const data = await this.consultarCnpj(digits);
      const end = data?.endereco || {};
      const tel = Array.isArray(data?.telefones) && data.telefones.length > 0 ? data.telefones[0] : null;
      const fone = tel ? `${tel.ddd || ''}${tel.numero || ''}`.trim() : String(data?.fone || '');
      const logradouro = [end.tipo_logradouro, end.logradouro].filter(Boolean).join(' ').trim();
      return {
        cpf_cnpj: digits,
        nome_razao_social: String(data?.razao_social || data?.nome_razao_social || '').trim(),
        nome_fantasia: String(data?.nome_fantasia || '').trim(),
        inscricao_estadual: String(data?.inscricao_estadual || '').trim(),
        inscricao_municipal: String(data?.inscricao_municipal || '').trim(),
        email: String(data?.email || '').trim(),
        fone,
        logradouro,
        numero: String(end.numero || '').trim(),
        complemento: String(end.complemento || '').trim(),
        bairro: String(end.bairro || '').trim(),
        codigo_municipio: String(end.municipio?.codigo_ibge || end.codigo_municipio || '').trim(),
        cidade: String(end.municipio?.descricao || end.cidade || '').trim(),
        uf: String(end.uf || '').trim(),
        cep: String(end.cep || '').replace(/\D/g, ''),
      };
    } catch {
      const emp = await this.consultarEmpresa(digits);
      const end = emp?.endereco || ({} as EmpresaEndereco);
      return {
        cpf_cnpj: digits,
        nome_razao_social: String(emp?.nome_razao_social || '').trim(),
        nome_fantasia: String(emp?.nome_fantasia || '').trim(),
        inscricao_estadual: String(emp?.inscricao_estadual || '').trim(),
        inscricao_municipal: String(emp?.inscricao_municipal || '').trim(),
        email: String(emp?.email || '').trim(),
        fone: String(emp?.fone || '').trim(),
        logradouro: String(end.logradouro || '').trim(),
        numero: String(end.numero || '').trim(),
        complemento: String(end.complemento || '').trim(),
        bairro: String(end.bairro || '').trim(),
        codigo_municipio: String(end.codigo_municipio || '').trim(),
        cidade: String(end.cidade || '').trim(),
        uf: String(end.uf || '').trim(),
        cep: String(end.cep || '').replace(/\D/g, ''),
      };
    }
  }
}
