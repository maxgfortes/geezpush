# Geezbook Push no Capacitor

## Desenvolvimento

```bash
npm install
npx cap add ios
npm run build:ios
npx cap open ios
```

O login usa `CapacitorHttp` no iOS e `fetch` no PWA. No app nativo, as chamadas vão diretamente para `https://geezbook.com`, sem depender de CORS. No PWA, o navegador continua usando as rotas relativas `/api/*`.

## IPA pelo GitHub Actions

O workflow [ios-ipa.yml](.github/workflows/ios-ipa.yml) roda em macOS quando uma tag `v*` é criada ou manualmente em **Actions > Build iOS IPA > Run workflow**.

Configure estes secrets no repositório:

- `IOS_CERTIFICATE_P12_BASE64`
- `IOS_CERTIFICATE_PASSWORD`
- `IOS_KEYCHAIN_PASSWORD`
- `IOS_PROVISIONING_PROFILE_BASE64`
- `IOS_TEAM_ID`

O workflow gera a IPA assinada como artefato `geezbook-push-ipa`. Ele define deployment target iOS 14.0; para testar versões ainda mais antigas, altere o valor no workflow e confirme a compatibilidade da versão do Capacitor e dos plugins usados.
