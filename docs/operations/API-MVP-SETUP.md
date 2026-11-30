# NetoInfo API MVP — configuração local

## Pré-requisitos
- .NET SDK 10
- Docker Desktop com Compose
- PostgreSQL iniciado somente após definir a senha local

## 1. Configurar PostgreSQL
Na raiz do repositório, copie `.env.example` para `.env` e substitua o valor de `POSTGRES_PASSWORD` por uma senha forte e exclusiva. O `.env` não deve ser versionado.

Valide a configuração sem iniciar containers:

```powershell
docker compose config --quiet
```

Quando decidir iniciar o banco local:

```powershell
docker compose up -d postgres
docker compose ps
```

## 2. Configurar a API
Na pasta `services/api/NetoInfo.Api`:

```powershell
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:NetoInfo" "Host=localhost;Port=5432;Database=netoinfo;Username=netoinfo_app;Password=SUA_MESMA_SENHA_DO_ENV"
dotnet user-secrets set "BootstrapAdmin:Email" "admin@netoinfo.local"
dotnet user-secrets set "BootstrapAdmin:Password" "UMA_SENHA_FORTE_E_EXCLUSIVA"
dotnet restore
dotnet tool restore
dotnet ef migrations list
dotnet ef database update
dotnet run -- --provision-admin
```

A migration InitialCreate ja existe. Revise-a antes de aplicar ao banco. Nao crie outra migration inicial. O provisionamento cria uma unica conta com funcao Admin e recusa duplicidade. Nao execute novamente para trocar senha; use um procedimento de recuperacao administrativo quando estiver implementado.

## 3. Executar API
Remova `--provision-admin` e execute:

```powershell
dotnet run --urls http://127.0.0.1:5080
```

A API estará em `http://127.0.0.1:5080`. Em desenvolvimento HTTP, o cookie não usa o prefixo `__Host-`; em produção, HTTPS é obrigatório e cookies recebem `Secure`.

## 4. Endpoints implementados
- `GET /health`
- `GET /api/v1/info`
- `GET /api/v1/security/csrf`
- `POST /api/v1/security/login`
- `POST /api/v1/security/logout`
- `GET /api/v1/security/me`
- CRUD de `/api/v1/clients`
- CRUD de `/api/v1/equipment`
- `GET/POST /api/v1/work-orders`
- `POST /api/v1/work-orders/{id}/items`
- `POST /api/v1/work-orders/{id}/status`

Todas as rotas operacionais exigem autenticacao e funcao Admin. Inicialmente, apenas o Administrador tem acesso. Para POST/PUT/DELETE, obtenha primeiro o token em `/api/v1/security/csrf` e envie `X-CSRF-TOKEN` com o token retornado. Use cookies de mesma origem.

## Observações técnicas
- Validacao em 30/11/2026: build Release da API aprovado e 40 testes automatizados aprovados, sem falhas. Build de producao Web tambem aprovado.
- A migration existente e `20261130140104_InitialCreate`. Revise indices, constraints e relacionamentos antes de executar `dotnet ef database update`. Nao aplique migrations em banco com dados sem backup e autorizacao.
- Este pacote não é uma versão pronta para produção.
- Nao gere uma nova migration inicial: a migration `InitialCreate` ja esta no repositorio.
- O provisionamento de conta e o banco não são iniciados automaticamente.
- Antes de produção: testes automatizados, rate limiting, HTTPS real, backup/restauração, logging estruturado, revisão de privacidade e hardening operacional.
