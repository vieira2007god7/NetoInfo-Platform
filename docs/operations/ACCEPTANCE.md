# Critérios de aceite

Para cada módulo: build reproduzível em CI, testes unitários/integração, falhas e timeout, logs sem segredos, documentação de permissões e rollback quando aplicável.

## Agente Windows
- Windows 10 22H2 e versões suportadas de Windows 11 em VMs e máquinas físicas.
- Conta padrão e administrativa; com/sem Internet.
- Cancelamento durante operações.
- Nenhuma escrita durante inventário.
- Sem acesso a caminhos fora do escopo autorizado.

## Mobile
- Android físico/emulador e iPhone físico/TestFlight.
- Rede indisponível, token expirado, repetição de sincronização.
- Acessibilidade e telas pequenas.

## Segurança
- Autorização em todos endpoints.
- Testes de replay, expiração, payload adulterado e permissões.
- Backup/restauração do banco testados.
