# NetoInfo Platform

**Fundação inicial v0.1.0 — não é uma versão de produção.** Plataforma modular para diagnóstico, manutenção, reparos, gestão comercial e atendimento da NetoInfo.

## Referência comercial
O site https://netoinfocampinas.com.br/ apresenta limpeza preventiva, manutenção e reparos, otimização, avaliação/compra de hardware usado, catálogo, avaliações, localização e contato. A primeira interface web reutiliza essa organização de conteúdo. Os arquivos oficiais de marca, fontes, imagens e paleta ainda precisam ser confirmados; não foram copiados assets nem presumidos detalhes visuais não inspecionados.

## Arquitetura
- **Mobile:** Expo / React Native / TypeScript (Android e iOS).
- **Web:** React / Vite / TypeScript (painel administrativo).
- **API:** ASP.NET Core / .NET 10 LTS.
- **Agente Windows:** C# / .NET 10, com operações locais tipadas.
- **Dados:** PostgreSQL.
- **Infra local:** Docker Compose.
- **CI:** GitHub Actions.

## Requisitos
Node.js 22.13+, npm, .NET SDK 10, Docker Desktop e Git.

## Início rápido
### API
```powershell
cd services/api/NetoInfo.Api
dotnet restore
dotnet run
```
`GET /health` e `GET /api/v1/info`.

### Web
```powershell
cd apps/web
npm install
npm run dev
```

### Mobile
```powershell
cd apps/mobile
npm install
npx expo start
```
Expo Go serve para prévia. Módulos nativos específicos e builds de distribuição exigem Development Build/EAS Build.

### Agente Windows
```powershell
cd agents/windows/NetoInfo.Agent
dotnet build
dotnet run -- inventory
```
O inventário inicial é somente leitura. Não executa reparos, limpeza, alterações de registro, instalação de drivers nem recebe comandos remotos.

### PostgreSQL
Na raiz: `docker compose up -d postgres`. A API inicial ainda não está ligada ao banco; persistência e migrations entram na próxima etapa.

## Segurança
- Nenhum endpoint executará texto PowerShell/CMD enviado por rede.
- Ações técnicas serão catálogo de operações tipadas, com autorização, timeout, cancelamento e logs.
- Ações destrutivas exigirão confirmação local e plano de rollback quando possível.
- Agente não abre porta de rede nesta fundação.
- Segredos nunca devem ser versionados.
- Não coletar conteúdo pessoal, senhas ou histórico de navegação.

## Estado atual
Esta entrega contém estrutura de repositório e interfaces iniciais. Ainda não contém autenticação, persistência de entidades, diagnóstico profundo, reparos, atualização de drivers, ordens de serviço, estoque, anúncios integrados, sincronização offline, publicação em lojas ou deploy de produção. É uma fundação para iniciar desenvolvimento e homologação.

Consulte `docs/ROADMAP.md`, `docs/architecture/OVERVIEW.md`, `docs/security/THREAT-MODEL.md` e `docs/operations/ACCEPTANCE.md`.
