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

A publicação web do aplicativo mobile continua disponível. A URL gerada é [https://finance-pro.expo.app](https://finance-pro.expo.app).

A API usada pelo aplicativo é `https://finance-backend-mobile.vercel.app/api`.

## Aplicativo Android

O pacote Android é `br.com.conceitho.financepro`.

```bash
npx eas-cli login
npm run build:android
npm run submit:android
```

`build:android` gera o Android App Bundle de produção. `submit:android` envia o último build para a faixa de teste interno do Google Play, como rascunho. O envio exige uma conta Google Play Developer e uma chave de conta de serviço já associada ao app no Expo.

Para instalar direto no aparelho, sem a Play Store:

```bash
npm run build:android:apk
```
