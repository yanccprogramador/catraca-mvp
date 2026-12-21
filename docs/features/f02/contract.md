# F02 — Contrato

## Pré-requisitos

`./scripts/up.sh` executado.

## Itens

- F02-I1: `GET http://localhost:5173/` responde e a vitrine não exige login.
- F02-I2: `POST /api/auth/register` com nome, e-mail novo e senha cria participante; `POST /api/auth/login` cria sessão; `POST /api/auth/logout` encerra a sessão.
- F02-I3: não existe formulário nem rota que cadastre organizador.
- F02-I4: participante autenticado e visitante recebem recusa em `GET /api/organizer/events`, sem lista de eventos.
- F02-I5: login de `org-a@catraca.local` autentica o organizador A.

## Mapeamento

| Critério | Item |
|---|---|
| F02-C1 | F02-I1 |
| F02-C2 | F02-I2 |
| F02-C3 | F02-I3 |
| F02-C4 | F02-I4 |
| F02-X-F01 | F02-I5 |
