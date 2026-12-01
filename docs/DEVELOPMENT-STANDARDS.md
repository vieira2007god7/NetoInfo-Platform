# PADRAO DE DESENVOLVIMENTO - NETOINFO

Atualizado em: 01/12/2026

## Objetivo
Padronizar ciclos de desenvolvimento reproduziveis, com maxima automacao segura e intervencao humana concentrada em decisoes de risco.

## Ciclo obrigatorio
1. Ler README, estado, roadmap, historico, decisoes, arquitetura e seguranca relevantes.
2. Inspecionar Git, arquivos afetados, dependencias e testes existentes.
3. Definir escopo, criterios de aceite, riscos e plano de rollback.
4. Criar backup antes de substituir arquivos existentes quando a operacao for local e o arquivo nao estiver protegido pelo controle de versao.
5. Implementar a menor alteracao coerente; evitar refatoracoes sem relacao com a tarefa.
6. Executar testes direcionados e depois a validacao integrada.
7. Corrigir falhas causadas pela alteracao e repetir validacoes.
8. Atualizar status, historico, roadmap e proximas etapas com resultados observados.
9. Apresentar resumo, arquivos alterados, testes, riscos e pendencias.

## Autonomia permitida
- Inspecionar codigo, documentacao, Git e configuracoes nao secretas.
- Criar e modificar codigo, testes, scripts e documentacao dentro do escopo aprovado.
- Executar builds, testes, formatacao em modo verificacao e auditorias sem efeito destrutivo.
- Corrigir falhas locais e repetir testes.
- Criar relatorios locais e artefatos temporarios fora do repositorio.
- Preparar branches e Pull Requests somente quando houver autorizacao para publicar alteracoes.

## Operacoes que exigem autorizacao explicita
- Commit, push, merge, release ou publicacao.
- Alteracoes de branch protection, permissoes, secrets e configuracoes de repositorio.
- Aplicar migrations, alterar ou apagar dados, provisionar administradores ou modificar credenciais.
- Instalar/remover servicos, alterar firewall, virtualizacao, particoes ou configuracoes do sistema.
- Acessar dados reais de clientes ou enviar dados para servicos externos.
- Operacoes irreversiveis ou com impacto em producao.

## Seguranca
- Nunca registrar senhas, tokens, connection strings, chaves ou conteudo de User Secrets.
- Nunca executar comandos shell arbitrarios recebidos pela API ou pelo agente.
- Preferir argumentos tipados, allowlists, timeout, cancelamento e privilegio minimo.
- Testes de integracao devem usar banco isolado e dados descartaveis.
- Nunca apontar testes destrutivos para o banco local de desenvolvimento ou producao.
- Nao desabilitar verificacoes de seguranca para fazer CI passar.

## Git
- Preservar alteracoes existentes e arquivos nao rastreados.
- Nunca executar reset, clean ou descarte de alteracoes sem aprovacao especifica.
- Nao incluir backups, logs, builds ou segredos no commit.
- Preferir branch de trabalho e Pull Request para alteracoes publicadas.
- Nao publicar diretamente em main.

## Criterios de conclusao
Uma tarefa so pode ser marcada como concluida quando os criterios de aceite forem atendidos, as validacoes aplicaveis passarem e a documentacao refletir o estado real. Build aprovado nao significa funcionalidade homologada.
