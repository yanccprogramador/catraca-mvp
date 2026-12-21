# F08 — Spec

## Decisões técnicas

- Painel: `GET /api/organizer/events/:id/dashboard`.
- Confirmados inclui quem já fez check-in.
- Receita soma `price_cents` dos ingressos `confirmed`, da vitrine e da API.
- Recusados e cancelados não entram na receita.
- Estornados conta status `refunded`.
- Vagas disponíveis seguem R05.
