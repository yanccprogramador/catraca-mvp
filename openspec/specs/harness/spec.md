# harness Specification

## Purpose

Garante que o produto sobe, cai e é verificado por comandos únicos, com seed idempotente e gateway simulado, sem depender de passos manuais.

## Requirements

### Requirement: Subida em um comando
O sistema SHALL subir o produto completo a partir de um clone limpo com um único comando, deixando a interface e a API de parceiros acessíveis e a seed carregada, sem nenhum outro passo.

#### Scenario: Clone limpo
- **WHEN** o avaliador clona o repositório e executa o comando de subida documentado no README
- **THEN** a interface Vue responde no endereço `$WEB` e a API Fastify, inclusive a API de parceiros, responde no endereço `$API` com a seed já carregada

#### Scenario: Nova subida depois de derrubar
- **WHEN** o ambiente é derrubado e o comando de subida é executado de novo
- **THEN** o produto sobe sem erro e as credenciais da seed continuam válidas

### Requirement: Derrubada completa
O sistema SHALL encerrar, com um único comando, tudo o que a subida iniciou.

#### Scenario: Nada permanece em execução
- **WHEN** o comando de derrubada é executado
- **THEN** nenhuma porta aberta pela subida responde e nenhum container do projeto continua em execução

### Requirement: Gates automatizados
O sistema SHALL oferecer um comando de gates que executa os testes automatizados e as verificações do projeto, e esse comando MUST passar na branch `main`.

#### Scenario: Gates na main
- **WHEN** o comando de gates é executado na `main`
- **THEN** os testes automatizados rodam e o comando termina com sucesso

### Requirement: Seed idempotente
A seed SHALL criar dois organizadores e um participante e MUST poder ser executada de novo sem erro e sem duplicar essas contas.

#### Scenario: Seed repetida
- **WHEN** a seed é executada duas vezes seguidas
- **THEN** a segunda execução termina sem erro e continua existindo exatamente um organizador A, um organizador B e um participante da seed

### Requirement: Gateway simulado por padrão
O modo padrão do produto SHALL usar o gateway de pagamento simulado e MUST vender sem nenhuma chave real de pagamento.

#### Scenario: Venda sem chave real
- **WHEN** o produto sobe no modo padrão e uma compra é feita com um cartão de teste do brief
- **THEN** a compra é aceita e o gateway simulado responde conforme o final do cartão, sem exigir chave de pagamento

### Requirement: Atraso do gateway configurável só fora do modo padrão
O ambiente de testes MAY reduzir o atraso do gateway simulado. O modo padrão, usado pelo avaliador, MUST manter os intervalos do brief: finais 0001 e 0002 entre 2 e 5 segundos, finais 0003 e 0004 entre 30 e 40 segundos, e qualquer outro final recusado entre 2 e 5 segundos.

#### Scenario: Modo padrão preserva o atraso do brief
- **WHEN** uma compra no modo padrão usa um cartão de final 0001
- **THEN** o gateway responde aprovado entre 2 e 5 segundos depois do início da compra
