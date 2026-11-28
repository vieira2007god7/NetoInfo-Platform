# Roadmap

## P0 — Fundação
- [x] Monorepo inicial, API, web, mobile e agente.
- [x] PostgreSQL local via Docker Compose.
- [x] CI inicial e documentação de segurança.
- [ ] Confirmar logo, paleta, fontes e imagens oficiais.
- [ ] Criar repositório GitHub e proteger `main`.
- [ ] Validar builds em ambiente Windows e Expo.

## P1 — Inventário e cadastros
- [ ] API com PostgreSQL e migrations.
- [ ] Autenticação, perfis e permissões.
- [ ] Clientes, equipamentos e componentes.
- [ ] Inventário local Windows e relatórios JSON/PDF.

## P2 — Bancada
- [ ] CPU, motherboard, RAM, GPU, discos, SMART, sensores e sistema.
- [ ] Testes com timeout/cancelamento e estados Aprovado/Reprovado/Inconclusivo/Não executado.
- [ ] Histórico antes/depois.

## P3 — Manutenção assistida
- [ ] Catálogo de tarefas com nível de risco.
- [ ] Dry-run, confirmação local e rollback documentado.
- [ ] Limpeza conservadora; logs, dumps, backups e ETL não são lixo automático.

## P4 — Drivers e atualizações
- [ ] Identificação e comparação de versões.
- [ ] Fontes OEM/Microsoft/fabricantes.
- [ ] Backup apenas de drivers efetivamente substituídos, mediante consentimento.
- [ ] Atualização sem `--force` indiscriminado.

## P5 — Gestão comercial
- [ ] Ordens de serviço, orçamento e estoque.
- [ ] Avaliação de usados com faixa, data e estado.
- [ ] Gerador de anúncios baseado somente em dados confirmados.
- [ ] Integrações externas somente por APIs oficiais e termos aplicáveis.

## P6 — Mobile
- [ ] Login, sincronização, clientes, ordens, fotos consentidas e notificações.
- [ ] APK/AAB e build iOS/TestFlight.

## P7 — Produção
- [ ] Pentest, backups/restauração, observabilidade e assinatura de binários.
- [ ] Atualização gradual e rollback.
- [ ] Homologação Windows 10 22H2 e versões suportadas do Windows 11.
