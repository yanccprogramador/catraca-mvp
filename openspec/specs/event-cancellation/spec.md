# event-cancellation Specification

## Purpose

Define o cancelamento irreversível de um evento publicado e a transição dos ingressos, inclusive quando a resposta do gateway chega depois do cancelamento.

## Requirements

### Requirement: Cancelamento irreversível
O organizador SHALL poder cancelar um evento publicado. O cancelamento MUST ser irreversível: o evento sai da vitrine e da API, não vende mais e não pode ser editado nem republicado. (R11)

#### Scenario: Evento cancelado some da venda
- **WHEN** o organizador cancela um evento publicado
- **THEN** o evento deixa de aparecer na vitrine e na listagem da API, uma compra pela API responde 404 com `event_not_available` e a página de gestão não permite editar nem republicar o evento

### Requirement: Transição dos ingressos em até 10 segundos
Em até 10 segundos após o cancelamento, os ingressos confirmados SHALL passar a estornados e os pendentes SHALL passar a cancelados. Resposta do gateway que chegue depois MUST NOT mudar o status de nenhum deles. (R11)

#### Scenario: Confirmado vira estornado e pendente vira cancelado
- **WHEN** um evento com ingresso confirmado e ingresso ainda pendente é cancelado
- **THEN** em até 10 segundos o confirmado fica estornado e o pendente fica cancelado

#### Scenario: Gateway tardio não reabre o ingresso
- **WHEN** o evento é cancelado enquanto uma compra com cartão de final 0003 ainda aguarda o gateway, e a resposta de aprovação chega depois
- **THEN** o ingresso permanece cancelado e não passa a confirmado
