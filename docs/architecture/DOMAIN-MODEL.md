# NetoInfo Platform — Modelo de Domínio e Plano de Entrega

**Versão:** 1.1
**Data:** 29/11/2026
**Escopo:** Single-Tenant — uso interno da NetoInfo

## 1. Objetivo

Definir um domínio consistente para entregar primeiro um fluxo operacional testável, sem criar dependências prematuras nem descartar requisitos importantes da plataforma. A implementação será incremental: o MVP não conterá entidades sem uso imediato, mas respeitará desde o início as regras de integridade, rastreabilidade, segurança e evolução.

## 2. Premissas e decisões

- Uma única instalação da NetoInfo (Single-Tenant).
- Uma única conta inicial com papel de Administrador; sem cadastro público ou múltiplos perfis no MVP.
- API ASP.NET Core .NET 10, PostgreSQL, Web React/TypeScript e agente Windows C#/.NET 10.
- Uma OS pode ser aberta sem equipamento previamente cadastrado.
- O cliente que contrata o serviço pode ser diferente do proprietário do equipamento.
- Proprietário do equipamento é conceito separado do cliente comercial.
- Relatórios emitidos são imutáveis; correções/complementos geram nova versão.
- Diagnóstico deve funcionar localmente/offline; sincronização fica para fase posterior.
- Dados históricos financeiros e técnicos não mudam quando o cadastro de origem é editado.
- Não implementar automação de manutenção, instalação de drivers ou execução remota arbitrária no MVP.

## 3. Estratégia de entrega

### 3.1 MVP — implementar primeiro

Fluxo testável:
1. Administrador autentica.
2. Cadastra, consulta, edita e inativa clientes.
3. Cadastra, consulta, edita e inativa equipamentos.
4. Abre OS vinculada a cliente, com equipamento opcional.
5. Registra problema, avaliação inicial e observações.
6. Adiciona serviços/itens com descrição e preço histórico.
7. Atualiza status respeitando transições válidas.
8. Consulta histórico de alterações.
9. Fecha ou cancela a OS, registrando motivo quando aplicável.
10. Dados permanecem após reiniciar API e PostgreSQL.

**Critério de aceite:** executar o fluxo pela Web, reiniciar os serviços e comprovar que registros e histórico continuam íntegros.

### 3.2 Fases posteriores — não bloquear o MVP

- Agente Windows, inventário automático e diagnóstico.
- Relatórios técnicos e evidências.
- Consentimentos e operações técnicas tipadas.
- Sincronização offline, Outbox, idempotência e resolução de conflitos.
- Estoque, fornecedores, compras, orçamentos e vendas.
- Avaliação de hardware usado e geração de anúncios.
- Aplicativo Mobile.
- Relatórios gerenciais, dashboards avançados e automações.
- Integrações fiscais.

Adiar esses módulos é uma decisão de sequenciamento, não remoção dos requisitos futuros. O MVP deve preservar os invariantes e pontos de extensão definidos aqui.

## 4. Domínios e entidades

### 4.1 Identidade e acesso

**UserAccount — MVP.** Conta administrativa, preferencialmente ASP.NET Core Identity.

Campos conceituais: Id, UserName/Email, PasswordHash, IsActive, CreatedAtUtc, UpdatedAtUtc, LastLoginAtUtc.

Regras:
- Nunca armazenar senha em texto puro.
- Não criar cadastro público.
- Provisionar a primeira conta por procedimento seguro.
- Segredos e chaves ficam fora do Git.
- MFA pode ser exigido antes de exposição externa.

**AgentIdentity — fase posterior.** Identidade própria por instalação/agente, distinta da conta humana. Campos futuros: Id, DeviceId, credencial/chave pública, Status, CreatedAtUtc, LastSeenAtUtc, RevokedAtUtc.

### 4.2 Pessoas e clientes

**Client — MVP.** Pessoa ou empresa que contrata/solicita o atendimento.

Campos mínimos: Id, Name, DocumentType (opcional), DocumentNumber (opcional), Email (opcional), Phone (opcional), Notes (opcional), IsActive, CreatedAtUtc, UpdatedAtUtc.

Regras:
- Nome obrigatório; documento não obrigatório.
- Inativar em vez de excluir quando houver OS relacionada.
- Unicidade de documento somente quando informado, após definir normalização e tratamento de nulos.
- Dados pessoais devem ser minimizados e protegidos conforme finalidade e obrigações legais.

**IntakeContact — MVP.** Pessoa que entrega ou acompanha o equipamento, podendo ser diferente do cliente/proprietário.

Campos: Id, WorkOrderId, Name, Phone (opcional), RelationshipDescription (opcional). Preservar na OS os dados relevantes no momento da entrada.

**Party — fase posterior, se necessária.** Conceito genérico de pessoa física/jurídica para representar clientes, proprietários e fornecedores sem presumir que sejam a mesma pessoa.

### 4.3 Equipamentos

**Equipment — MVP.**

Campos mínimos: Id, Category, Manufacturer (opcional), Model (opcional), SerialNumber (opcional), AssetTag (opcional), Description (opcional), Notes (opcional), IsActive, CreatedAtUtc, UpdatedAtUtc.

Regras:
- Número de série não é obrigatório.
- Vínculo com Client não significa propriedade.
- Não excluir fisicamente equipamento com histórico de atendimento.
- Distinguir dado informado pelo cliente de dado detectado automaticamente.

**EquipmentOwnership — fase posterior.** Relação temporal de propriedade: Id, EquipmentId, OwnerPartyId, ValidFromUtc, ValidToUtc (nulo enquanto vigente), EvidenceNote (opcional). Não sobrescrever o proprietário anterior sem histórico.

### 4.4 Ordens de serviço

**WorkOrder — MVP.**

Campos mínimos:
- Id, Number (identificador legível e único), ClientId, EquipmentId (opcional), IntakeContactId (opcional).
- Status, ProblemDescription, InitialAssessment (opcional), InternalNotes (opcional).
- OpenedAtUtc, UpdatedAtUtc, ClosedAtUtc (opcional), CancellationReason (opcional).
- RowVersion/concurrency token.

Regras:
- ClientId obrigatório; EquipmentId opcional.
- OS não depende de cadastro prévio do equipamento.
- Preservar snapshots dos dados relevantes da entrada.
- Detectar atualizações concorrentes; não usar “última gravação vence” silenciosamente.
- OS concluída/cancelada não retorna ao fluxo ativo por edição comum.

**WorkOrderStatusHistory — MVP.** Campos: Id, WorkOrderId, PreviousStatus, NewStatus, ChangedAtUtc, ChangedByUserId, Reason (opcional).

Toda mudança de status gera histórico na mesma transação da atualização da OS. Histórico não pode ser editado/excluído por operações comuns.

Estados iniciais:
- Open
- AwaitingApproval
- InProgress
- AwaitingParts
- AwaitingPickup
- Completed
- Cancelled

Transições permitidas:
- Open → AwaitingApproval, InProgress, Cancelled
- AwaitingApproval → InProgress, Cancelled
- InProgress → AwaitingParts, AwaitingPickup, Completed, Cancelled
- AwaitingParts → InProgress, Cancelled
- AwaitingPickup → Completed, Cancelled
- Completed e Cancelled são terminais no MVP.

Transição não listada deve ser rejeitada pela API. O frontend não é autoridade para validar estado.

**Service — MVP simplificado.** Catálogo opcional: Id, Name, Description (opcional), DefaultPrice (opcional), IsActive. O MVP pode aceitar descrição livre na OS sem exigir catálogo completo.

**WorkOrderItem — MVP.** Campos: Id, WorkOrderId, ItemType (Service ou Part), DescriptionSnapshot, Quantity, UnitPrice, Discount (zero por padrão), Total, ServiceId (opcional), PartId (opcional/fase estoque).

Regras:
- Snapshot de descrição e preço preserva o contratado na ocasião.
- Alterar catálogo não modifica OS antigas.
- Quantidade maior que zero; valores não negativos, salvo desconto explícito.
- Cálculo no backend com decimal/numeric e precisão definida no banco.

### 4.5 Diagnóstico e relatórios — fase posterior

- **InventorySnapshot:** inventário em determinado instante, com origem, horário, versão do agente e estado da coleta.
- **InventoryComponent:** componente detectado/informado, tipo, fabricante, modelo, identificador, propriedades e origem.
- **DiagnosticSession:** sessão vinculada a OS/equipamento, com início/fim, executor, versão do agente e estado.
- **DiagnosticTestResult:** teste, parâmetros, resultado, unidade, limites de referência quando aplicáveis, timestamp e origem.
- **DiagnosticReport:** identidade lógica do relatório.
- **DiagnosticReportVersion:** versão imutável: Id, DiagnosticReportId, VersionNumber, ContentReference, ContentHashSha256, IssuedAtUtc, IssuedByUserId, Metadata.

Regras dos relatórios:
- Não sobrescrever versão emitida; correção/complemento cria nova versão.
- SHA-256 verifica integridade do conteúdo, mas não substitui controle de acesso, assinatura ou backup.
- Armazenar referência/metadados; não colocar arquivos grandes em colunas comuns sem justificativa.

### 4.6 Operações técnicas e auditoria — fase posterior

- **OperationExecution:** execução de operação tipada e permitida; registra tipo, parâmetros normalizados, agente, início/fim, timeout, resultado e falha.
- **ConsentRecord:** consentimento explícito para operação que exija autorização; registra escopo, parâmetros, equipamento/dispositivo, responsável, validade, momento e resultado. Consentimento genérico não autoriza ações futuras ilimitadas.
- **AuditEvent:** evento append-only com ator, ação, recurso, identificador, timestamp UTC, resultado e metadados minimizados. Nunca registrar senhas, tokens ou segredos.

AuditEvent é independente de OperationExecution: ações administrativas podem ser auditáveis sem operação técnica, e uma operação técnica pode gerar vários eventos.

### 4.7 Comercial e estoque — fase posterior

- **Part:** peça/insumo, SKU, descrição, custo, preço de referência, unidade e estado.
- **StockMovement:** entrada, saída, ajuste ou reserva imutável, com quantidade, motivo, origem e ator. Saldo derivado ou mantido por projeção transacional validada.
- **Supplier:** fornecedor, cadastro e contatos.
- **Quote/QuoteItem:** orçamento e itens com snapshots, quantidade, preço, desconto, validade e aprovação.
- **Sale/SaleItem:** venda e itens com snapshots; não confundir venda, recebimento e emissão fiscal.
- **HardwareValuation:** avaliação de usado com data, condição observada, fontes, preço estimado e confiança.
- **Advertisement:** anúncio derivado de dados verificados, distinguindo fatos, observações e ausências; nunca inventar especificações/testes.

Regras fiscais e Reforma Tributária devem ficar em módulo próprio, com revisão contábil/legal e versionamento. Não presumir alíquotas no núcleo do MVP.

## 5. Relacionamentos principais

- Client 1:N WorkOrder.
- Equipment 0:N WorkOrder.
- WorkOrder 1:N WorkOrderStatusHistory.
- WorkOrder 1:N WorkOrderItem.
- WorkOrder 0:1 IntakeContact no fluxo simplificado.
- Service 0:N WorkOrderItem.
- Equipment 1:N InventorySnapshot (posterior).
- DiagnosticSession 1:N DiagnosticTestResult (posterior).
- DiagnosticReport 1:N DiagnosticReportVersion (posterior).
- Equipment 1:N EquipmentOwnership ao longo do tempo (posterior).

O vínculo Client–Equipment não representa propriedade; propriedade é relação separada e temporal.

## 6. Integridade, concorrência e histórico

- Chaves primárias estáveis, FKs explícitas e índices para campos de busca.
- Datas em UTC; apresentação convertida para fuso local.
- Valores monetários em decimal/numeric, nunca float/double.
- Validar campos e limites na API e reforçar constraints no banco.
- Exclusão lógica para cadastros referenciados; exclusão física restrita e sujeita à retenção.
- Mudança de status e histórico na mesma transação.
- Optimistic concurrency (por exemplo, xmin do PostgreSQL ou token próprio).
- Índices únicos devem refletir regras reais e definir comportamento para nulos.
- Migrations versionadas e revisadas; não editar migrations já aplicadas em ambientes compartilhados.
- Snapshots preservam preços, descrições e dados relevantes da entrada.

## 7. Segurança e privacidade

- Autenticação obrigatória nos endpoints administrativos e autorização aplicada na API.
- Senhas com hash do framework; segredos fora do Git.
- TLS fora da máquina local; banco nunca exposto diretamente à Internet.
- Logs sem senhas, tokens, documentos completos ou dados pessoais desnecessários.
- Coletar apenas dados necessários; definir retenção/exportação/exclusão conforme finalidade e legislação aplicável.
- Agente não aceita PowerShell, CMD, shell ou DLL arbitrários da API.
- Operações futuras serão tipadas, allowlisted, autenticadas, autorizadas, limitadas por timeout e auditadas.

## 8. Sincronização offline — fase posterior

- Agente mantém armazenamento local persistente.
- Eventos têm identificador único e idempotency key.
- API valida identidade, autorização, expiração e parâmetros do agente.
- Duplicatas não duplicam efeitos.
- AggregateVersion ou equivalente detecta concorrência.
- Conflitos são explícitos; não aplicar last-write-wins indiscriminadamente.
- Definir autoridade por tipo de dado antes da sincronização bidirecional.
- Outbox gravada na mesma transação da alteração de domínio.

## 9. Sequência técnica recomendada

1. Congelar este domínio como referência.
2. Implementar testes unitários do domínio e das transições de OS.
3. Adicionar EF Core e Npgsql à API.
4. Criar entidades/configurações somente do MVP.
5. Criar migration inicial e validar PostgreSQL.
6. Implementar autenticação administrativa e provisionamento seguro.
7. Implementar CRUD de Client e Equipment.
8. Implementar WorkOrder, itens, transições e histórico.
9. Criar testes de integração com PostgreSQL real.
10. Conectar Web à API e testar fluxo ponta a ponta.
11. Iniciar agente, inventário e diagnóstico após o primeiro fluxo operacional.
12. Adicionar módulos posteriores por entregas verticais independentes.

## 10. Critérios de aceite do primeiro marco

- [ ] API compila em Release.
- [ ] Testes unitários e de integração passam.
- [ ] PostgreSQL real é usado nos testes de integração.
- [ ] Administrador autentica; endpoints protegidos rejeitam acesso anônimo.
- [ ] Cliente pode ser criado, consultado, editado e inativado.
- [ ] Equipamento pode ser criado, consultado, editado e inativado.
- [ ] OS pode ser aberta com ou sem equipamento cadastrado.
- [ ] OS registra cliente, contato e descrição do problema.
- [ ] Itens preservam descrição e preço históricos.
- [ ] Transições inválidas são rejeitadas.
- [ ] Histórico de status persiste e não pode ser editado pelo fluxo comum.
- [ ] Concorrência não causa sobrescrita silenciosa.
- [ ] Reiniciar API/PostgreSQL não perde dados.
- [ ] Web executa o fluxo sem dados mockados.

## 11. Fora do primeiro marco

Mobile, agente Windows integrado, inventário automático, testes de hardware, relatórios emitidos, estoque, fornecedores, compras, vendas, avaliação de usados, anúncios, sincronização offline/bidirecional, Multi-Tenant, múltiplas contas/perfis, integrações fiscais e dashboards avançados não são pré-requisitos do MVP. Permanecem no roadmap; adiamento não significa remoção.
