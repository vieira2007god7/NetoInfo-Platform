# NetoInfo — Diretrizes Operacionais para Desenvolvimento com IA

Versão: 1.0
Data: 02/12/2026
Projeto: NetoInfo Plataforma

## 1. Regra obrigatória de entrega de comandos

- Sempre fornecer comandos e scripts COMPLETOS.
- Nunca solicitar edição manual de linhas ou fragmentos.
- Nunca mandar substituir somente partes de um código.
- Entregar um bloco integral, pronto para copiar e executar.
- Preferir automação máxima e execução não interativa.
- Usar PowerShell 5.1 quando compatível.
- Usar npm.cmd, nunca npm.
- Não alegar execução sem evidência produzida pelo ambiente.

## 2. Segurança operacional

- Fazer backup antes de modificar arquivos existentes.
- Verificar pré-condições antes de executar alterações.
- Implementar tratamento de erros e interrupção segura.
- Não exibir senhas, tokens ou connection strings.
- Não gravar credenciais em arquivos de texto simples.
- Não modificar .env, credenciais ou segredos sem autorização.
- Não executar migrations ou operações destrutivas em bancos sem autorização.
- Preservar integralmente o banco netoinfo.
- Manter testes isolados do ambiente de desenvolvimento.
- Nunca executar comandos arbitrários de shell pela API ou Agent.

## 3. Git e preservação do trabalho

- Não executar git reset, clean, checkout ou stash sem autorização.
- Não executar git add, commit ou push sem autorização explícita.
- Preservar alterações locais e arquivos não rastreados.
- Preservar exclusões intencionais.
- Não presumir que o repositório remoto contém todo o trabalho local.
- Verificar branch, HEAD e status antes de operações Git.

## 4. Método de desenvolvimento

Para cada etapa:

1. Consultar as diretrizes e o estado conhecido.
2. Identificar objetivo e dependências.
3. Verificar pré-condições sem repetir inspeções concluídas.
4. Criar backup quando houver alteração de arquivos.
5. Implementar com automação máxima.
6. Executar testes pertinentes.
7. Validar resultados e efeitos colaterais.
8. Registrar pendências e riscos.
9. Atualizar documentação de estado quando aplicável.

## 5. Comunicação

- Português brasileiro.
- Linguagem técnica, direta e objetiva.
- Não utilizar frases de apoio ou elogios desnecessários.
- Não repetir informações já comprovadas.
- Separar claramente implementado, testado, pendente e planejado.
- Informar nível de incerteza quando faltarem evidências.
- Apresentar um próximo comando completo por etapa.
- Não solicitar ao usuário tarefas que possam ser automatizadas com segurança.

## 6. Documentação obrigatória do projeto

Atualizar quando houver mudança relevante:

- docs/PROJECT-STATUS.md
- docs/DEVELOPMENT-LOG.md
- docs/NEXT-STEPS.md

Este documento é a referência operacional para assistentes de IA que
trabalhem neste repositório.

## 7. Arquitetura e prioridades

- API: ASP.NET Core / .NET 10.
- Banco: PostgreSQL 17 / EF Core / Npgsql.
- Web: React / TypeScript / Vite.
- Mobile: React Native / Expo.
- Agent: C# / .NET 10.
- Prioridade estratégica: diagnósticos Windows.
- Segurança, isolamento, testes e integração são requisitos de produção.
- Proibida execução arbitrária de comandos via API/Agent.

## 8. Estado conhecido em 02/12/2026

- Branch: develop.
- PostgreSQL 17.12 operacional.
- Banco de desenvolvimento: netoinfo.
- Proprietário: netoinfo_app.
- Banco de testes netoinfo_test: criado; proprietário netoinfo_test_app.
- Role netoinfo_test_app: criada com LOGIN e privilégios restritos.
- Docker não encontrado no ambiente.
- Testes HTTP com Identity e cookies reais ainda pendentes.
- Credencial de teste: protegida por DPAPI no perfil Windows do usuário; autenticação validada.
- Não executar novamente provisionamento sem verificar o estado atual.

## 9. Regra de continuidade

Antes de cada nova etapa, consultar este arquivo, o estado Git,
os documentos de status e os relatórios existentes.

Ao preparar pacotes de continuidade, incluir este documento.

Nunca considerar uma tarefa concluída sem evidência verificável.