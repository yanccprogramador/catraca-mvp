# delivery-process Specification

## Purpose

Define os artefatos e o processo de entrega do MVP: PRD conectado, contratos por feature, avaliação independente, estado do projeto, wave paralela e README.

## Requirements

### Requirement: PRD que conecta as features
O repositório SHALL conter um PRD com pelo menos 5 features, cada uma com ID, o que provê e o que consome, grafo de dependências, waves com pelo menos uma wave de duas ou mais features, critérios de aceite por feature, pelo menos um critério cross-feature para cada dependência do grafo, citação de cada regra de R01 a R13 em pelo menos um critério e uma seção de fora de escopo.

#### Scenario: PRD rastreável
- **WHEN** o PRD é lido na entrega
- **THEN** cada regra de R01 a R13 aparece em pelo menos um critério e cada dependência do grafo tem um critério cross-feature

### Requirement: Spec, plano e contrato por feature
Cada feature do PRD SHALL ter spec com decisões técnicas, plano em etapas e contrato. O contrato MUST listar pré-requisitos de ambiente, itens verificáveis por comando ou efeito observável e um mapeamento que ligue cada critério da feature no PRD a pelo menos um item. Cada critério cross-feature MUST estar coberto no contrato de pelo menos uma das features envolvidas.

#### Scenario: Contrato cobre os critérios
- **WHEN** o contrato de uma feature é confrontado com os critérios dessa feature no PRD
- **THEN** cada critério, inclusive os cross-feature sob responsabilidade desse contrato, aponta para pelo menos um item verificável

### Requirement: Avaliação independente
Cada feature SHALL ser avaliada contra o seu contrato por um agente com contexto separado de quem a implementou. Cada avaliação MUST gerar um relatório novo, que MUST NOT ser alterado depois de commitado. O relatório MUST registrar data, commit avaliado, ferramenta, modelo e o veredito de cada item do contrato com evidência. O relatório mais recente de cada feature MUST aprovar todos os itens.

#### Scenario: Relatório imutável e aprovado
- **WHEN** o histórico de um relatório de avaliação é consultado
- **THEN** o arquivo aparece em um único commit e o relatório mais recente da feature aprova todos os itens do contrato

### Requirement: Arquivo de estado
O repositório SHALL ter um arquivo de estado que, para cada feature, informe o status e o caminho do relatório de avaliação mais recente. Na entrega, todas as features MUST estar concluídas e todos os caminhos MUST existir.

#### Scenario: Estado bate com os relatórios
- **WHEN** o arquivo de estado é lido na entrega
- **THEN** cada feature está concluída e o caminho do relatório mais recente aponta para um arquivo existente

### Requirement: Waves paralelas integradas por PRs
Toda wave com duas ou mais features que não dependem umas das outras SHALL ser implementada em paralelo, cada feature na sua branch, ao mesmo tempo, e integrada à `main` por PRs. O primeiro commit de cada PR dessa wave MUST ser anterior ao último commit dos outros PRs da mesma wave. Os PRs MUST permanecer visíveis no GitHub e listados no README.

#### Scenario: Commits sobrepostos da wave paralela
- **WHEN** os commits dos PRs de uma wave paralela são listados no GitHub
- **THEN** o primeiro commit de cada PR é anterior ao último commit dos demais PRs dessa wave

### Requirement: README e porta de entrada dos agentes
O README SHALL conter como rodar, endereços, credenciais, mapa dos artefatos e decisões. O `AGENTS.md` da raiz MUST trazer os comandos de subir, derrubar e gates, as regras do projeto e o mapa dos artefatos. Se existir arquivo específico da ferramenta, como `CLAUDE.md`, ele MUST apontar para o `AGENTS.md`.

#### Scenario: README completo
- **WHEN** o README da `main` é lido
- **THEN** ele informa o comando de subida, o de derrubada, o de gates, `$WEB`, `$API`, as credenciais da seed, a chave de parceiro, o mapa dos artefatos, os links dos PRs da wave paralela e as decisões de stack, concorrência, gateway assíncrono e isolamento da avaliação
