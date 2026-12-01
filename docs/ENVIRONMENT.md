# AMBIENTE DE DESENVOLVIMENTO - NETOINFO

Atualizado em: 01/12/2026

## SISTEMA
- Windows 10 Pro 22H2, build 19045, arquitetura 64 bits.
- CPU Intel Xeon E5-2620 v2, 6 nucleos e 12 processadores logicos.
- Memoria RAM aproximada: 28 GB.

## FERRAMENTAS
- Git 2.56.1.windows.1.
- .NET SDK 10.0.404.
- Node.js 26.13.1.
- npm 10.2.4.
- PostgreSQL Server 17.12.
- Expo 58.1.0.
- React Native 0.88.1.
- Docker Desktop nao instalado nesta maquina.

## ARMAZENAMENTO
- C: SSD SATA Crucial, utilizado para Windows e programas.
- G: particao de dados no HDD Samsung, reservada para dados do desenvolvimento NetoInfo.
- Diretorio de dados PostgreSQL: G:\NetoInfo\PostgreSQL\data.
- F: e G: pertencem ao mesmo disco fisico; nao representam redundancia de backup.
- Nao formatar, redimensionar ou alterar particoes sem autorizacao explicita.

## POSTGRESQL LOCAL
- Servico Windows: postgresql-x64-17.
- Inicializacao automatica do servico.
- Host: 127.0.0.1.
- Porta: 5432.
- Banco da aplicacao: netoinfo.
- Usuario da aplicacao: netoinfo_app.
- Banco criado com codificacao UTF8.
- Migration aplicada: 20261130140104_InitialCreate.
- Tabelas verificadas: Identity, Clients, Equipment, WorkOrders, WorkOrderItems, WorkOrderStatusHistory e historico de migrations.
- Credenciais nao devem ser registradas neste documento.

## CONFIGURACAO DA API
- Projeto: services/api/NetoInfo.Api.
- Target Framework: net10.0.
- UserSecretsId: NetoInfo.Platform.Api.Development.
- Chave de configuracao: ConnectionStrings:NetoInfo.
- Ambiente local: Development.
- URL local: http://127.0.0.1:5080.
- Nao armazenar connection strings ou senhas em arquivos versionados.
- Para iniciar: definir ASPNETCORE_ENVIRONMENT=Development e executar dotnet run no projeto da API.

## VALIDACOES REALIZADAS
- Build Release da API aprovado em 30/11/2026.
- Testes unitarios da API: 40 aprovados, 0 falhas em 30/11/2026.
- Build de producao Web aprovado em 30/11/2026.
- Build Release do agente Windows aprovado em 01/12/2026.
- Exportacao Android Expo concluida em 01/12/2026; sem teste em dispositivo ou emulador.
- PostgreSQL autenticado e banco netoinfo acessivel em 01/12/2026.
- Migration inicial confirmada pelo Entity Framework em 01/12/2026.
- GET /health retornou status healthy em 01/12/2026.
- GET /api/v1/info retornou produto NetoInfo Platform, versao 0.2.0 e etapa mvp-api em 01/12/2026.

## OBSERVACOES OPERACIONAIS
- PostgreSQL esta instalado nativamente; Docker Compose nao esta ativo nesta maquina.
- O arquivo docker-compose.yml permanece no repositorio como alternativa de ambiente.
- A API depende do ambiente Development para carregar os User Secrets locais.
- Nao provisionar administrador nem executar operacoes de escrita sem autorizacao.
- Nao executar migrations adicionais sem revisao e autorizacao.
- Planejar backup em outro disco fisico; particoes F: e G: compartilham o mesmo HDD.
- Windows 10 22H2 requer atencao ao ciclo de suporte e atualizacoes de seguranca.
