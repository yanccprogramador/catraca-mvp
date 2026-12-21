# F05 — Contrato

## Pré-requisitos

`./scripts/up.sh`. Chave `catraca-partner-key`. Evento publicado com vaga.

## Itens

- F05-I1: as três rotas sem chave ou com chave errada respondem 401 e `{"error":"unauthorized"}`.
- F05-I2: `GET /api/partner/events` inclui evento publicado com `priceCents` e `availableSeats`.
- F05-I3: compra válida responde 202 com `ticketId`, `code` e `status` `pending`. Corpo inválido responde 422 `invalid_request` mesmo se o evento estiver indisponível. Evento inexistente, rascunho ou cancelado responde 404 `event_not_available`. Sem vaga responde 409 `sold_out`.
- F05-I4: `GET /api/partner/tickets/{ticketId}` devolve status e `checkedIn`; id inexistente responde 404 `ticket_not_found`.
- F05-I5: rascunho não aparece na listagem; o mesmo evento publicado aparece.
- F05-I6: compra pela API reduz `availableSeats` e a consulta do ingresso acompanha a decisão do gateway.

## Mapeamento

| Critério | Item |
|---|---|
| F05-C1 | F05-I1 |
| F05-C2 | F05-I2 |
| F05-C3 | F05-I3 |
| F05-C4 | F05-I4 |
| F05-X-F03 | F05-I5 |
| F05-X-F04 | F05-I6 |
