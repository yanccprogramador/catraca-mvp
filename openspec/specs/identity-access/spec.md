# identity-access Specification

## Purpose

Define quem usa a Catraca, como participante e organizador entram e saem, e impede que um organizador, um participante ou um visitante acesse a gestão de evento alheio.

## Requirements

### Requirement: Papéis de uso
O sistema SHALL reconhecer visitante sem login, participante com conta própria, organizador com conta vinda somente da seed e parceiro autenticado por chave. O produto MUST NOT oferecer cadastro de organizador.

#### Scenario: Visitante vê a vitrine
- **WHEN** um visitante abre a vitrine sem estar autenticado
- **THEN** o sistema exibe os eventos publicados e não cancelados

#### Scenario: Organizador não se cadastra
- **WHEN** alguém tenta criar uma conta de organizador pelo produto
- **THEN** o sistema não oferece esse cadastro e as contas de organizador existentes são apenas as da seed

### Requirement: Conta e sessão do participante
O participante SHALL criar a própria conta com nome, e-mail e senha, entrar e sair. Depois de autenticado, MUST conseguir comprar ingressos e ver os próprios ingressos.

#### Scenario: Cadastro, entrada e saída
- **WHEN** uma pessoa cria uma conta de participante, entra e depois sai
- **THEN** a conta passa a existir, a sessão autenticada é criada na entrada e encerrada na saída

### Requirement: Isolamento da área do organizador
Cada organizador SHALL ver e operar somente os próprios eventos, inclusive quando abre diretamente o endereço da página de gestão de um evento de outro organizador. Participante e visitante MUST NOT acessar a área de organizador. (R13)

#### Scenario: Lista não mostra evento alheio
- **WHEN** o organizador B abre a lista de eventos da área de organizador
- **THEN** a lista não mostra nenhum evento do organizador A

#### Scenario: Endereço direto de evento alheio
- **WHEN** o organizador B, o participante da seed ou um visitante abre o endereço da página de gestão de um evento do organizador A
- **THEN** a resposta não exibe nome, números, ingressos nem qualquer outro dado desse evento

#### Scenario: Participante e visitante fora da área
- **WHEN** um participante autenticado ou um visitante tenta abrir a área de organizador
- **THEN** o sistema recusa o acesso e não exibe dados de gestão
