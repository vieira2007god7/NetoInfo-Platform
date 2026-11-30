# PROXIMAS ETAPAS - NETOINFO

## ESTADO DA DOCUMENTACAO
- [x] PROJECT-STATUS.md criado.
- [x] DEVELOPMENT-LOG.md criado.
- [x] NEXT-STEPS.md criado.
- [x] Instrucao de continuidade entre contas atualizada.
- [x] Estrutura de documentacao conferida.
- [x] ROADMAP.md atualizado e conferido.

## ESTADO TECNICO REGISTRADO
- API ASP.NET Core .NET 10 com EF Core, PostgreSQL, Identity, contratos, entidades, validacoes e endpoints. Build Release aprovado em 30/11/2026. Rotas operacionais restritas a Administrador pela politica AdminOnly.
- Migration inicial encontrada; nao executar ou alterar sem autorizacao.
- Ultima suite validada em 30/11/2026: 40 testes aprovados, 0 falhas.
- Web React 19, TypeScript e Vite; build de producao aprovado em 30/11/2026.
- Mobile React Native/Expo com estrutura e interface inicial; validacao pendente.
- Agente Windows C# previsto na arquitetura; funcionalidades ainda precisam ser implementadas e validadas.

## PROXIMA TAREFA OFICIAL - DASHBOARD WEB
1. Inspecionar apps/web/src/App.tsx, styles.css, main.tsx e package.json.
2. Identificar componentes, identidade visual e funcionalidades ja existentes.
3. Preservar a landing page institucional atual e seu backup.
4. Definir a estrategia de navegacao entre landing page e painel administrativo.
5. Implementar o dashboard responsivo com navegacao para Diagnostico, Clientes, Equipamentos e Ordens de Servico.
6. Criar estados de carregamento, vazio e erro sem apresentar dados ficticios como reais.
7. Integrar com a API somente apos revisar endpoints, autenticacao e protecao CSRF.
8. Executar npm.cmd --prefix .\\apps\\web run build e corrigir eventuais erros.
9. Atualizar a documentacao de continuidade com os resultados reais.

## ORDEM DE PRIORIDADE
- Primeiro: concluir dashboard Web e sua navegacao inicial.
- Em paralelo, manter a API validada e segura.
- Depois: avancar para o agente e diagnosticos locais Windows.
- Em seguida: inventario, manutencao assistida, drivers e gestao comercial integrada.
- Mobile e producao avancam conforme as dependencias do roadmap.

## REGRAS DE EXECUCAO
- Um comando PowerShell por vez, preferencialmente em uma linha.
- Incluir Set-Location com caminho absoluto em cada comando.
- Usar npm.cmd, nunca npm.
- Aguardar o resultado de cada comando.
- Se aparecer >>, cancelar com Ctrl+C.
- Fazer backup antes de modificar arquivos existentes.
- Nao descartar alteracoes Git nem apagar backups.
- Nao alterar banco, migrations, .env ou segredos sem autorizacao.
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
O repositorio e a fonte oficial da verdade. Antes de retomar, ler README.md, este documento, PROJECT-STATUS.md, DEVELOPMENT-LOG.md, ROADMAP.md e os documentos relevantes de arquitetura, seguranca e operacoes. Conferir o estado real do codigo e do Git antes de executar qualquer alteracao.
