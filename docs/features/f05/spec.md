# F05 — Spec

## Decisões técnicas

- Rotas em `/api/partner/*`, autenticadas só por `X-Api-Key`.
- A compra de parceiro chama o mesmo serviço de compra da vitrine, com canal `partner` e sem `participant_id`.
- Ordem dos erros depois da chave: corpo inválido 422, evento indisponível 404, sem vaga 409.
- Corpo inválido: `buyerEmail` ausente ou sem formato de e-mail, ou `cardNumber` que não tem exatamente 16 dígitos.
