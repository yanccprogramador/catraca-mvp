# partner-api Specification

## Purpose

Fixa o contrato HTTP da API de parceiros, a autenticação por chave e a equivalência entre compras da API e compras da vitrine para lotação, painel, check-in e cancelamento.

## Requirements

### Requirement: Autenticação da API de parceiros
Toda rota da API de parceiros SHALL exigir o cabeçalho `X-Api-Key` com a chave de parceiro documentada no README. Sem o cabeçalho, ou com chave inválida, a resposta MUST ser 401 com `{"error":"unauthorized"}`.

#### Scenario: Chave ausente ou inválida
- **WHEN** qualquer uma das três rotas de parceiro é chamada sem `X-Api-Key` ou com uma chave errada
- **THEN** a resposta é 401 com o corpo `{"error":"unauthorized"}`

### Requirement: Listagem de eventos à venda
`GET /api/partner/events` SHALL devolver 200 com a lista de eventos publicados e não cancelados. Cada item MUST conter `id`, `name`, `startsAt`, `priceCents` e `availableSeats`, e `availableSeats` MUST ser igual às vagas disponíveis de R05.

#### Scenario: Evento publicado aparece com vagas e preço
- **WHEN** um evento publicado e não cancelado é consultado na listagem de parceiros
- **THEN** a resposta 200 inclui esse evento com `priceCents` e `availableSeats` coerentes com o preço vigente e as vagas disponíveis

### Requirement: Compra pela API
`POST /api/partner/events/{eventId}/purchases` SHALL aceitar `buyerEmail` e `cardNumber` e, em caso de sucesso, responder 202 com `ticketId`, `code` e `status` igual a `pending`. Depois da chave, os erros MUST ser verificados nesta ordem: corpo inválido responde 422 com `{"error":"invalid_request"}`; evento inexistente, em rascunho ou cancelado responde 404 com `{"error":"event_not_available"}`; falta de vaga responde 409 com `{"error":"sold_out"}`.

#### Scenario: Compra aceita
- **WHEN** o parceiro compra um ingresso de um evento publicado com corpo válido e há vaga
- **THEN** a resposta é 202 com `ticketId`, `code` e `status` `pending`

#### Scenario: Ordem dos erros de compra
- **WHEN** a compra tem corpo inválido
- **THEN** a resposta é 422 com `invalid_request`, mesmo que o evento também esteja indisponível ou esgotado

#### Scenario: Evento indisponível
- **WHEN** a compra tem corpo válido e o evento não existe, está em rascunho ou está cancelado
- **THEN** a resposta é 404 com `event_not_available`

#### Scenario: Sem vaga
- **WHEN** a compra tem corpo válido, o evento está à venda e não há vaga disponível
- **THEN** a resposta é 409 com `sold_out`

### Requirement: Consulta de ingresso
`GET /api/partner/tickets/{ticketId}` SHALL devolver 200 com `ticketId`, `code`, `eventId`, `status` e `checkedIn` para ingresso de qualquer canal de venda. Ingresso inexistente MUST responder 404 com `{"error":"ticket_not_found"}`.

#### Scenario: Consulta de ingresso existente
- **WHEN** o parceiro consulta um `ticketId` existente
- **THEN** a resposta é 200 com status e `checkedIn` atuais desse ingresso

#### Scenario: Ingresso inexistente
- **WHEN** o parceiro consulta um `ticketId` que não existe
- **THEN** a resposta é 404 com `ticket_not_found`

### Requirement: Compra da API equivale à da vitrine
Compras pela API MUST NOT ficar vinculadas a contas de participante, mas SHALL valer para lotação, painel, check-in e cancelamento exatamente como as compras da vitrine.

#### Scenario: Compra de parceiro ocupa vaga e entra no painel
- **WHEN** um ingresso é comprado pela API e depois confirmado
- **THEN** ele ocupa vaga, entra nas contagens do painel, pode passar pelo check-in e é afetado pelo cancelamento do evento
