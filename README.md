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
  ionicApp: false,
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

## Aplicativo Ionic

O build Ionic usa o mesmo código Angular e mostra somente Dashboard e o grupo Financeiro.

```bash
npm run start:ionic
npm run build:ionic
```

## Aplicativo e deploy com Expo

O aplicativo em `mobile/` é o cliente publicado com Expo. O menu mostra somente Dashboard e o grupo Financeiro.

```bash
npm run mobile:web
npm run mobile:export
npm run mobile:deploy
```

`mobile:deploy` exporta o app web e publica com `npx eas-cli deploy --prod`. É preciso estar autenticado no Expo (`npx eas-cli login`). A publicação web do aplicativo mobile permanece disponível junto com o build Android.

URL publicada: [https://finance-pro.expo.app](https://finance-pro.expo.app)

O aplicativo Android nativo usa o pacote `br.com.conceitho.financepro`:

```bash
npm run mobile:build:android
npm run mobile:submit:android
```

`mobile:build:android` gera o Android App Bundle. `mobile:submit:android` envia esse build para o teste interno do Google Play como rascunho, depois que a chave da conta de serviço estiver associada no Expo.

## Deploy na Vercel

O arquivo `vercel.json` continua publicando a versão web Angular:

- **Build Command**: `npm run build`
- **Output Directory**: `dist/finance-app-web/browser`
- **SPA Rewrite**: todas as rotas redirecionam para `/index.html`
