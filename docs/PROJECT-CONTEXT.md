# NETOINFO PLATAFORMA - CONTEXTO PERMANENTE

Este documento e a referencia principal para continuidade do projeto entre conversas e contas.

Antes de propor qualquer procedimento, consultar este documento e a documentacao operacional.

## REGRAS PERMANENTES

- Nao repetir verificacoes ja comprovadas sem justificativa tecnica.
- Um comando integral por etapa.
- PowerShell 5.1.
- Usar npm.cmd, nunca npm.
- Fazer backup antes de alterar arquivos existentes.
- Preservar arquivos modificados, nao rastreados e exclusoes intencionais.
- Nao executar git add, commit ou push sem autorizacao.
- Nao executar git reset, clean, checkout ou stash sem autorizacao.
- Nao exibir senhas, tokens ou connection strings.
- Nao executar operacoes destrutivas nos bancos sem autorizacao.
- Diferenciar implementado, testado, comprovado, pendente e planejado.
- Automatizar ao maximo os procedimentos seguros.

## EVIDENCIAS CONFIRMADAS EM 02/12/2026

### PostgreSQL

- PostgreSQL 17 em execucao.
- Banco de desenvolvimento: netoinfo.
- Banco de teste: netoinfo_test.
- Usuario de teste: netoinfo_test_app.
- Credencial de teste protegida por DPAPI.
- Autenticacao do usuario de teste validada.

### Migrations

- Historico EF Core existe em public.__EFMigrationsHistory.
- Migration registrada: 20261130140104_InitialCreate.
- ProductVersion: 10.0.0.
- A migration inicial ja esta registrada.
- Nao reaplicar a migration inicial.
- Correspondencia integral entre migration, snapshot e esquema fisico ainda pendente.

### Autorizacoes

O usuario autorizou aplicar migrations existentes exclusivamente em netoinfo_test.

Essa autorizacao nao permite:

- Apagar ou recriar netoinfo_test.
- Alterar netoinfo.
- Alterar senhas ou roles.
- Executar provisionamento de administrador.
- Executar operacoes destrutivas nao autorizadas.

### Autenticacao

A fabrica de testes existente utiliza TestAuthHandler e substitui a autenticacao real.

Os testes simulados nao comprovam o funcionamento integral de Identity, cookies e PostgreSQL.

O fluxo real de autenticacao ainda precisa ser validado separadamente.

### Seguranca

- Nao executar --provision-admin sem autorizacao expressa.
- Preservar o banco netoinfo integralmente.
- Nao expor a credencial protegida por DPAPI.



<!-- BEGIN NETOINFO-CHECKPOINT-20261202 -->
## Checkpoint de continuidade - 02/12/2026

### Estado documental
- Auditoria automatizada de qualidade documental executada.
- Resultado informado: 32 verificacoes aprovadas, 0 falhas.
- Relatorio: C:\Users\FAANK VIEIRA\AppData\Local\NetoInfo\security-audits\project-context-quality-20261202-185257.txt
- Arquivo central de continuidade: docs/PROJECT-CONTEXT.md.
- Guia de transferencia entre conversas/contas: docs/CONTINUITY-HANDOFF.md.

### Banco de dados
- Banco de desenvolvimento: netoinfo. Deve permanecer integralmente preservado.
- Banco isolado de testes: netoinfo_test.
- Usuario de teste: netoinfo_test_app.
- Migration registrada no historico: 20261130140104_InitialCreate.
- Versao EF Core registrada: 10.0.0.
- Autorizacao anterior permite aplicar migrations existentes exclusivamente em netoinfo_test, respeitando verificacao previa e backup.
- Nenhuma migration foi executada nesta etapa.
- Relatorio existente: C:\Users\FAANK VIEIRA\AppData\Local\NetoInfo\security-audits\migration-source-audit-20261202-184228.txt. Analise de conteudo e reconciliacao com o esquema fisico ainda pendentes.

### Seguranca
- Credencial de teste protegida por DPAPI no perfil Windows local.
- Nao copiar senha, connection string ou arquivo DPAPI para GitHub.
- Nao executar provisionamento de administrador sem autorizacao explicita.
- API nao deve executar shell arbitrario.

### Git e publicacao
- Branch observada nesta execucao: develop
- HEAD observado nesta execucao: c2c1b5bc0bbde25e13a458c0757822176d0ee2bb
- Remote origin: https://github.com/vieira2007god7/NetoInfo-Platform.git
- Esta etapa nao executa git add, commit ou push.
- Arquivos modificados, novos e excluidos devem ser revisados antes da publicacao.

### Resultado da auditoria documental
- 32 verificacoes aprovadas.
- 0 falhas.
- Resultado nao comprova testes reais de autenticacao nem equivalencia integral entre migrations e esquema fisico.

### Proxima prioridade tecnica
1. Analisar migration-source-audit-20261202-184228.txt.
2. Comparar Migration, Designer, ModelSnapshot e esquema real de netoinfo_test.
3. Fazer backup verificavel de netoinfo_test antes de qualquer migration futura.
4. Implementar e executar testes de integracao reais de Identity, cookie, CSRF, revogacao e AdminOnly.
5. Atualizar este checkpoint depois de cada marco tecnico relevante.
<!-- END NETOINFO-CHECKPOINT-20261202 -->

<!-- BEGIN AUTO-GENERATED PROJECT SNAPSHOT -->

## SNAPSHOT AUTOMATIZADO

- Gerado em: 2026-12-02 19:12:29
- Repositorio: C:\NetoInfo_Plataforma_Fundacao_v0.1.0\NetoInfo_Plataforma
- Branch: develop
- HEAD: c2c1b5bc0bbde25e13a458c0757822176d0ee2bb
- Arquivos inventariados: 91
- Projetos e manifestos: 5
- Arquivos de migration: 3

### REMOTES
```text
origin	https://github.com/vieira2007god7/NetoInfo-Platform.git (fetch)
origin	https://github.com/vieira2007god7/NetoInfo-Platform.git (push)
```

### GIT STATUS
```text
## develop...origin/develop
 M apps/mobile/package-lock.json
 M apps/mobile/package.json
 M docs/DEVELOPMENT-LOG.md
 M docs/NEXT-STEPS.md
 M docs/PROJECT-STATUS.md
 D powershell.exe
 M services/api/NetoInfo.Api/Program.cs
?? docs/AI-OPERATING-DIRECTIVES.md
?? docs/CONTINUITY-HANDOFF.md
?? docs/PROJECT-CONTEXT.md
?? scripts/quality/Invoke-NetoInfoSessionAudit.ps1
?? services/api/NetoInfo.Api/Security/
?? tests/NetoInfo.Api.UnitTests/ActiveUserCookieValidationTests.cs
```

### COMMITS RECENTES
```text
c2c1b5b|2026-12-01|chore: save project state before pause
19f560c|2026-11-30|fix(api): include EF Core data files in CI
9d09aed|2026-11-30|feat(api): implement initial admin-secured API foundation
3c34045|2026-11-29|ci: update GitHub Actions for Node 24
94df4cd|2026-11-29|ci: strengthen web and mobile validation
71519b2|2026-11-29|fix(agent): reject unexpected command arguments
0b638b9|2026-11-29|fix(mobile): align Expo SDK 58 dependencies
df456a4|2026-11-28|chore(web): add lockfile and ignore TypeScript build artifacts
```

### PROJETOS E MANIFESTOS
- agents\windows\NetoInfo.Agent\NetoInfo.Agent.csproj
- apps\mobile\package.json
- apps\web\package.json
- services\api\NetoInfo.Api\NetoInfo.Api.csproj
- tests\NetoInfo.Api.UnitTests\NetoInfo.Api.UnitTests.csproj

### MIGRATIONS E HASHES SHA256
- services\api\NetoInfo.Api\Data\Migrations\20261130140104_InitialCreate.cs | 21604 bytes | SHA256 8BD11DD586F1F672B9DE36C3E00DA24EEC1AAC77046B39B3038089D324CD2EC4
- services\api\NetoInfo.Api\Data\Migrations\20261130140104_InitialCreate.Designer.cs | 22759 bytes | SHA256 BBE072FF7E9AD3D1A58FF88C62C4DCD52807C397BDB5EB781424DE7585009AF2
- services\api\NetoInfo.Api\Data\Migrations\AppDbContextModelSnapshot.cs | 22658 bytes | SHA256 D27F36E03A710CCACF840126945433445E44706A41DA2A35108DC24A43E61D7C

### RELATORIOS LOCAIS DISPONIVEIS
- project-context-audit-20261202-185007.txt | 2026-12-02 18:50:14 | 2038 bytes | SHA256 545943D70607714E4FD3B9482C7ADB59249B4B3D13B5FC887794A79E602F2FB1
- migration-source-audit-20261202-184228.txt | 2026-12-02 18:42:28 | 68561 bytes | SHA256 2FAC4AE9FC393D5E34E0B93EF4A40B9EBC1D06AB34AED8B845992FF75DDFA463
- identity-appuser-discovery.txt | 2026-12-02 18:25:17 | 1447 bytes | SHA256 A2AA05F3AB1283EC18D1927503928AD07DED1D0603800331E6ECCD5B8CB932D2
- identity-integration-source-20261202-182442.txt | 2026-12-02 18:24:43 | 52150 bytes | SHA256 537C2A2FF1FA0D9E7982BB15FDB7CDEFA21EE475348B5D58FC5F5A343EF142D2
- integration-readiness-20261202-181153.txt | 2026-12-02 18:11:54 | 68943 bytes | SHA256 D9B7866B6871B7872785BBC0725B8F51FA71CA0D6597F34D87D2839E1C8AF210
- session-test-readiness.txt | 2026-12-02 13:46:27 | 6040 bytes | SHA256 A46379276C3298921FB20BD6EED83012FA40445DFBAE93ED666E00DC45C9AE7E

### DOCUMENTACAO OPERACIONAL
### AI-OPERATING-DIRECTIVES.md
# NetoInfo — Diretrizes Operacionais para Desenvolvimento com IA

Versão: 1.0
Data: 02/12/2026
Projeto: NetoInfo Plataforma

## 1. Regra obrigatória de entrega de comandos

- Sempre fornecer comandos e scripts COMPLETOS.
- Nunca solicitar edição manual de linhas ou fragmentos.
- Nunca mandar substituir somente partes de um código.
- Entregar um bloco integral, pronto para copiar e executar.
- Preferir automação máxima e execução não interativa.
- Usar PowerShell 5.1 quando compatível.
- Usar npm.cmd, nunca npm.
- Não alegar execução sem evidência produzida pelo ambiente.

## 2. Segurança operacional

- Fazer backup antes de modificar arquivos existentes.
- Verificar pré-condições antes de executar alterações.
- Implementar tratamento de erros e interrupção segura.
- Não exibir senhas, tokens ou connection strings.
- Não gravar credenciais em arquivos de texto simples.
- Não modificar .env, credenciais ou segredos sem autorização.
- Não executar migrations ou operações destrutivas em bancos sem autorização.
- Preservar integralmente o banco netoinfo.
- Manter testes isolados do ambiente de desenvolvimento.
- Nunca executar comandos arbitrários de shell pela API ou Agent.

## 3. Git e preservação do trabalho

- Não executar git reset, clean, checkout ou stash sem autorização.
- Não executar git add, commit ou push sem autorização explícita.
- Preservar alterações locais e arquivos não rastreados.
- Preservar exclusões intencionais.
- Não presumir que o repositório remoto contém todo o trabalho local.
- Verificar branch, HEAD e status antes de operações Git.

## 4. Método de desenvolvimento

Para cada etapa:

1. Consultar as diretrizes e o estado conhecido.
2. Identificar objetivo e dependências.
3. Verificar pré-condições sem repetir inspeções concluídas.
4. Criar backup quando houver alteração de arquivos.
5. Implementar com automação máxima.
6. Executar testes pertinentes.
7. Validar resultados e efeitos colaterais.
8. Registrar pendências e riscos.
9. Atualizar documentação de estado quando aplicável.

## 5. Comunicação

- Português brasileiro.
- Linguagem técnica, direta e objetiva.
- Não utilizar frases de apoio ou elogios desnecessários.
- Não repetir informações já comprovadas.
- Separar claramente implementado, testado, pendente e planejado.
- Informar nível de incerteza quando faltarem evidências.
- Apresentar um próximo comando completo por etapa.
- Não solicitar ao usuário tarefas que possam ser automatizadas com segurança.

## 6. Documentação obrigatória do projeto

Atualizar quando houver mudança relevante:

- docs/PROJECT-STATUS.md
- docs/DEVELOPMENT-LOG.md
- docs/NEXT-STEPS.md

Este documento é a referência operacional para assistentes de IA que
trabalhem neste repositório.

## 7. Arquitetura e prioridades

- API: ASP.NET Core / .NET 10.
- Banco: PostgreSQL 17 / EF Core / Npgsql.
- Web: React / TypeScript / Vite.
- Mobile: React Native / Expo.
- Agent: C# / .NET 10.
- Prioridade estratégica: diagnósticos Windows.
- Segurança, isolamento, testes e integração são requisitos de produção.
- Proibida execução arbitrária de comandos via API/Agent.

## 8. Estado conhecido em 02/12/2026

- Branch: develop.
- PostgreSQL 17.12 operacional.
- Banco de desenvolvimento: netoinfo.
- Proprietário: netoinfo_app.
- Banco de testes netoinfo_test: criado; proprietário netoinfo_test_app.
- Role netoinfo_test_app: criada com LOGIN e privilégios restritos.
- Docker não encontrado no ambiente.
- Testes HTTP com Identity e cookies reais ainda pendentes.
- Credencial de teste: protegida por DPAPI no perfil Windows do usuário; autenticação validada.
- Não executar novamente provisionamento sem verificar o estado atual.

## 9. Regra de continuidade

Antes de cada nova etapa, consultar este arquivo, o estado Git,
os documentos de status e os relatórios existentes.

Ao preparar pacotes de continuidade, incluir este documento.

Nunca considerar uma tarefa concluída sem evidência verificável.

### PROJECT-STATUS.md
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

<!-- BEGIN NETOINFO-CHECKPOINT-20261202 -->
## Checkpoint de continuidade - 02/12/2026

### Estado documental
- Auditoria automatizada de qualidade documental executada.
- Resultado informado: 32 verificacoes aprovadas, 0 falhas.
- Relatorio: C:\Users\FAANK VIEIRA\AppData\Local\NetoInfo\security-audits\project-context-quality-20261202-185257.txt
- Arquivo central de continuidade: docs/PROJECT-CONTEXT.md.
- Guia de transferencia entre conversas/contas: docs/CONTINUITY-HANDOFF.md.

### Banco de dados
- Banco de desenvolvimento: netoinfo. Deve permanecer integralmente preservado.
- Banco isolado de testes: netoinfo_test.
- Usuario de teste: netoinfo_test_app.
- Migration registrada no historico: 20261130140104_InitialCreate.
- Versao EF Core registrada: 10.0.0.
- Autorizacao anterior permite aplicar migrations existentes exclusivamente em netoinfo_test, respeitando verificacao previa e backup.
- Nenhuma migration foi executada nesta etapa.
- Relatorio existente: C:\Users\FAANK VIEIRA\AppData\Local\NetoInfo\security-audits\migration-source-audit-20261202-184228.txt. Analise de conteudo e reconciliacao com o esquema fisico ainda pendentes.

### Seguranca
- Credencial de teste protegida por DPAPI no perfil Windows local.
- Nao copiar senha, connection string ou arquivo DPAPI para GitHub.
- Nao executar provisionamento de administrador sem autorizacao explicita.
- API nao deve executar shell arbitrario.

### Git e publicacao
- Branch observada nesta execucao: develop
- HEAD observado nesta execucao: c2c1b5bc0bbde25e13a458c0757822176d0ee2bb
- Remote origin: https://github.com/vieira2007god7/NetoInfo-Platform.git
- Esta etapa nao executa git add, commit ou push.
- Arquivos modificados, novos e excluidos devem ser revisados antes da publicacao.

### Resultado da auditoria documental
- 32 verificacoes aprovadas.
- 0 falhas.
- Resultado nao comprova testes reais de autenticacao nem equivalencia integral entre migrations e esquema fisico.

### Proxima prioridade tecnica
1. Analisar migration-source-audit-20261202-184228.txt.
2. Comparar Migration, Designer, ModelSnapshot e esquema real de netoinfo_test.
3. Fazer backup verificavel de netoinfo_test antes de qualquer migration futura.
4. Implementar e executar testes de integracao reais de Identity, cookie, CSRF, revogacao e AdminOnly.
5. Atualizar este checkpoint depois de cada marco tecnico relevante.
<!-- END NETOINFO-CHECKPOINT-20261202 -->


### DEVELOPMENT-LOG.md
# HISTORICO DE DESENVOLVIMENTO - NETOINFO

## 29/11/2026
- Estrutura inicial do monorepo e componentes Web, Mobile e API.
- Documentacao inicial de arquitetura, produto, seguranca e operacoes.

## 30/11/2026
- Evolucao da API ASP.NET Core .NET 10.
- Integracao com Entity Framework Core e PostgreSQL. Migration existente InitialCreate conferida; nenhuma migration ou banco foi alterado nesta etapa.
- Criacao de entidades, contratos, validacoes e regras de ordens de servico.
- Implementacao de endpoints e protecao antiforgery.
- Migration inicial encontrada em Data/Migrations.
- Politica AdminOnly aplicada as rotas operacionais; acesso inicial exclusivo do Administrador.
- Testes automatizados: 40 aprovados, 0 falhas, incluindo testes de autorizacao AdminOnly.
- Build de producao Web React/TypeScript/Vite aprovado em 30/11/2026.
- Build Release da API aprovado em 30/11/2026.

- Documentacao PROJECT-STATUS.md, NEXT-STEPS.md e API-MVP-SETUP.md revisada para refletir os resultados reais e a configuracao Admin.
## REGRAS DE REGISTRO
- Registrar data, arquivos alterados, objetivo e resultado de cada etapa.
- Registrar comandos de build e testes executados e seus resultados.
- Diferenciar implementacao concluida de funcionalidade planejada.
- Nao registrar credenciais, tokens ou dados sensiveis.
- Consultar este historico antes de implementar funcionalidades para evitar duplicidade.

## 01/12/2026
- Ambiente Windows preparado para desenvolvimento local do NetoInfo.
- PostgreSQL 17.12 instalado como servico Windows, com diretorio de dados em G:\NetoInfo\PostgreSQL\data e porta 5432.
- Criados e validados o banco netoinfo e o usuario de aplicacao netoinfo_app. Nenhuma credencial registrada neste historico.
- Migration 20261130140104_InitialCreate aplicada ao banco netoinfo com dotnet ef database update.
- Consulta dotnet ef migrations list confirmou a migration registrada em __EFMigrationsHistory.
- User Secrets do projeto identificados; chave ConnectionStrings:NetoInfo existente. API executada com ASPNETCORE_ENVIRONMENT=Development.
- API .NET 10 iniciada em http://127.0.0.1:5080.
- GET /health retornou status=healthy.
- GET /api/v1/info retornou produto NetoInfo Platform, versao 0.2.0 e etapa mvp-api.
- Build Release do agente Windows aprovado; exportacao Android Expo concluida, sem validacao em dispositivo ou emulador.
- Autenticacao HTTP, CSRF, autorizacao e CRUD integrado ao banco permanecem pendentes de testes funcionais.
- Nenhum commit ou push realizado nesta etapa.

### Correcao do Runner de Qualidade - 01/12/2026
- Arquivo: scripts/quality/Invoke-NetoInfoQuality.ps1.
- Ajustado o gerenciamento do processo executado, com descarte no bloco finally.
- Adicionada limpeza dos arquivos temporarios stdout/stderr ao finalizar cada etapa.
- Corrigido o registro das etapas excluidas pelos parametros SkipAgent, SkipWeb, SkipMobile e SkipGitChecks.
- Sintaxe PowerShell validada apos as alteracoes.
- Execucao Release de verificacao: API Build PASS e API Unit Tests PASS (40/40).
- Windows Agent Build, Web, Mobile e Git Diff Check registrados como SKIPPED por solicitacao dos parametros.
- Relatorios Markdown e JSON conferidos: 2 aprovados, 0 falhas e 4 ignorados.
- SHA256 final do Runner: 40265DF038D574057BAFD989F028725A8BD0C44C472C1926520BA3034940049E.
- Nenhum commit ou push realizado.
### Validacao integral do Runner - 01/12/2026
- Executado scripts/quality/Invoke-NetoInfoQuality.ps1 -Configuration Release, sem parametros Skip.
- API Build: PASS.
- API Unit Tests: PASS.
- Windows Agent Build: PASS.
- Web npm ci e Web Production Build: PASS.
- Mobile npm ci, TypeScript, Expo Doctor e Expo Export: PASS.
- Git Diff Check: PASS.
- Resultado consolidado: 10 PASS, 0 FAIL e 0 SKIPPED.
- Relatorios Markdown e JSON conferidos, com dez resultados individuais e ExitCode 0.
- Duracao acumulada informada: aproximadamente 76,9 segundos.
- Nenhum commit ou push realizado.

<!-- BEGIN NETOINFO-CHECKPOINT-20261202 -->
## Checkpoint de continuidade - 02/12/2026

### Estado documental
- Auditoria automatizada de qualidade documental executada.
- Resultado informado: 32 verificacoes aprovadas, 0 falhas.
- Relatorio: C:\Users\FAANK VIEIRA\AppData\Local\NetoInfo\security-audits\project-context-quality-20261202-185257.txt
- Arquivo central de continuidade: docs/PROJECT-CONTEXT.md.
- Guia de transferencia entre conversas/contas: docs/CONTINUITY-HANDOFF.md.

### Banco de dados
- Banco de desenvolvimento: netoinfo. Deve permanecer integralmente preservado.
- Banco isolado de testes: netoinfo_test.
- Usuario de teste: netoinfo_test_app.
- Migration registrada no historico: 20261130140104_InitialCreate.
- Versao EF Core registrada: 10.0.0.
- Autorizacao anterior permite aplicar migrations existentes exclusivamente em netoinfo_test, respeitando verificacao previa e backup.
- Nenhuma migration foi executada nesta etapa.
- Relatorio existente: C:\Users\FAANK VIEIRA\AppData\Local\NetoInfo\security-audits\migration-source-audit-20261202-184228.txt. Analise de conteudo e reconciliacao com o esquema fisico ainda pendentes.

### Seguranca
- Credencial de teste protegida por DPAPI no perfil Windows local.
- Nao copiar senha, connection string ou arquivo DPAPI para GitHub.
- Nao executar provisionamento de administrador sem autorizacao explicita.
- API nao deve executar shell arbitrario.

### Git e publicacao
- Branch observada nesta execucao: develop
- HEAD observado nesta execucao: c2c1b5bc0bbde25e13a458c0757822176d0ee2bb
- Remote origin: https://github.com/vieira2007god7/NetoInfo-Platform.git
- Esta etapa nao executa git add, commit ou push.
- Arquivos modificados, novos e excluidos devem ser revisados antes da publicacao.

### Resultado da auditoria documental
- 32 verificacoes aprovadas.
- 0 falhas.
- Resultado nao comprova testes reais de autenticacao nem equivalencia integral entre migrations e esquema fisico.

### Proxima prioridade tecnica
1. Analisar migration-source-audit-20261202-184228.txt.
2. Comparar Migration, Designer, ModelSnapshot e esquema real de netoinfo_test.
3. Fazer backup verificavel de netoinfo_test antes de qualquer migration futura.
4. Implementar e executar testes de integracao reais de Identity, cookie, CSRF, revogacao e AdminOnly.
5. Atualizar este checkpoint depois de cada marco tecnico relevante.
<!-- END NETOINFO-CHECKPOINT-20261202 -->


### NEXT-STEPS.md
# PROXIMAS ETAPAS - NETOINFO

Atualizado em: 01/12/2026

## ESTADO TECNICO CONFIRMADO
- API ASP.NET Core .NET 10 compilada em Release e 40 testes unitarios aprovados em 30/11/2026.
- PostgreSQL 17.12 instalado localmente no Windows, com dados em G:\NetoInfo\PostgreSQL\data.
- Banco netoinfo criado e migration 20261130140104_InitialCreate aplicada e confirmada pelo Entity Framework.
- API iniciada em Development em http://127.0.0.1:5080 usando .NET User Secrets.
- GET /health validado: status healthy.
- GET /api/v1/info validado: NetoInfo Platform, versao 0.2.0, etapa mvp-api.
- Agente Windows: build Release aprovado em 01/12/2026; funcionalidades ainda pendentes.
- Mobile: exportacao Android Expo concluida; teste em dispositivo ou emulador pendente.
- Web: build de producao aprovado em 30/11/2026; dashboard administrativo ainda nao implementado.

## PROXIMA ETAPA TECNICA - VALIDACAO FUNCIONAL DA API
1. Inspecionar endpoints de autenticacao, sessao, CSRF e rotas operacionais.
2. Confirmar configuracao de BootstrapAdmin sem exibir ou registrar segredos.
3. Planejar provisionamento do primeiro administrador; exigir autorizacao explicita antes de executar.
4. Validar login, consulta de sessao, logout e protecao CSRF.
5. Testar autorizacao AdminOnly e respostas para usuario nao autenticado ou sem permissao.
6. Testar CRUD de clientes, equipamentos e ordens de servico com dados controlados e autorizacao previa para gravacoes.
7. Registrar resultados e atualizar a documentacao.

## PROXIMA TAREFA DE PRODUTO - DASHBOARD WEB
1. Inspecionar apps/web/src/App.tsx, styles.css, main.tsx e package.json.
2. Identificar componentes, identidade visual e funcionalidades existentes.
3. Preservar a landing page institucional e seus backups.
4. Definir navegacao entre landing page e painel administrativo.
5. Implementar dashboard responsivo para Diagnostico, Clientes, Equipamentos e Ordens de Servico.
6. Criar estados de carregamento, vazio, erro e permissao sem dados ficticios.
7. Integrar a API somente depois da validacao de autenticacao e CSRF.
8. Executar npm.cmd --prefix .\apps\web run build.

## ORDEM DE PRIORIDADE
- Primeiro: concluir validacao funcional e seguranca da API.
- Em seguida: dashboard Web integrado.
- Depois: agente Windows e diagnosticos locais.
- Prosseguir com inventario, manutencao assistida, drivers e gestao comercial.
- Mobile e producao avancam conforme as dependencias do roadmap.

## REGRAS DE EXECUCAO
- Um comando PowerShell por vez, sempre com Set-Location absoluto.
- Usar npm.cmd, nunca npm.
- Aguardar o resultado antes do proximo comando.
- Fazer backup antes de modificar arquivos existentes.
- Nao descartar alteracoes Git nem apagar backups.
- Nao alterar banco, migrations, .env ou segredos sem autorizacao explicita.
- Exigir autorizacao antes de provisionar administrador ou executar gravacoes funcionais.
- Nao exibir senhas, tokens ou connection strings.
- Distinguir itens implementados, testados e planejados.
- Atualizar PROJECT-STATUS.md, DEVELOPMENT-LOG.md e NEXT-STEPS.md ao concluir cada etapa.

## DECISOES DO PRODUTO
- Modelo comercial integrado com modulos independentes.
- Prioridade estrategica em diagnosticos Windows 10/11.
- Dedicacao planejada: aproximadamente 3 horas por dia.
- Web React, Mobile React Native/Expo, API .NET 10, PostgreSQL e agente Windows C#.
- Diagnostico local offline e sincronizacao segura.
- Sem execucao arbitraria de comandos shell ou scripts via API/agente.

## CONTINUIDADE ENTRE CONTAS
O repositorio e a fonte oficial da verdade. Antes de retomar, ler README.md, este documento, PROJECT-STATUS.md, DEVELOPMENT-LOG.md, ROADMAP.md e documentos relevantes de arquitetura, seguranca e operacoes. Conferir o estado real do codigo, ambiente e Git antes de executar alteracoes.

## VALIDACAO DO RUNNER DE QUALIDADE
- Correcao do descarte de processos e limpeza de arquivos temporarios implementada.
- Parametros de exclusao agora aparecem explicitamente como SKIPPED nos relatorios.
- Execucao parcial Release validada: 2 PASS, 0 FAIL e 4 SKIPPED.
- Relatorios Markdown e JSON conferidos.
- Proxima verificacao: executar o Runner sem parametros Skip para validar as etapas disponiveis de API, Agent, Web, Mobile e Git.
- Depois, retomar a validacao funcional e de seguranca da API, conforme a prioridade tecnica acima.
## RESULTADO DA VALIDACAO INTEGRAL - 01/12/2026
- Runner Release integral aprovado: 10 PASS, 0 FAIL e 0 SKIPPED.
- API, Windows Agent, Web, Mobile e Git Diff Check aprovados.
- Relatorios individuais conferidos em Markdown e JSON.
- Proxima prioridade: inspecao dos endpoints de autenticacao, sessao, antiforgery/CSRF e autorizacao AdminOnly.
- Builds aprovados nao substituem testes funcionais de seguranca nem autorizam gravacoes no banco.

<!-- BEGIN NETOINFO-CHECKPOINT-20261202 -->
## Checkpoint de continuidade - 02/12/2026

### Estado documental
- Auditoria automatizada de qualidade documental executada.
- Resultado informado: 32 verificacoes aprovadas, 0 falhas.
- Relatorio: C:\Users\FAANK VIEIRA\AppData\Local\NetoInfo\security-audits\project-context-quality-20261202-185257.txt
- Arquivo central de continuidade: docs/PROJECT-CONTEXT.md.
- Guia de transferencia entre conversas/contas: docs/CONTINUITY-HANDOFF.md.

### Banco de dados
- Banco de desenvolvimento: netoinfo. Deve permanecer integralmente preservado.
- Banco isolado de testes: netoinfo_test.
- Usuario de teste: netoinfo_test_app.
- Migration registrada no historico: 20261130140104_InitialCreate.
- Versao EF Core registrada: 10.0.0.
- Autorizacao anterior permite aplicar migrations existentes exclusivamente em netoinfo_test, respeitando verificacao previa e backup.
- Nenhuma migration foi executada nesta etapa.
- Relatorio existente: C:\Users\FAANK VIEIRA\AppData\Local\NetoInfo\security-audits\migration-source-audit-20261202-184228.txt. Analise de conteudo e reconciliacao com o esquema fisico ainda pendentes.

### Seguranca
- Credencial de teste protegida por DPAPI no perfil Windows local.
- Nao copiar senha, connection string ou arquivo DPAPI para GitHub.
- Nao executar provisionamento de administrador sem autorizacao explicita.
- API nao deve executar shell arbitrario.

### Git e publicacao
- Branch observada nesta execucao: develop
- HEAD observado nesta execucao: c2c1b5bc0bbde25e13a458c0757822176d0ee2bb
- Remote origin: https://github.com/vieira2007god7/NetoInfo-Platform.git
- Esta etapa nao executa git add, commit ou push.
- Arquivos modificados, novos e excluidos devem ser revisados antes da publicacao.

### Resultado da auditoria documental
- 32 verificacoes aprovadas.
- 0 falhas.
- Resultado nao comprova testes reais de autenticacao nem equivalencia integral entre migrations e esquema fisico.

### Proxima prioridade tecnica
1. Analisar migration-source-audit-20261202-184228.txt.
2. Comparar Migration, Designer, ModelSnapshot e esquema real de netoinfo_test.
3. Fazer backup verificavel de netoinfo_test antes de qualquer migration futura.
4. Implementar e executar testes de integracao reais de Identity, cookie, CSRF, revogacao e AdminOnly.
5. Atualizar este checkpoint depois de cada marco tecnico relevante.
<!-- END NETOINFO-CHECKPOINT-20261202 -->


### PROXIMA ETAPA TECNICA

1. Consultar o relatorio migration-source-audit mais recente.
2. Comparar migration, snapshot e esquema fisico de netoinfo_test.
3. Nao repetir a consulta do historico EF Core: migration inicial ja confirmada.
4. Antes de futuras migrations, fazer backup verificavel do banco de teste.
5. Preservar integralmente netoinfo.

<!-- END AUTO-GENERATED PROJECT SNAPSHOT -->
