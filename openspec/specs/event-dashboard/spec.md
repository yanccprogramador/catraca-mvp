# event-dashboard Specification

## Purpose

Define o painel da página de gestão: contagens de ingressos da vitrine e da API, vagas disponíveis e receita pelo preço vigente em cada compra.

## Requirements

### Requirement: Números do painel
A página de gestão SHALL mostrar o painel do evento com as vendas da vitrine e da API: confirmados, inclusive os que já fizeram check-in; pendentes; check-ins de ingressos confirmados; vagas disponíveis conforme R05; receita dos ingressos confirmados pelo preço vigente em cada compra; e estornados. Ingressos recusados ou cancelados MUST NOT entrar na receita. (R12)

#### Scenario: Receita com preços diferentes
- **WHEN** um evento vendeu ingressos confirmados antes e depois de uma mudança de preço
- **THEN** a receita do painel soma o preço vigente no momento de cada compra confirmada, e não o preço atual multiplicado pela quantidade

#### Scenario: Estorno não conta como receita
- **WHEN** um evento é cancelado e seus ingressos confirmados passam a estornados
- **THEN** o painel mostra Confirmados 0, Receita igual a zero e Estornados igual à quantidade de ingressos estornados

#### Scenario: Check-in atualiza o painel
- **WHEN** um ingresso confirmado passa pelo check-in
- **THEN** o painel mantém esse ingresso em Confirmados e incrementa Check-ins em 1
