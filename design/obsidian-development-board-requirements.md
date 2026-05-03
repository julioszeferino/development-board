# Obsidian Development Board - Requisitos Tecnicos

Fonte unica analisada: `notes/summary-requirements.md`
Escopo: plugin individual para Obsidian com board Kanban baseado em arquivos Markdown.

## 1. Requisitos Funcionais Relevantes

- FR-001: Exibir board Kanban com colunas fixas `Backlog`, `To Do`, `In Progress`, `Done` e `Blocked`.
- FR-002: Criar tarefas via modal interativo.
- FR-003: Editar tarefas em modal flutuante sem sair do board.
- FR-004: Mover tarefas entre colunas por drag and drop com persistencia imediata no arquivo.
- FR-005: Criar tarefas rapidamente via Command Palette, sempre entrando em `Backlog`.
- FR-006: Persistir em cada tarefa os campos minimos `title`, `description`, `priority`, `created_at` e `due_date`.
- FR-007: Gerar identificador unico automatico por tarefa no formato `TSK-NNN`.
- FR-013: Permitir marcar e desmarcar bloqueio, refletindo em `Blocked`.
- FR-014: Exibir contador de dias desde a entrada em `In Progress`.
- FR-015: Filtrar por status, prioridade, tipo, id, comentarios, tags e tarefas vinculadas.
- FR-016: Alternar contexto mestre entre `Work` e `Life`.
- FR-018: Relacionar tarefas pai e filhas.
- FR-019: Exibir filhas no modal da tarefa pai como checklist.
- FR-020: Sincronizar conclusao da filha com o checklist da tarefa pai.
- FR-021: Marcar filha como concluida no checklist deve mover a filha para `Done`.
- FR-022: Impedir conclusao da tarefa pai enquanto existir filha pendente.
- FR-023: Permitir referenciar tarefas em outras notas com links nativos do Obsidian.
- FR-024: Nomear arquivo de tarefa para busca e referencia, ex.: `TSK-042 - Titulo.md`.
- FR-025: Armazenar estimativa de esforco em story points.
- FR-027: Classificar energia mental requerida em `Baixa`, `Media`, `Alta`.

## 2. Schemas TypeScript das Tasks

```ts
type TaskStatus = 'Backlog' | 'To Do' | 'In Progress' | 'Done' | 'Blocked';
type TaskType = 'Bug' | 'Feature' | 'Improvement' | 'Task';
type TaskPriority = 'Low' | 'Medium' | 'High';
type TaskContext = 'Work' | 'Life';
type EnergyLevel = 'Baixa' | 'Media' | 'Alta';

interface TaskComment {
  text: string;
}

interface TaskFrontmatter {
  id: string;
  title: string;
  status: TaskStatus;
  type?: TaskType;
  priority: TaskPriority;
  description?: string;
  story_points?: number;
  energy_level?: EnergyLevel;
  created_at: string;
  due_date?: string;
  in_progress_at?: string;
  blocked: boolean;
  tags?: string[];
  context: TaskContext;
  parent?: string;
  children?: string[];
  archived: boolean;
  comments?: TaskComment[];
}

interface TaskDocument {
  path: string;
  fileName: string;
  frontmatter: TaskFrontmatter;
  body: string;
}
```

## 3. Stack e Decisoes Tecnologicas

- Core: Obsidian API + TypeScript.
- UI: React + CSS.
- Estado de interface: Zustand.
- Drag and drop: dnd-kit.
- Persistencia: um arquivo Markdown por tarefa com frontmatter YAML como fonte de verdade.
- Escopo de IO: somente pasta configurada do vault, sem espalhar arquivos fora do sandbox.
- Arquivamento: mover fisicamente para `Archive/YYYY/MM/`.
- Relatorios/visualizacoes: Mermaid.
- Output principal: `.md` com YAML frontmatter e corpo Markdown complementar.
- Integracao: links nativos do Obsidian entre tarefas e outras notas.
- Restricoes: sem multiusuario, sem sincronizacao colaborativa, sem SQLite/IndexedDB como fonte principal.
- Validacao necessaria no dominio: status enumerado, id unico, pai nao conclui com filha pendente, contexto limitado a `Work|Life`, operacoes restritas a pasta configurada.

## 4. Criterios de Aceite Mensuraveis

- CA-01: Ao abrir o board, as 5 colunas fixas devem aparecer em 100% das execucoes e carregar apenas tarefas da pasta configurada.
- CA-02: Criar tarefa via modal ou Command Palette deve gerar 1 arquivo `.md` com frontmatter valido e `status: Backlog` em uma unica operacao do usuario.
- CA-03: Todo arquivo criado deve conter `id`, `title`, `priority`, `created_at`, `context` e `blocked` preenchidos; taxa aceitavel de omissao: 0%.
- CA-04: Mover um card por drag and drop deve atualizar o `status` no arquivo e manter o novo estado apos recarregar o plugin em 100% dos testes do fluxo.
- CA-05: Quando `due_date < hoje` e `status != Done`, a tarefa deve aparecer visualmente como vencida em 100% dos casos.
- CA-06: Ao entrar em `In Progress`, o sistema deve registrar `in_progress_at` e exibir contador de dias inteiros decorridos; erro aceitavel: 0 dias.
- CA-07: Marcar uma tarefa como bloqueada deve move-la para `Blocked`; remover o bloqueio deve permitir retorno a outro status sem perda de dados em 100% dos testes.
- CA-08: Aplicar filtro por `status`, `priority`, `type`, `id`, `tags`, `comments` ou vinculos deve reduzir o conjunto exibido somente aos cards correspondentes; falsos positivos aceitaveis: 0.
- CA-09: Alternar `Work` e `Life` deve atualizar a visao do board sem exibir tarefas do outro contexto; vazamento aceitavel: 0 cards.
- CA-10: Se existir ao menos 1 filha nao concluida, a tarefa pai nao pode ser movida para `Done`; bloqueio deve ocorrer em 100% das tentativas.
- CA-11: Concluir uma filha pelo checklist da tarefa pai deve atualizar o checklist e mover a filha para `Done` no mesmo ciclo de interacao em 100% dos testes.
- CA-12: Arquivar tarefa deve mover o arquivo para `Archive/YYYY/MM/` sem duplicacao e sem alterar o `id`; divergencia aceitavel: 0 arquivos.
- CA-13: Toda tarefa deve ser referenciavel por link nativo do Obsidian usando nome de arquivo padronizado `TSK-NNN - Titulo.md` em 100% das novas criacoes.