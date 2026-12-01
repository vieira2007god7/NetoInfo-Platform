# NETOINFO PLATFORM - ESTADO DO PROJETO

Atualizado em: 01/12/2026

## API
- Tecnologia: ASP.NET Core .NET 10.
- Persistencia: Entity Framework Core e PostgreSQL 17.
- AppDbContext, entidades, contratos, validacoes e regras de ordens de servico existentes.
- Identity, autenticacao, autorizacao e protecao antiforgery implementados na fundacao.
- Rotas operacionais protegidas pela politica AdminOnly.
- Migration 20261130140104_InitialCreate aplicada no banco local netoinfo e confirmada no historico do EF Core em 01/12/2026.
- PostgreSQL local instalado no Windows; dados em G:\NetoInfo\PostgreSQL\data; porta 5432.
- Credenciais da API armazenadas em .NET User Secrets; nao registrar valores sensiveis.
- API iniciada em Development em http://127.0.0.1:5080.
- GET /health testado com resposta status=healthy em 01/12/2026.
- GET /api/v1/info testado; produto NetoInfo Platform, versao 0.2.0, etapa mvp-api.
- dotnet ef migrations list confirmou a migration inicial registrada.
- Build Release da API aprovado e 40 testes unitarios aprovados em 30/11/2026.
- Autenticacao HTTP, CSRF, autorizacao e operacoes CRUD integradas ainda precisam de testes funcionais.

## WEB
- React 19, TypeScript e Vite em apps/web.
- Build de producao aprovado em 30/11/2026.
- Backup App.tsx.backup-20261130 existente.
- Dashboard administrativo ainda nao implementado.

## MOBILE
- React Native e Expo em apps/mobile.
- Estrutura e interface inicial existentes.
- Exportacao Android com Expo concluida localmente em 01/12/2026; validacao em dispositivo ou emulador ainda pendente.
- Navegacao, autenticacao e integracao real com API ainda pendentes de validacao.

## AGENTE WINDOWS
- Estrutura inicial em C# existente.
- Build Release do projeto NetoInfo.Agent aprovado em 01/12/2026.
- Funcionalidades de diagnostico e testes especificos do agente ainda pendentes.

## AMBIENTE LOCAL
- Windows 10 Pro 22H2.
- .NET SDK 10.0.404; PostgreSQL 17.12; Node.js 26.13.1.
- PostgreSQL instalado nativamente no Windows, com arquivos de dados em G:\NetoInfo\PostgreSQL\data.
- Docker Desktop nao instalado; Docker Compose nao utilizado nesta configuracao local.
- Detalhes operacionais em docs/ENVIRONMENT.md.

## ARQUITETURA
- Monorepo; Web e Mobile comunicam com a API.
- PostgreSQL como persistencia central.
- Agente Windows em C# para diagnosticos locais.
- Diagnostico local deve funcionar offline, com sincronizacao segura posterior.

## SEGURANCA E PRESERVACAO
- Nao executar comandos arbitrarios via API ou agente.
- Nao alterar banco ou migrations sem autorizacao.
- Preservar backups existentes e nao descartar alteracoes Git.
- Nao registrar senhas, tokens, connection strings ou chaves na documentacao.

## RUNNER DE QUALIDADE - CORRECOES 01/12/2026
- Runner: scripts/quality/Invoke-NetoInfoQuality.ps1.
- Gerenciamento de recursos: descarte do processo e limpeza dos arquivos temporarios stdout/stderr no bloco finally.
- Parametros SkipAgent, SkipWeb, SkipMobile e SkipGitChecks agora registram etapas SKIPPED explicitamente.
- Execucao Release de verificacao: API Build PASS; API Unit Tests PASS (40 testes); quatro etapas SKIPPED; zero falhas.
- Relatorios Markdown e JSON conferidos e consistentes.
- SHA256 do Runner apos as correcoes: 40265DF038D574057BAFD989F028725A8BD0C44C472C1926520BA3034940049E.
- Validacao completa de todas as etapas do Runner permanece necessaria.
## VALIDACAO INTEGRAL DO RUNNER - 01/12/2026
- Execucao completa em Release concluida em 01/12/2026.
- Resultado: 10 etapas PASS, 0 FAIL e 0 SKIPPED.
- API Build e API Unit Tests aprovados.
- Windows Agent Build aprovado.
- Web: npm ci e Production Build aprovados.
- Mobile: npm ci, TypeScript, Expo Doctor e Expo Export aprovados.
- Git Diff Check aprovado.
- Relatorios Markdown e JSON conferidos individualmente.
- Diretorio do relatorio: %LOCALAPPDATA%\NetoInfo\quality-reports\20261201-120923.
- Duracao acumulada das etapas: aproximadamente 76,9 segundos.