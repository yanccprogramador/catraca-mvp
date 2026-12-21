# event-lifecycle Specification

## Purpose

Cobre o ciclo de vida do evento: dados obrigatórios, rascunho, publicação, edição de lotação e preço, e a página de gestão com endereço próprio.

## Requirements

### Requirement: Dados e data futura do evento
Um evento SHALL ter nome, data e hora de início, local, lotação inteira de no mínimo 1 e preço em reais maior que zero. A data de início MUST estar no futuro ao criar e ao editar. (R01)

#### Scenario: Data no passado é rejeitada
- **WHEN** o organizador tenta criar ou editar um evento com data de início no passado
- **THEN** o sistema rejeita a operação e o evento não é gravado com essa data

#### Scenario: Lotação e preço inválidos
- **WHEN** o organizador informa lotação menor que 1 ou preço menor ou igual a zero
- **THEN** o sistema rejeita a criação ou a edição

### Requirement: Rascunho, publicação e visibilidade
Todo evento SHALL nascer como rascunho. Somente evento publicado e não cancelado MUST aparecer na vitrine e na listagem da API de parceiros e aceitar compras. (R02)

#### Scenario: Rascunho invisível
- **WHEN** o organizador cria um evento e não o publica
- **THEN** o evento não aparece na vitrine nem em `GET /api/partner/events` e não aceita compra

#### Scenario: Publicado fica à venda
- **WHEN** o organizador publica o evento
- **THEN** o evento aparece na vitrine e na listagem da API de parceiros e passa a aceitar compras

### Requirement: Lotação e preço na edição
A lotação MUST NOT ficar menor que as vagas ocupadas. A mudança de preço SHALL valer somente para compras feitas depois dela. (R03)

#### Scenario: Redução abaixo das vagas ocupadas
- **WHEN** o organizador tenta reduzir a lotação para um valor menor que as vagas ocupadas
- **THEN** o sistema rejeita a edição e a lotação permanece a anterior

#### Scenario: Aumento de lotação e novo preço
- **WHEN** o organizador aumenta a lotação e altera o preço de um evento publicado
- **THEN** a edição é aceita e as compras seguintes usam o preço novo, enquanto as compras anteriores preservam o preço vigente no momento em que foram feitas

### Requirement: Página de gestão com endereço próprio
Cada evento SHALL ter uma página de gestão com URL própria, onde o organizador dono edita, publica, cancela, faz o check-in e vê o painel. (R04)

#### Scenario: Gestão pelo endereço do evento
- **WHEN** o organizador dono abre a URL de gestão do próprio evento
- **THEN** a página permite editar, publicar, cancelar, fazer check-in e consultar o painel desse evento
