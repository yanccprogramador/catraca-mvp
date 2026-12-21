# F01 — Spec

## Decisões técnicas

- API Fastify em TypeScript na porta 3080. A porta 3000 do host já está ocupada.
- Interface Vue com TypeScript na porta 5173.
- PostgreSQL na porta 5433 do host, para não colidir com a 5432.
- `./scripts/up.sh` constrói as imagens, sobe os três serviços, espera a API e aplica schema e seed.
- `./scripts/down.sh` para e remove os containers do projeto `catraca`.
- Seed usa `INSERT ... ON CONFLICT DO NOTHING` nas contas.
- Gateway simulado é o padrão. `GATEWAY_FAST=1` só existe fora do modo padrão e encurta os atrasos nos testes.
- Cookie de sessão `HttpOnly`, CORS com origem `http://localhost:5173` e `credentials`.

## Contas da seed

- Organizador A: `org-a@catraca.local` / `senha-a`
- Organizador B: `org-b@catraca.local` / `senha-b`
- Participante: `participante@catraca.local` / `senha-p`
- Chave de parceiro: `catraca-partner-key`
