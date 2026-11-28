# Arquitetura

```text
Mobile Expo ───────┐
                   ├── HTTPS/API ─── PostgreSQL
Web Admin ─────────┘       │
                           └── operações tipadas e autorizadas
                                      │
                                Agente Windows
                                      │
                              APIs locais do Windows
```

Separar interface, regras de negócio, persistência e execução local privilegiada. Clientes web/mobile não são confiáveis. A API autentica e autoriza cada recurso. O agente valida novamente identidade, expiração, autorização e parâmetros.

O agente não aceitará scripts arbitrários, comandos shell livres ou DLLs remotas. A bancada deverá funcionar offline para diagnóstico local; sincronização será fila persistente, idempotente e com resolução explícita de conflitos.

Windows 10 Home/Pro 22H2 encerrou o suporte geral em outubro de 2025; ESU e edições LTSC têm ciclos próprios. O agente poderá funcionar em sistemas compatíveis, mas deverá alertar sobre a condição de suporte do host.
