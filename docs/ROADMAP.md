# ROADMAP - NETOINFO PLATAFORMA

## Direcao do produto
- Modelo comercial integrado, com modulos independentes e integraveis.
- Prioridade estrategica: diagnosticos e ferramentas tecnicas para Windows 10/11.
- Dedicacao planejada: aproximadamente 3 horas por dia.
- Arquitetura: Web React, Mobile React Native/Expo, API .NET 10, PostgreSQL e agente Windows C#.

## P0 - Fundacao e validacao
- [x] Monorepo inicial com componentes Web, Mobile e API.
- [x] PostgreSQL local via Docker Compose.
- [x] Documentacao inicial de arquitetura, produto, seguranca e operacoes.
- [x] API .NET 10 com entidades, contratos, validacoes e regras iniciais.
- [x] Migration inicial identificada no projeto.
- [x] Testes automatizados: 40 aprovados, 0 falhas.
- [x] Build Web aprovado em 30/11/2026.
- [x] Build Release da API aprovado em 30/11/2026; 40 testes aprovados.
- [ ] Validar build Mobile e ambiente Expo.
- [ ] Proteger branch main no GitHub.
- [x] Repositorio GitHub criado e branch develop existente.

## P1 - Dashboard Web e gestao basica
- [ ] Criar dashboard administrativo responsivo.
- [ ] Preservar a identidade visual atual do NetoInfo.
- [ ] Criar navegacao para Diagnostico, Clientes, Equipamentos e Ordens de Servico.
- [ ] Definir componentes reutilizaveis de interface.
- [ ] Preparar estados de carregamento, vazio, erro e permissao.
- [ ] Integrar com a API apos conferir contratos, autenticacao e protecao CSRF.
- [ ] Nao apresentar dados ficticios como informacoes reais.

## P2 - Diagnosticos Windows (prioridade principal)
- [ ] Definir arquitetura e contratos do agente Windows em C#.
- [ ] Inventario de hardware e sistema operacional.
- [ ] Diagnosticos de CPU, motherboard, RAM e GPU.
- [ ] Diagnosticos de discos, SMART, sensores e temperaturas quando suportados.
- [ ] Testes com timeout, cancelamento e estados Aprovado/Reprovado/Inconclusivo/Nao executado.
- [ ] Relatorios tecnicos JSON e PDF.
- [ ] Historico de diagnosticos e comparacao antes/depois.
- [ ] Operacao local offline e sincronizacao posterior segura.

## P3 - Inventario e cadastros
- [ ] Revisar migrations e persistencia em ambiente controlado.
- [ ] Validar autenticacao, perfis e permissoes.
- [ ] Clientes, equipamentos e componentes.
- [ ] Vincular equipamentos aos clientes e historicos.
- [ ] Inventario local Windows e sincronizacao com a API.

## P4 - Manutencao assistida
- [ ] Catalogo de tarefas com classificacao de risco.
- [ ] Dry-run, confirmacao local e rollback documentado.
- [ ] Limpeza conservadora e explicacao do impacto.
- [ ] Preservar logs, dumps, backups e ETL; nao classificar como lixo automaticamente.
- [ ] Logs de auditoria e consentimento explicito.

## P5 - Drivers e atualizacoes
- [ ] Identificacao e comparacao de versoes.
- [ ] Fontes OEM, Microsoft e fabricantes.
- [ ] Backup apenas dos drivers efetivamente substituidos, mediante consentimento.
- [ ] Atualizacao controlada, sem --force indiscriminado.

## P6 - Gestao comercial integrada
- [ ] Ordens de servico, orcamentos e estoque.
- [ ] Financeiro e fluxo de caixa.
- [ ] Avaliacao de equipamentos usados com faixa, data e estado.
- [ ] Gerador de anuncios baseado somente em dados confirmados.
- [ ] Integracoes externas somente por APIs oficiais e termos aplicaveis.

## P7 - Mobile
- [ ] Login e integracao segura com API.
- [ ] Clientes, equipamentos e ordens de servico.
- [ ] Fotos com consentimento e controle de acesso.
- [ ] Sincronizacao e notificacoes.
- [ ] APK/AAB e build iOS/TestFlight.

## P8 - Producao e distribuicao
- [ ] Pentest e revisao de seguranca.
- [ ] Backups e testes de restauracao.
- [ ] Observabilidade e auditoria.
- [ ] Assinatura de binarios e atualizacao gradual.
- [ ] Rollback de versoes.
- [ ] Homologacao em Windows 10 22H2 e versoes suportadas do Windows 11.

## Regras transversais
- Operacoes privilegiadas devem exigir consentimento e validacao local.
- API e agente nao devem aceitar scripts arbitrarios ou comandos shell livres.
- Aplicar privilegio minimo, logs e protecao de dados.
- Nao alterar banco ou migrations sem autorizacao.
- Atualizar este roadmap e os documentos de continuidade ao concluir etapas.
