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

<!-- BEGIN NETOINFO-HANDOFF-20261206 -->
## CHECKPOINT VIGENTE DE RETOMADA - 06/12/2026

### Fonte oficial
- Repositório: https://github.com/vieira2007god7/NetoInfo-Platform
- Branch: develop.
- HEAD confirmado: 8d398bf93327ba165b954df55a92b3c105d65b09.
- Última verificação: árvore limpa e HEAD local igual a origin/develop.
- Commit: fix(tests): serialize shared PostgreSQL integration fixture.
- CI global: Sucesso.
- Actions: https://github.com/vieira2007god7/NetoInfo-Platform/actions/runs/47672300471.

### Arquitetura
- API: ASP.NET Core .NET 10.
- ORM: Entity Framework Core 10.
- Banco: PostgreSQL 17.
- Web: React/TypeScript/Vite.
- Mobile: React Native/Expo.
- Agent: C#/.NET 10.
- Produto modular com prioridade em diagnósticos Windows, inventário, manutenção e gestão de serviços.

### Correção técnica mais recente
Duas classes xUnit que compartilhavam a mesma factory PostgreSQL passaram a utilizar uma collection compartilhada, eliminando a inicialização concorrente da factory e das migrations.

Arquivos:
- tests/NetoInfo.Api.UnitTests/SecurityIntegrationTests.cs
- tests/NetoInfo.Api.UnitTests/BusinessEndpointsIntegrationTests.cs

Resultado local:
- 49/49 testes aprovados.
- Build Release aprovado.
- CI global aprovado após publicação.

### Bancos e segurança
- netoinfo é o banco de desenvolvimento e nunca deve ser usado pelos testes.
- netoinfo_test é o banco isolado de testes.
- Role de testes conhecida: netoinfo_test_app.
- A configuração de conexão pode depender de variável local NETOINFO_TEST_CONNECTION e credencial protegida por DPAPI.
- Não transportar DPAPI, senhas, tokens ou connection strings entre contas.
- Em outra máquina, configurar uma credencial própria e segura para netoinfo_test.
- Antes de testes com PostgreSQL, validar banco, host, porta e usuário efetivos.
- Nunca exibir a connection string ou senha.
- Não executar migrations ou operações destrutivas sem autorização específica.
- Não executar provisionamento de administrador sem autorização.

### Documentos obrigatórios para nova sessão
Ler nesta ordem:
1. docs/AI-OPERATING-DIRECTIVES.md
2. docs/PROJECT-CONTEXT.md
3. docs/PROJECT-STATUS.md
4. docs/DEVELOPMENT-LOG.md
5. docs/NEXT-STEPS.md
6. docs/TEST-STRATEGY.md
7. docs/ENVIRONMENT.md
8. docs/ROADMAP.md

Consultar também docs/architecture, docs/security e docs/operations quando a tarefa exigir.

### Procedimento inicial em outra conta ou máquina
1. Clonar o repositório ou abrir a cópia existente.
2. Executar git fetch origin.
3. Conferir branch, HEAD, git status e divergência com origin/develop.
4. Não sobrescrever alterações locais.
5. Ler os documentos obrigatórios acima.
6. Verificar ferramentas instaladas e versões reais do ambiente.
7. Configurar segredos localmente, sem enviá-los ao chat ou Git.
8. Antes de testes PostgreSQL, confirmar que a conexão aponta exclusivamente para netoinfo_test.
9. Executar somente a validação pertinente à próxima tarefa.
10. Atualizar documentação após o marco concluído.

### Próxima tarefa recomendada
Auditar a cobertura funcional de WorkOrders e Equipment em API, Web e Mobile. Identificar o que já existe, listar lacunas reais e propor uma entrega vertical antes de alterar código.

### Regras Git
- Não executar reset, clean, checkout ou stash sem autorização.
- Não executar add, commit ou push sem autorização explícita na conversa atual.
- Fazer backup antes de modificar documentos existentes.
- Não afirmar testes ou publicação sem evidências da execução.

### Instrução para iniciar uma nova conversa
"Retome o projeto NetoInfo usando o repositório oficial e o checkpoint vigente de docs/CONTINUITY-HANDOFF.md. Leia as diretrizes operacionais e os documentos de estado. Valide branch, HEAD, sincronização e alterações locais antes de agir. Continue pela próxima tarefa recomendada, sem repetir auditorias concluídas, sem tocar no banco netoinfo e sem expor segredos. Execute uma etapa por vez e forneça comandos PowerShell completos."

### Evidência e limitações
Este checkpoint foi preparado com base no estado Git, histórico e resultados apresentados em 06/12/2026. Deve ser revalidado ao iniciar outra sessão. A aprovação global de CI não significa que todos os logs individuais foram inspecionados.
<!-- END NETOINFO-HANDOFF-20261206 -->
