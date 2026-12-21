# F01 — Contrato

## Pré-requisitos

Docker, Git e Node.js LTS. Repositório clonado. Nenhuma variável `GATEWAY_FAST`.

## Itens

- F01-I1: `./scripts/up.sh` termina com sucesso e `curl -sf http://localhost:5173` e `curl -sf http://localhost:3080/health` respondem.
- F01-I2: depois de `./scripts/down.sh`, as portas 5173 e 3080 não respondem e nenhum container `catraca` segue em execução. Uma nova `./scripts/up.sh` volta a responder.
- F01-I3: rodar a seed duas vezes não falha e o banco tem exatamente as três contas da seed.
- F01-I4: `./scripts/gates.sh` termina com código 0.
- F01-I5: uma compra com cartão `4111111111110001` no modo padrão é aceita e o gateway responde entre 2 e 5 segundos.

## Mapeamento

| Critério | Item |
|---|---|
| F01-C1 | F01-I1 |
| F01-C2 | F01-I2 |
| F01-C3 | F01-I3 |
| F01-C4 | F01-I4 |
| F01-C5 | F01-I5 |
