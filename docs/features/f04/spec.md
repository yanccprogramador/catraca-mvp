# F04 — Spec

## Decisões técnicas

- Compra da vitrine: `POST /api/events/:id/purchases` com `cardNumber`.
- A transação faz `SELECT ... FOR UPDATE` no evento, conta pendentes e confirmados e só então insere o ingresso `pending`.
- A resposta 202 sai antes do gateway. O gateway agenda a decisão e atualiza só se o ingresso ainda estiver `pending` e o evento não estiver cancelado.
- Cartão sem exatamente 16 dígitos responde 422 e não cria ingresso.
- Sem vaga, a API responde 409 e a vitrine exibe `Ingressos esgotados`.
- Código do ingresso é único. `checkedIn` é campo separado do status.
- Meus ingressos: `GET /api/me/tickets`.
