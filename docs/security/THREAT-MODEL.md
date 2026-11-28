# Modelo de ameaças

## Ativos
Dados de clientes/equipamentos, credenciais, integridade do Windows, drivers, relatórios e atualizações.

## Ameaças
Execução remota arbitrária, elevação indevida, roubo de token, atualização adulterada, vazamento de dados, path traversal, injeção de argumentos, exclusão acidental e replay.

## Controles obrigatórios
- OIDC/OAuth ou equivalente, MFA para administradores e RBAC.
- TLS, segredos fora do Git, assinatura de binários e manifests.
- Nonce, expiração e idempotência em comandos.
- Allowlist de executáveis e argumentos; sem shell concatenado.
- Timeout, cancelamento e logs com redaction.
- Consentimento local para ações de risco.
- Backup/rollback testado antes de operações críticas.

## Níveis de risco
| Nível | Exemplo | Política |
|---|---|---|
| R0 | Inventário | Leitura, execução automática |
| R1 | Logs/SMART | Consentimento e escopo |
| R2 | Alteração reversível | Confirmação e rollback |
| R3 | Drivers/registro/serviços | Confirmação explícita e backup quando possível |
| R4 | Formatação/exclusão irreversível | Fora da automação padrão |

Coletar somente dados necessários. Não coletar documentos pessoais, senhas ou histórico de navegação. Definir retenção, exclusão, acesso e base legal antes da produção.
