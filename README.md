# Finance Pro Web

Aplicação web de gestão financeira e emissão de NFS-e construída com **Angular 22** e **PO UI 22 (`@po-ui/ng-components`, `@po-ui/ng-templates`, `@po-ui/style`)**.

## Stack

- **Angular 22** (Standalone Components, Signals, Functional Guards & Interceptors)
- **PO UI 22** (`po-toolbar`, `po-menu`, `po-page-login`, `po-page-default`, `po-widget`, `po-chart`, `po-table`, `po-modal`, `po-tabs`, `po-field`, `PoNotificationService`, `PoDialogService`)
- **TypeScript 6**
- **Vercel** (deploy estático SPA com `dist/finance-app-web/browser`)

## Funcionalidades

- **Autenticação**: Login (`po-page-login`), Cadastro (`/signup`) e OAuth Callback (`/auth/callback`) integrados ao `finance-backend`.
- **Dashboard**: KPIs de saldo, receitas, despesas e total de transações, gráficos de receitas vs despesas e distribuição por categoria (`po-chart`) e tabela de transações recentes.
- **Transações**: CRUD completo com paginação e modais PO UI.
- **Contas e Categorias**: CRUD completo com tabela e modais PO UI.
- **Empresas (ACBr API)**:
  - Cadastro, listagem, edição e exclusão de empresas.
  - **Certificado Digital A1 (`.pfx` / `.p12`)**: upload em Base64 + senha, consulta de titular/emissor/validade e remoção.
  - **Configuração de NFS-e**: ambiente (homologação/produção) e parâmetros de RPS.
- **NFS-e (ACBr API)**: Credenciais, listagem paginada, consulta detalhada, emissão (DPS) e cancelamento.
- **Migrações Financeiro**: Prévia de importação de planilhas do Google Sheets (via backend ou API key) com exportação JSON.
- **Testes**: Listagem, execução dos testes ACBr e visualização de relatórios HTML.
- **Configurações**: Perfil do usuário autenticado e informações do sistema.

## Executando localmente

### Pré-requisitos

- Node.js 20.11+ (recomendado Node 22)
- npm 10+

### Instalação e desenvolvimento

```bash
npm install
npm start
```

A aplicação ficará disponível em `http://localhost:4200`.

### Build de produção

```bash
npm run build
```

Os arquivos gerados ficam em `dist/finance-app-web/browser`.

## Configuração da API

A URL padrão da API está configurada em `src/environments/environment.ts`:

```ts
export const environment = {
  apiUrl: 'https://finance-backend-mobile.vercel.app/api',
};
```

## PO UI MCP (Cursor / IA)

O servidor MCP oficial do PO UI (`@po-ui/mcp`) está configurado em `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "po-ui": {
      "command": "npx",
      "args": ["-y", "@po-ui/mcp"]
    }
  }
}
```

Documentação: [https://po-ui.io/documentation/ia-tools-mcp](https://po-ui.io/documentation/ia-tools-mcp)

## Deploy na Vercel

O arquivo `vercel.json` já está configurado para o build do Angular 22:

- **Build Command**: `npm run build`
- **Output Directory**: `dist/finance-app-web/browser`
- **SPA Rewrite**: todas as rotas redirecionam para `/index.html`
