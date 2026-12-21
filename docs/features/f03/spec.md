# F03 — Spec

## Decisões técnicas

- Evento nasce `draft`. Publicar muda para `published`.
- Datas são comparadas com o instante atual. Data passada responde 422.
- Id textual `evt_` mais sufixo aleatório.
- Preço é informado em reais e gravado em centavos.
- Página de gestão: `/organizer/events/:id` no Vue. A API de gestão é `GET /api/organizer/events/:id`.
- Organizador que não é dono recebe 404 sem nome, painel ou ingressos.
- Reduzir lotação abaixo de pendentes mais confirmados responde 422.

## Handoff

F03 autentica organizadores da seed com o login definido em F02. A verificação de R13 contra evento real acontece depois do merge das duas branches.
