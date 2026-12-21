# Catraca

## Comandos

- Subir: `./scripts/up.sh`
- Derrubar: `./scripts/down.sh`
- Gates: `./scripts/gates.sh`

`$WEB` é `http://localhost:5173`. `$API` é `http://localhost:3080`.

## Regras

- A API é Fastify em TypeScript, em rotas, controllers, serviços e repositories.
- A interface é Vue com TypeScript e só chama a API.
- Compra, check-in, cancelamento e painel usam o mesmo banco.
- A lotação é protegida por transação e `SELECT ... FOR UPDATE` na linha do evento.
- O gateway simulado é o modo padrão. `GATEWAY_FAST` não pode estar ligado no fluxo do avaliador.
- Quem implementa uma feature não avalia essa feature. Cada avaliação grava um relatório novo.
- Relatório de avaliação commitado não é alterado.

## Mapa dos artefatos

- PRD: `docs/prd.md`
- Estado: `docs/project-state.json`
- Spec, plano, contrato e avaliações: `docs/features/<id>/`
- OpenSpec: specs principais em `openspec/specs/`; change arquivada em `openspec/changes/archive/2026-12-21-catraca-mvp/`
