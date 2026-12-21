# F06 — Spec

## Decisões técnicas

- Check-in: `POST /api/organizer/events/:id/check-in` com `code`.
- Ordem de R10: código inexistente ou de outro evento; evento cancelado; ingresso não confirmado; ingresso já utilizado; entrada liberada.
- Mensagens exatas: `Ingresso inválido para este evento`, `Evento cancelado`, `Ingresso não confirmado`, `Ingresso já utilizado`, `Entrada liberada`.
- A marca `checkedIn` não altera o status.
- Em evento cancelado, a página de gestão pode substituir o campo por `Evento cancelado`.
