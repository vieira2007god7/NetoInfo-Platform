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