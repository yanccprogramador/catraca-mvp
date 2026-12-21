# F04 — Contrato

## Pré-requisitos

Ambiente no modo padrão, sem `GATEWAY_FAST`. Participante autenticado. Evento publicado.

## Itens

- F04-I1: ingresso pendente reduz `availableSeats` em 1; evento cancelado tem `availableSeats` 0.
- F04-I2: compra com cartão de 16 dígitos responde 202 com status `pending` antes da decisão do gateway; cartão com 15 dígitos responde 422 e não cria ingresso.
- F04-I3: evento sem vaga mostra `Ingressos esgotados`; 30 compras simultâneas em lotação 5 produzem 5 sucessos e 25 recusas, em duas rodadas.
- F04-I4: cartão final 0001 confirma o ingresso em até 5 segundos; cartão final 0002 deixa o ingresso recusado e devolve a vaga.
- F04-I5: `GET /api/me/tickets` mostra evento, status e código; o status não é `checked_in`.
- F04-I6: visitante não compra; participante autenticado compra.
- F04-I7: rascunho não aceita compra; evento publicado aceita.
- F04-I8: a decisão da compra segue o final do cartão do gateway simulado, sem chave real.

## Mapeamento

| Critério | Item |
|---|---|
| F04-C1 | F04-I1 |
| F04-C2 | F04-I2 |
| F04-C3 | F04-I3 |
| F04-C4 | F04-I4 |
| F04-C5 | F04-I5 |
| F04-X-F02 | F04-I6 |
| F04-X-F03 | F04-I7 |
| F04-X-F01 | F04-I8 |
