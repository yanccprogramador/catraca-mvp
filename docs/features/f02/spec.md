# F02 — Spec

## Decisões técnicas

- Cadastro público cria somente papel `participant`. Não há rota de cadastro de organizador.
- Login grava cookie `HttpOnly` com o id do usuário.
- `GET /api/auth/me` devolve o usuário da sessão.
- Rotas `/api/organizer/*` exigem papel `organizer`. Outros papéis recebem 403 sem dados de evento.
- A página de gestão de evento alheio é tratada em F03, depois do merge, usando a sessão desta feature.

## Handoff para F03

F03 pode autenticar o organizador da seed pelo mesmo `POST /api/auth/login` assim que esta feature estiver na `main`. Durante a wave paralela, F03 usa o mesmo contrato de login contra a seed.
