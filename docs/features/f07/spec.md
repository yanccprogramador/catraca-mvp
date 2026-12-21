# F07 — Spec

## Decisões técnicas

- Cancelar: `POST /api/organizer/events/:id/cancel`. Só o dono e só evento publicado.
- A mesma transação marca o evento `cancelled`, passa `confirmed` para `refunded` e `pending` para `cancelled`.
- Evento cancelado some da vitrine e de `GET /api/partner/events`. Compra responde 404 `event_not_available`.
- Edição e nova publicação respondem 409.
- A atualização do gateway exige status `pending` e evento não cancelado.
