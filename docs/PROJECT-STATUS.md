# NETOINFO PLATFORM - ESTADO DO PROJETO

Atualizado em: 30/11/2026

## API
- Tecnologia: ASP.NET Core .NET 10.
- Persistencia: Entity Framework Core e PostgreSQL.
- AppDbContext e migration inicial encontrados.
- Identity, autenticacao e autorizacao implementados na fundacao.
- Contratos, entidades, validacoes e regras de ordens de servico existentes.
- Endpoints com protecao antiforgery. Rotas operacionais protegidas pela politica AdminOnly; inicialmente existe apenas a funcao Administrador.
- Testes automatizados: 40 aprovados, 0 falhas, em 30/11/2026.
- Build Release da API aprovado em 30/11/2026. Build de producao Web aprovado em 30/11/2026.

## WEB
- React 19, TypeScript e Vite.
- Aplicacao em apps/web.
- App.tsx e styles.css existentes.
- Build de producao aprovado em 30/11/2026.
- Backup App.tsx.backup-20261130 criado.
- Painel administrativo ainda nao implementado.

## MOBILE
- React Native e Expo.
- Estrutura inicial em apps/mobile.
- Interface inicial existente.
- Navegacao, autenticacao e integracao real com API ainda pendentes de validacao.

## ARQUITETURA
- Monorepo.
- Web e Mobile comunicam com a API via HTTPS.
- PostgreSQL como persistencia central.
- Agente Windows planejado em C#.
- Diagnostico local deve funcionar offline.

## DOCUMENTACAO
- Roadmap existente em docs/ROADMAP.md.
- Arquitetura em docs/architecture/.
- Seguranca em docs/security/.
- Operacoes em docs/operations/.

## SEGURANCA E PRESERVACAO
- Nao executar comandos arbitrarios via API.
- Nao alterar banco ou migrations sem autorizacao.
- Preservar backups existentes.
- Nao registrar senhas, tokens ou chaves neste documento.
