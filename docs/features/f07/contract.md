# F07 — Contrato

## Pré-requisitos

Modo padrão. Evento publicado com ingresso confirmado e ingresso pendente.

## Itens

- F07-I1: depois do cancelamento, o evento some da vitrine e da listagem de parceiros, a compra responde 404 `event_not_available` e a edição é recusada.
- F07-I2: em até 10 segundos o confirmado fica `refunded` e o pendente fica `cancelled`. Compra com final 0003 cancelada antes de 30 segundos permanece `cancelled` depois da aprovação.
- F07-I3: evento em rascunho não é cancelado; evento publicado cancelado não volta a ser editável.
- F07-I4: ingressos da compra deixam de ocupar vaga vendável e `availableSeats` do evento cancelado é 0.

## Mapeamento

| Critério | Item |
|---|---|
| F07-C1 | F07-I1 |
| F07-C2 | F07-I2 |
| F07-X-F03 | F07-I3 |
| F07-X-F04 | F07-I4 |
