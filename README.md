# Catraca

MVP de gestão de eventos, venda de ingressos (vitrine e API de parceiros), check-in, cancelamento com estorno e painel do organizador.

## Como rodar

Pré-requisitos: Docker (com Docker Compose) e Node.js 22+.

```bash
# Subir banco, API e interface web
./scripts/up.sh

# Rodar os gates (testes automatizados da API e do web)
./scripts/gates.sh

# Derrubar containers e processos
./scripts/down.sh
```

## Endereços

- **Web (`$WEB`):** `http://localhost:5173`
- **API (`$API`):** `http://localhost:3080`
- **Healthcheck:** `GET http://localhost:3080/health`
- **PostgreSQL:** `postgres://catraca:catraca@localhost:5433/catraca`

## Credenciais (seed idempotente)

| Perfil | E-mail | Senha |
|---|---|---|
| Organizador A | `org-a@catraca.local` | `senha-a` |
| Organizador B | `org-b@catraca.local` | `senha-b` |
| Participante | `participante@catraca.local` | `senha-p` |

- **API de parceiros:** cabeçalho `X-Api-Key: catraca-partner-key` (configurável via `PARTNER_API_KEY`).
- **Cartões do gateway simulado (16 dígitos):**
  - Final `0001`: aprovado (2–5s)
  - Final `0002`: recusado (2–5s)
  - Final `0003`: aprovado lento (30–40s)
  - Final `0004`: recusado lento (30–40s)

## Mapa dos artefatos

- **PRD:** `docs/prd.md`
- **Estado das features:** `docs/project-state.json`
- **Specs, planos, contratos e avaliações:** `docs/features/f01/` a `docs/features/f08/`
  - F02: `docs/features/f02/evaluation-20261221-1511.md` (`APROVADO`)
  - F03: `docs/features/f03/evaluation-20261221-1511.md` (`APROVADO`)
  - F04: `docs/features/f04/evaluation-20261221-1508.md` (`APROVADO`)
  - F05: `docs/features/f05/evaluation-20261221-1540.md` (`APROVADO`)
  - F06: `docs/features/f06/evaluation-20261221-1540.md` (`APROVADO`)
  - F07: `docs/features/f07/evaluation-20261221-1540.md` (`APROVADO`)
  - F08: `docs/features/f08/evaluation-20261221-1550.md` (`APROVADO`)
- **OpenSpec:** specs principais em `openspec/specs/` e change arquivada em `openspec/changes/archive/2026-12-21-catraca-mvp/`
- **Guia do repositório:** `AGENTS.md` (referenciado por `CLAUDE.md`)

## Waves paralelas e integração

- **Wave 2 (F02 + F03 em paralelo):** desenvolvidas em worktrees e branches próprios (`feat/f02-identity` e `feat/f03-events`) e integradas na `main` via commits de merge `809c8d0` e `4392450`.
- **Wave 4 (F05 + F06 + F07 em paralelo):** desenvolvidas simultaneamente em worktrees e branches próprios — [`feat/f05-partner-api`](https://github.com/yanccprogramador/catraca-mvp/tree/feat/f05-partner-api), [`feat/f06-checkin`](https://github.com/yanccprogramador/catraca-mvp/tree/feat/f06-checkin) e [`feat/f07-cancellation`](https://github.com/yanccprogramador/catraca-mvp/tree/feat/f07-cancellation) — e integradas na `main` via merges `1ba3a39`, `a4f9618` e `6593cea`.
- **Decisão sobre PRs:** como a integração das waves foi concluída por merge local antes da autenticação do `gh` CLI, o GitHub não permite abrir PRs retroativos sem reescrever a `main`. Optou-se por manter o histórico da `main` intacto (sem force push), preservando os commits de merge e as branches publicadas no repositório remoto [`yanccprogramador/catraca-mvp`](https://github.com/yanccprogramador/catraca-mvp).

## Decisões técnicas

- **Arquitetura:** API em Fastify + TypeScript organizada em `routes -> controllers -> services -> repositories`; frontend em Vue 3 + TypeScript consumindo apenas a API.
- **Autenticação e sessão (R13):** cookie `catraca_session` (`HttpOnly`, `SameSite=Lax`, `path=/`) respaldado pela tabela `sessions`. Cadastro público cria exclusivamente `participant`; rotas de organizador isolam recursos por dono (outro organizador recebe `404`, participante/visitante recebem `403`).
- **Concorrência de lotação (R07):** compras da vitrine e da API de parceiros compartilham a mesma transação com `SELECT ... FOR UPDATE` na linha do evento, recontando ingressos `pending` e `confirmed` antes de inserir.
- **Gateway simulado e cancelamento:** decisões são aplicadas com `UPDATE` condicional (`status = 'pending'` e evento não `cancelled`), garantindo que respostas tardias (ex.: cartão final `0003` após cancelamento) sejam ignoradas.
- **Receita do painel (F08):** cada ingresso grava `price_cents` no momento da compra; o painel soma `price_cents` dos ingressos `confirmed` de ambos os canais, preservando a receita histórica mesmo após alterações de preço do evento.
