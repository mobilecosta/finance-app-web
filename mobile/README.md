# Finance Pro

Aplicativo Expo do Finance Pro. O menu mostra somente Dashboard e o grupo Financeiro: Contas, Categorias, Transações, Saldos financeiros e Migrações.

## Desenvolvimento

```bash
npm install
npx expo start
```

## Deploy

```bash
npx expo export --platform web
npx eas-cli login
npx eas-cli deploy --prod
```

A API usada pelo aplicativo é `https://finance-backend-mobile.vercel.app/api`.
