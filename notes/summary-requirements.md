# Obsidian Development Board - Summary Requirements

> **Gerado em:** 2026-05-02
> **Fontes analisadas:** 4 documentos
> **Confiança:** 0.96 (alta)
> **Escopo:** consolidacao de requisitos, decisoes, riscos e arquitetura para o plugin Obsidian Development Board

## Executive Summary

O produto definido nas anotacoes evoluiu de um quadro colaborativo para times para um plugin de produtividade individual dentro do Obsidian. O objetivo final e permitir que um unico usuario gerencie tarefas de trabalho e da vida pessoal com uma experiencia Kanban centrada em arquivos Markdown individuais, usando o cofre do Obsidian como fonte de verdade.

As decisoes mais estaveis apontam para uma arquitetura sem banco de dados externo, com persistencia em frontmatter YAML, interface em React, logica principal em TypeScript e operacao restrita a uma pasta configuravel do vault. O board deve priorizar captura rapida, edicao em modal, filtros fortes, rastreamento de esforco e relacao nativa com o restante do Second Brain via links do Obsidian.

## Source Index

| Fonte | Data | Papel na consolidacao |
|------|------|------------------------|
| `Notes 2026-05-02.md` | 2026-05-02 | visao inicial, stack, backlog de funcionalidades e pendencias |
| `Notes 2026-05-07.md` | 2026-05-07 | qualidade de entrega, publicacao e manutencao comunitaria |
| `Notes 2026-05-16.md` | 2026-05-16 | redefinicao do escopo para uso individual e decisoes arquiteturais principais |
| `Notes 2026-05-20.md` | 2026-05-20 | sintese executiva e consolidacao final de arquitetura e UX |

## 1. Key Decisions

### 1.1 Product Decisions

| ID | Decisao | Owner | Fonte | Status |
|----|---------|-------|-------|--------|
| D1 | O plugin sera focado em uso individual, nao colaborativo. | Desenvolvedor | Notes 2026-05-16 | Aprovada |
| D2 | O produto deve servir tanto para tarefas de trabalho quanto para demandas pessoais. | Desenvolvedor | Notes 2026-05-16 | Aprovada |
| D3 | O plugin sera disponibilizado para a comunidade do Obsidian. | Desenvolvedor | Notes 2026-05-07 | Aprovada |
| D4 | O board mantera uma coluna Backlog fixa como porta de entrada principal. | Desenvolvedor | Notes 2026-05-16 | Aprovada |
| D5 | O planning poker tradicional nao sera colaborativo, mas a estimativa de esforco sera mantida em formato adaptado individual. | Desenvolvedor | Notes 2026-05-16 | Aprovada |

### 1.2 Technical Decisions

| ID | Decisao | Owner | Fonte | Status |
|----|---------|-------|-------|--------|
| D6 | A persistencia usara arquivos Markdown individuais como fonte de verdade. | Desenvolvedor | Notes 2026-05-16, Notes 2026-05-20 | Aprovada |
| D7 | O estado de cada tarefa sera gravado no frontmatter YAML dos arquivos `.md`. | Desenvolvedor | Notes 2026-05-16, Notes 2026-05-20 | Aprovada |
| D8 | O plugin operara apenas dentro de uma pasta configurada do vault, em modo sandbox. | Desenvolvedor | Notes 2026-05-16, Notes 2026-05-20 | Aprovada |
| D9 | O arquivamento de tarefas sera fisico, movendo arquivos para subpastas cronologicas. | Desenvolvedor | Notes 2026-05-16, Notes 2026-05-20 | Aprovada |
| D10 | A stack principal sera Obsidian API, TypeScript, React e CSS. | Desenvolvedor | Notes 2026-05-02, Notes 2026-05-20 | Aprovada |
| D11 | O drag and drop sera implementado com `dnd-kit`. | Desenvolvedor | Notes 2026-05-16, Notes 2026-05-20 | Aprovada |
| D12 | O gerenciamento de estado sera feito com `Zustand`. | Desenvolvedor | Notes 2026-05-16, Notes 2026-05-20 | Aprovada |
| D13 | Relatorios e visualizacoes serao gerados com Mermaid. | Desenvolvedor | Notes 2026-05-16, Notes 2026-05-20 | Aprovada |

### 1.3 UX and Workflow Decisions

| ID | Decisao | Owner | Fonte | Status |
|----|---------|-------|-------|--------|
| D14 | Clicar em um card deve abrir um modal flutuante para edicao, sem sair do board. | Desenvolvedor | Notes 2026-05-16 | Aprovada |
| D15 | Deve existir captura rapida de tarefas via Command Palette, enviando novos itens ao Backlog. | Desenvolvedor | Notes 2026-05-16, Notes 2026-05-20 | Aprovada |
| D16 | As tarefas devem poder ser referenciadas em outras notas do Obsidian usando links nativos. | Desenvolvedor | Notes 2026-05-16, Notes 2026-05-20 | Aprovada |
| D17 | O board deve oferecer alternancia rapida de contexto entre Work e Life. | Desenvolvedor | Notes 2026-05-16, Notes 2026-05-20 | Aprovada |
| D18 | Cards filhos circulam normalmente no board, mas a tarefa pai consolida o andamento no modal. | Desenvolvedor | Notes 2026-05-20 | Aprovada |

## 2. Requirements

### 2.1 Functional Requirements

| ID | Requirement | Type | Priority | Source |
|----|-------------|------|----------|--------|
| FR-001 | O plugin deve exibir um board Kanban com as colunas Backlog, To Do, In Progress, Done e Blocked. | Functional | P0-Critical | Notes 2026-05-02, Notes 2026-05-20 |
| FR-002 | O usuario deve conseguir criar tarefas por meio de um modal/pop-up interativo. | Functional | P0-Critical | Notes 2026-05-02 |
| FR-003 | O usuario deve conseguir editar tarefas em um modal flutuante centralizado. | Functional | P0-Critical | Notes 2026-05-16 |
| FR-004 | O usuario deve conseguir mover tarefas entre colunas por drag and drop. | Functional | P0-Critical | Notes 2026-05-02, Notes 2026-05-20 |
| FR-005 | O plugin deve criar tarefas rapidamente via Command Palette e envia-las ao Backlog. | Functional | P1-High | Notes 2026-05-16, Notes 2026-05-20 |
| FR-006 | Cada tarefa deve possuir titulo, descricao, prioridade, data de criacao e data de vencimento. | Functional | P0-Critical | Notes 2026-05-02 |
| FR-007 | Cada tarefa deve possuir identificador unico gerado automaticamente. | Functional | P0-Critical | Notes 2026-05-02, Notes 2026-05-16 |
| FR-008 | Cada tarefa deve possuir tipo selecionavel entre Bug, Feature, Improvement e Task. | Functional | P1-High | Notes 2026-05-02 |
| FR-009 | Cada tarefa deve permitir comentarios associados e exibidos no board/modal. | Functional | P1-High | Notes 2026-05-02 |
| FR-010 | O sistema deve destacar tarefas vencidas visualmente. | Functional | P1-High | Notes 2026-05-02 |
| FR-011 | O sistema deve permitir excluir tarefas. | Functional | P1-High | Notes 2026-05-02 |
| FR-012 | O sistema deve permitir arquivar tarefas e restaura-las ou exclui-las permanentemente a partir de uma area de arquivados. | Functional | P1-High | Notes 2026-05-02 |
| FR-013 | O sistema deve marcar tarefas como bloqueadas, move-las para Blocked e permitir remover o bloqueio. | Functional | P0-Critical | Notes 2026-05-02, Notes 2026-05-20 |
| FR-014 | O sistema deve exibir um contador de dias desde a entrada da tarefa em In Progress. | Functional | P1-High | Notes 2026-05-02, Notes 2026-05-20 |
| FR-015 | O sistema deve permitir filtrar tarefas por status, prioridade, tipo, identificador, comentarios, tags e tarefas vinculadas. | Functional | P1-High | Notes 2026-05-02 |
| FR-016 | O sistema deve oferecer filtro mestre para separar contextos Work e Life. | Functional | P1-High | Notes 2026-05-16, Notes 2026-05-20 |
| FR-017 | O sistema deve permitir adicionar tags a tarefas. | Functional | P1-High | Notes 2026-05-02 |
| FR-018 | O sistema deve permitir vincular tarefas parentes e filhas. | Functional | P1-High | Notes 2026-05-02, Notes 2026-05-20 |
| FR-019 | O modal da tarefa pai deve listar as tarefas filhas em formato de checklist. | Functional | P1-High | Notes 2026-05-20 |
| FR-020 | Concluir uma tarefa filha deve refletir automaticamente no checklist da tarefa pai. | Functional | P1-High | Notes 2026-05-20 |
| FR-021 | Marcar a tarefa filha como concluida a partir do checklist da tarefa pai deve mover a filha para Done. | Functional | P1-High | Notes 2026-05-20 |
| FR-022 | O sistema deve impedir que uma tarefa pai seja movida para Done enquanto houver filhos pendentes. | Functional | P0-Critical | Notes 2026-05-20 |
| FR-023 | As tarefas devem poder ser referenciadas em outras notas do cofre por meio de links nativos do Obsidian. | Functional | P1-High | Notes 2026-05-16, Notes 2026-05-20 |
| FR-024 | Os nomes de arquivo das tarefas devem favorecer busca e referenciacao, por exemplo `TSK-042 - Titulo.md`. | Functional | P2-Medium | Notes 2026-05-16 |
| FR-025 | O sistema deve armazenar e exibir estimativas de esforco em story points adaptados ao uso individual. | Functional | P1-High | Notes 2026-05-16, Notes 2026-05-20 |
| FR-026 | O sistema pode somar story points por coluna para apoiar planejamento visual. | Functional | P2-Medium | Notes 2026-05-16 |
| FR-027 | O sistema deve classificar tarefas por nivel de energia mental exigida: Baixa, Media ou Alta. | Functional | P2-Medium | Notes 2026-05-16, Notes 2026-05-20 |

### 2.2 Non-Functional Requirements

| ID | Requirement | Type | Priority | Source |
|----|-------------|------|----------|--------|
| NFR-001 | O plugin deve seguir boas praticas de desenvolvimento para plugins do Obsidian. | Non-Functional | P0-Critical | Notes 2026-05-07 |
| NFR-002 | O uso da API do Obsidian deve ser eficiente e seguro. | Non-Functional | P0-Critical | Notes 2026-05-07 |
| NFR-003 | O plugin deve ser compativel com as versoes mais recentes do Obsidian. | Non-Functional | P0-Critical | Notes 2026-05-07 |
| NFR-004 | A experiencia de usuario deve ser intuitiva e agradavel. | Non-Functional | P0-Critical | Notes 2026-05-07 |
| NFR-005 | O codigo deve ser limpo e organizado. | Non-Functional | P1-High | Notes 2026-05-07 |
| NFR-006 | A entrega deve incluir documentacao clara e completa. | Non-Functional | P1-High | Notes 2026-05-07 |
| NFR-007 | A entrega deve incluir testes abrangentes. | Non-Functional | P1-High | Notes 2026-05-07 |
| NFR-008 | O plugin deve manter a pasta principal de tarefas leve, arquivando fisicamente itens concluidos em estrutura temporal. | Non-Functional | P1-High | Notes 2026-05-16, Notes 2026-05-20 |
| NFR-009 | A solucao deve evitar dependencia de bancos de dados opacos e privilegiar transparência em Markdown. | Non-Functional | P1-High | Notes 2026-05-16, Notes 2026-05-20 |

### 2.3 Constraints

| ID | Requirement | Type | Priority | Source |
|----|-------------|------|----------|--------|
| C-001 | O plugin deve ser construido sobre a API do Obsidian. | Constraint | P0-Critical | Notes 2026-05-02 |
| C-002 | O desenvolvimento deve usar TypeScript. | Constraint | P0-Critical | Notes 2026-05-02 |
| C-003 | A interface deve usar React e CSS. | Constraint | P1-High | Notes 2026-05-02 |
| C-004 | O plugin nao deve espalhar arquivos por multiplos diretorios fora da pasta configurada. | Constraint | P0-Critical | Notes 2026-05-16, Notes 2026-05-20 |
| C-005 | O produto nao deve depender de arquitetura multiusuario ou sincronizacao colaborativa. | Constraint | P0-Critical | Notes 2026-05-16 |
| C-006 | O produto nao deve depender de banco de dados local externo como SQLite ou IndexedDB como fonte principal. | Constraint | P1-High | Notes 2026-05-20 |

### 2.4 Assumptions

| ID | Requirement | Type | Priority | Source |
|----|-------------|------|----------|--------|
| A-001 | O usuario central e um desenvolvedor que usa Obsidian como second brain pessoal. | Assumption | P1-High | Notes 2026-05-16 |
| A-002 | O vault ja e o ambiente principal de organizacao de vida e trabalho do usuario. | Assumption | P1-High | Notes 2026-05-16 |
| A-003 | A referencia cruzada com outras notas e um fluxo importante de uso diario. | Assumption | P1-High | Notes 2026-05-16 |

## 3. Architecture

### 3.1 High-Level Architecture

```text
Obsidian Vault
   |
   +-- Pasta Configurada de Tarefas
         |
         +-- Arquivos Markdown Individuais (.md)
         |      +-- Frontmatter YAML como estado da tarefa
         |      +-- Conteudo Markdown complementar
         |
         +-- Plugin Obsidian Development Board
                +-- Leitura/escrita via Obsidian API
                +-- Estado de interface com Zustand
                +-- Renderizacao do board com React
                +-- Drag and drop com dnd-kit
                +-- Relatorios com Mermaid
                +-- Modal de criacao/edicao
                +-- Filtros e context switcher
         |
         +-- Archive/YYYY/MM/
                +-- Tarefas arquivadas movidas fisicamente
```

### 3.2 Component Details

**Componente:** Persistencia de tarefas

- Tecnologia: arquivos Markdown individuais com frontmatter YAML
- Proposito: armazenar estado transparente, portavel e nativo ao Obsidian
- Racional: evita banco de dados opaco e preserva interoperabilidade com o ecossistema do vault
- Alternativas rejeitadas: banco local externo; arquivo central unico como fonte principal

**Componente:** Board Kanban

- Tecnologia: React + CSS + Obsidian API
- Proposito: visualizar e manipular o fluxo das tarefas
- Racional: React atende bem a composicao da UI do board; CSS controla a camada visual; integracao direta com o plugin

**Componente:** Drag and drop

- Tecnologia: `dnd-kit`
- Proposito: mover cards entre colunas e alterar status
- Racional: biblioteca moderna, leve e adequada ao fluxo esperado

**Componente:** Estado da UI

- Tecnologia: `Zustand`
- Proposito: coordenar filtros, cards carregados, modal e atualizacoes do board
- Racional: modelo leve, simples e suficiente para um plugin single-player

**Componente:** Relatorios

- Tecnologia: Mermaid
- Proposito: gerar graficos e fluxos sem inflar a distribuicao do plugin
- Racional: integra bem com markdown e exportacao textual

### 3.3 Suggested Task Schema

```yaml
---
id: TSK-042
title: Configurar Permissoes S3
status: Backlog
type: Feature
priority: High
story_points: 5
energy_level: Alta
created_at: 2026-05-02
due_date: 2026-05-12
blocked: false
tags:
  - work
  - aws
context: Work
parent: TSK-010
archived: false
comments:
  - "Validar politica minima de acesso"
---
```

### 3.4 Workflow Model

1. Tarefa e criada via modal ou Command Palette.
2. Arquivo Markdown individual e gerado na pasta configurada.
3. Card entra na coluna Backlog.
4. Usuario move a tarefa para To Do ou In Progress conforme planejamento.
5. Ao entrar em In Progress, inicia-se o contador de dias.
6. Se houver impedimento, o card pode ser movido para Blocked e destacado visualmente.
7. Ao concluir, o card vai para Done.
8. Quando arquivado, o arquivo e movido para `Archive/YYYY/MM/`.

## 4. Action Items

- [ ] **Owner: TBD**: Definir o schema final do frontmatter para tarefas, incluindo dependencias, comentarios e metadados de contexto. (Due: TBD, Source: consolidado)
- [ ] **Owner: TBD**: Confirmar o formato final de `story_points` e as regras de exibicao/soma por coluna. (Due: TBD, Source: Notes 2026-05-16)
- [ ] **Owner: TBD**: Definir como os comentarios serao persistidos no frontmatter ou no corpo do markdown. (Due: TBD, Source: Notes 2026-05-02)
- [ ] **Owner: TBD**: Especificar como sera a configuracao da pasta sandbox dentro do vault. (Due: TBD, Source: Notes 2026-05-16, Notes 2026-05-20)
- [ ] **Owner: TBD**: Modelar o comportamento de arquivamento e restauracao fisica de arquivos. (Due: TBD, Source: Notes 2026-05-16, Notes 2026-05-20)
- [ ] **Owner: TBD**: Definir o comportamento detalhado do modal de edicao e criacao. (Due: TBD, Source: Notes 2026-05-16)
- [ ] **Owner: TBD**: Planejar documentacao, testes e estrategia de release para a comunidade do Obsidian. (Due: TBD, Source: Notes 2026-05-07)

## 5. Blockers & Risks

| ID | Type | Description | Impact | Owner | Mitigation |
|----|------|-------------|--------|-------|------------|
| R1 | Risk | O schema de dados ainda nao esta formalizado, o que pode gerar retrabalho na persistencia e na UI. | HIGH | TBD | Definir contrato unico de frontmatter antes de implementar telas principais. |
| R2 | Risk | Comentarios, dependencias e checklist pai-filho podem gerar frontmatter complexo ou pouco ergonomico. | HIGH | TBD | Decidir cedo o que fica no YAML e o que fica no corpo da nota. |
| R3 | Risk | O uso da API do Obsidian pode limitar comportamentos de UI ou movimentacao de arquivos conforme as expectativas iniciais. | MED | TBD | Validar cedo as operacoes de leitura, escrita e move dentro do vault. |
| R4 | Risk | Compatibilidade com versoes recentes do Obsidian pode exigir cuidado com APIs e empacotamento do plugin. | MED | TBD | Manter testes manuais/automatizados nas versoes alvo. |
| R5 | Risk | A ambicao funcional cresceu ao longo das notas e pode inflar o escopo inicial. | HIGH | TBD | Priorizar MVP com board, persistencia, modal e filtros essenciais. |
| R6 | Blocker | Nao ha definicao final sobre relatorios, incluindo quais graficos Mermaid serao realmente entregues no MVP. | MED | TBD | Tratar relatorios como fase posterior, se necessario. |
| R7 | Risk | Cross-referencing depende de convencao de nomes e IDs consistente para nao degradar a experiencia de busca do Obsidian. | MED | TBD | Congelar padrao de nomenclatura antes da criacao automatica de arquivos. |

## 6. Open Questions

| ID | Question | Context | Proposed Owner | Priority |
|----|----------|---------|----------------|----------|
| Q1 | Qual sera o schema final do frontmatter para comentarios, historico e dependencias? | Ha varios metadados previstos, mas sem contrato final. | TBD | HIGH |
| Q2 | Comentarios devem ser armazenados no YAML, no corpo da nota ou em ambos? | As notas exigem comentarios, mas nao definem formato de persistencia. | TBD | HIGH |
| Q3 | O campo de energia entra no MVP ou fica para uma fase posterior? | Ele aparece como melhoria relevante, mas nao esta presente no rascunho inicial. | TBD | MED |
| Q4 | Story points por coluna serao apenas exibidos ou tambem usados em filtros e regras de planejamento? | A ideia foi sugerida, mas nao consolidada como obrigatoria. | TBD | MED |
| Q5 | Como o modal deve equilibrar edicao rapida versus acesso a conteudo markdown mais rico? | A decisao do modal foi tomada, mas a profundidade da edicao ainda nao foi detalhada. | TBD | MED |
| Q6 | Quais relatorios Mermaid sao obrigatorios no produto inicial? | Relatorios foram mencionados, mas sem definicao fechada. | TBD | LOW |
| Q7 | Existe necessidade de suporte a subtarefas em mais de um nivel ou apenas relacao pai-filho simples? | A sintese cobre pai-filho, mas nao aprofunda hierarquias maiores. | TBD | MED |

## 7. Next Steps & Timeline

### Immediate

1. Formalizar o modelo de dados da tarefa no frontmatter.
2. Definir o escopo do MVP com prioridades P0 e P1.
3. Especificar a pasta sandbox configuravel e a estrategia de arquivamento.
4. Desenhar o fluxo do modal de criacao/edicao.

### Short-Term

1. Implementar persistencia baseada em Markdown individual.
2. Implementar board Kanban com colunas fixas e drag and drop.
3. Implementar filtros principais e marcacao de bloqueio.
4. Implementar cross-referencing com convencao de IDs e nomes de arquivo.
5. Estruturar testes, documentacao e plano de release publico.

### Suggested Milestones

| Marco | Descricao | Owner |
|------|-----------|-------|
| M1 | Schema de tarefa aprovado | TBD |
| M2 | Persistencia e leitura/escrita funcionando no vault | TBD |
| M3 | Board com drag and drop operacional | TBD |
| M4 | Modal de criacao/edicao e filtros essenciais entregues | TBD |
| M5 | Arquivamento, dependencias pai-filho e polish de release | TBD |

## 8. Implicit Signals & Product Interpretation

| Signal | Source | Context | Actionable Insight |
|--------|--------|---------|-------------------|
| Reducao de escopo colaborativo | Notes 2026-05-16 | O desenvolvedor rejeita explicitamente a necessidade de compartilhamento em equipe. | Evitar qualquer arquitetura multiusuario no MVP. |
| Forte preferencia por transparência dos dados | Notes 2026-05-16, Notes 2026-05-20 | Ha insistencia em Markdown individual e rejeicao de banco opaco. | Tratar o arquivo `.md` como artefato principal do sistema. |
| Sensibilidade a poluicao do vault | Notes 2026-05-16 | O usuario nao quer varios diretorios espalhados. | Tornar a pasta sandbox obrigatoria e previsivel. |
| Necessidade de integracao com o Second Brain | Notes 2026-05-16 | O usuario quer referenciar tarefas fora do board. | Garantir IDs e filenames estaveis, legiveis e pesquisaveis. |
| Preocupacao com foco cognitivo | Notes 2026-05-16, Notes 2026-05-20 | Separacao Work/Life e backlog como caixa de entrada. | Priorizar filtros de contexto e higiene visual do quadro. |
| Preocupacao com qualidade de distribuicao | Notes 2026-05-07 | Documentacao, codigo limpo, testes e suporte foram explicitados. | Incluir preparacao para release como parte do escopo tecnico. |

## 9. Stakeholders & Roles

| Name | Role | Responsibilities | Communication Preference |
|------|------|------------------|-------------------------|
| Desenvolvedor | Product owner, usuario final e principal decisor | definir escopo, validar UX, priorizar requisitos e aprovar arquitetura | notas locais e iteracao direta no projeto |
| Comunidade Obsidian | audiencia de release | uso publico, feedback, adocao e reporte de problemas | documentacao, repositorio e canais da comunidade |

### Simplified RACI

| Decision/Task | Responsible | Accountable | Consulted | Informed |
|---------------|-------------|-------------|-----------|----------|
| Definir schema de tarefas | Desenvolvedor | Desenvolvedor | TBD | Comunidade futura |
| Priorizar MVP | Desenvolvedor | Desenvolvedor | TBD | Comunidade futura |
| Implementar plugin | TBD | Desenvolvedor | TBD | Comunidade futura |
| Preparar release publico | TBD | Desenvolvedor | Comunidade Obsidian | Usuarios potenciais |

## 10. Metrics & Success Criteria

| Metric | Target | Baseline | Owner | Measurement Method |
|--------|--------|----------|-------|-------------------|
| Criacao rapida de tarefa | Nova tarefa criada com baixo atrito e enviada ao Backlog | Nao definido | TBD | validacao manual de fluxo via Command Palette e modal |
| Clareza do board | Usuario consegue distinguir rapidamente Backlog, To Do, In Progress, Done e Blocked | Nao definido | TBD | teste manual de UX |
| Integridade dos dados | Toda alteracao relevante no card reflete corretamente no arquivo Markdown | Nao definido | TBD | testes automatizados e inspeção do frontmatter |
| Arquivamento limpo | Arquivos concluidos saem da pasta principal e vao para `Archive/YYYY/MM/` sem perda de dados | Nao definido | TBD | testes de movimentacao de arquivos |
| Qualidade de release | Plugin com documentacao, testes e organizacao adequados para publicacao | Nao definido | TBD | checklist de release |

## MVP Recommendation

Para reduzir risco e evitar inflacao prematura de escopo, o MVP recomendado deve incluir apenas:

1. Persistencia em arquivos Markdown individuais com frontmatter.
2. Board com colunas Backlog, To Do, In Progress, Done e Blocked.
3. Criacao e edicao de tarefas por modal.
4. Drag and drop com atualizacao de status.
5. Identificador unico, tipo, prioridade, datas, tags e contexto Work/Life.
6. Arquivamento fisico basico.
7. Cross-referencing via nomes de arquivo e IDs consistentes.

Itens como relatorios Mermaid avancados, soma de story points por coluna e automacoes mais sofisticadas de dependencias podem entrar na fase seguinte caso o MVP estabilize bem.

## Decision Log by Date

| Data | Evolucao |
|------|----------|
| 2026-05-02 | Escopo inicial com Kanban + Scrum, foco amplo de funcionalidades, possibilidade de colaboracao e varios metadados. |
| 2026-05-07 | Inclusao de requisitos de qualidade, testes, documentacao e plano de lancamento publico. |
| 2026-05-16 | Pivot forte para uso individual, markdown por tarefa, sandbox, arquivamento fisico, contexto Work/Life, modal e cross-referencing. |
| 2026-05-20 | Consolidacao executiva da arquitetura e formalizacao da logica pai-filho e UX central. |

## Final Consolidated Direction

O Obsidian Development Board deve ser tratado como um plugin de gerenciamento pessoal agil, focado em clareza operacional, transparencia dos dados e integracao organica com o vault do usuario. O requisito mais importante nao e apenas exibir um Kanban, mas fazer isso sem romper a filosofia do Obsidian: arquivos legiveis, links nativos, baixo atrito e controle local total.