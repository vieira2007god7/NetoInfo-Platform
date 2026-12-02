# NETOINFO - CONTINUITY HANDOFF

Data do checkpoint: 02/12/2026
Repositorio: C:\NetoInfo_Plataforma_Fundacao_v0.1.0\NetoInfo_Plataforma
Branch observada: develop
HEAD observado: c2c1b5bc0bbde25e13a458c0757822176d0ee2bb
Remote origin: https://github.com/vieira2007god7/NetoInfo-Platform.git

## 1. Objetivo do projeto

Plataforma NetoInfo com API ASP.NET Core/.NET 10, Entity Framework Core, PostgreSQL 17, Web React 19/TypeScript/Vite, Mobile React Native/Expo e Agent C#/.NET 10.

Prioridade estrategica: diagnosticos Windows.

## 2. Regras obrigatorias de continuidade

- Ler docs/AI-OPERATING-DIRECTIVES.md antes de iniciar qualquer etapa.
- Ler docs/PROJECT-CONTEXT.md para o estado consolidado.
- Ler docs/PROJECT-STATUS.md, docs/DEVELOPMENT-LOG.md e docs/NEXT-STEPS.md.
- Nao presumir que o historico de outra conversa esta completo.
- Usar scripts PowerShell compativeis com Windows PowerShell 5.1.
- Preferir comandos completos e automatizados.
- Fazer backup antes de alterar arquivos existentes.
- Preservar arquivos modificados, nao rastreados e exclusoes intencionais.
- Nao usar git reset, clean, checkout ou stash sem autorizacao explicita.
- Nao executar git add, commit ou push sem autorizacao explicita na conversa atual.
- Nao expor credenciais, tokens, senhas ou connection strings.
- Nao executar migrations ou operacoes destrutivas sem autorizacao.
- Preservar integralmente o banco netoinfo.
- Nao executar --provision-admin sem autorizacao especifica.
- Nao afirmar que algo foi testado ou publicado sem evidencia.

## 3. Estado conhecido do PostgreSQL

PostgreSQL 17.12.
Servico Windows: postgresql-x64-17.
Porta: 5432.
Diretorio de dados: G:\NetoInfo\PostgreSQL\data.
Binarios: C:\Program Files\PostgreSQL\17\bin.

Banco de desenvolvimento: netoinfo.
Owner: netoinfo_app.
Este banco deve ser preservado integralmente.

Banco de testes: netoinfo_test.
Usuario: netoinfo_test_app.
A conexao com o usuario de teste foi validada.
A credencial de teste esta protegida localmente por DPAPI.
Nao copiar o arquivo DPAPI para o repositorio ou GitHub.

Historico EF Core consultado:
MigrationId: 20261130140104_InitialCreate
ProductVersion: 10.0.0

Tabelas observadas em netoinfo_test:
AspNetRoleClaims, AspNetRoles, AspNetUserClaims, AspNetUserLogins,
AspNetUserRoles, AspNetUserTokens, AspNetUsers, Clients, Equipment,
WorkOrderItems, WorkOrderStatusHistory, WorkOrders e __EFMigrationsHistory.

Autorizacao concedida anteriormente: aplicar migrations existentes exclusivamente em netoinfo_test. Isso nao autoriza apagar/recriar banco, alterar netoinfo, provisionar administrador ou executar outras operacoes de escrita nao relacionadas.

## 4. Estado de autenticacao conhecido

AppUser deriva de IdentityUser e possui:
- IsActive
- CreatedAtUtc
- LastLoginAtUtc

A API usa ASP.NET Core Identity, cookie NetoInfo.Auth, antiforgery X-CSRF-TOKEN e policy AdminOnly.

Endpoints conhecidos:
- GET /api/v1/security/csrf
- POST /api/v1/security/login
- POST /api/v1/security/logout
- GET /api/v1/security/me

A validacao do cookie consulta o usuario e rejeita usuarios inativos.

Os testes existentes com TestAuthHandler simulam autenticacao. Eles nao comprovam o fluxo real de Identity, cookie e persistencia no PostgreSQL.

## 5. Auditorias e evidencias

Auditoria de readiness anteriormente recebida e analisada:
integration-readiness-20261202-181153.txt

Relatorio de fonte das migrations:
C:\Users\FAANK VIEIRA\AppData\Local\NetoInfo\security-audits\migration-source-audit-20261202-184228.txt

Auditoria de contexto:
project-context-audit-20261202-185007.txt

Auditoria documental mais recente:
Relatorio: C:\Users\FAANK VIEIRA\AppData\Local\NetoInfo\security-audits\project-context-quality-20261202-185257.txt

Resultado informado pelo usuario:
32 verificacoes aprovadas, 0 falhas.

## 6. Pendencias tecnicas

1. Ler integralmente o relatorio de auditoria das migrations.
2. Confirmar os arquivos Migration, Designer e ModelSnapshot.
3. Comparar o modelo EF Core com o esquema fisico de netoinfo_test.
4. Fazer pg_dump verificavel antes de qualquer migration futura.
5. Criar testes reais de integracao para login, cookie, CSRF, logout, usuario inativo, SecurityStamp e AdminOnly.
6. Validar cookies Secure, HttpOnly e SameSite em HTTPS.
7. Atualizar documentacao apos os marcos.

## 7. Como retomar em outra conta ou conversa

1. Abrir o repositorio NetoInfo.
2. Anexar este arquivo docs/CONTINUITY-HANDOFF.md.
3. Anexar docs/PROJECT-CONTEXT.md.
4. Anexar docs/AI-OPERATING-DIRECTIVES.md.
5. Informar o branch e o resultado atual de git status.
6. Anexar o relatorio migration-source-audit-20261202-184228.txt se ainda nao estiver disponivel na conversa.
7. Solicitar: "Retome o projeto NetoInfo a partir destes documentos. Leia as diretrizes, valide o estado atual e continue pela proxima pendencia sem repetir auditorias ja comprovadas."

## 8. Estado de publicacao

Este checkpoint atualiza a documentacao local.
Nao declara commit ou push concluido.
A publicacao deve ocorrer somente depois da revisao dos arquivos e da verificacao de segredos.