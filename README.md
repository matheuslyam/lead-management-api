# Lead Management API

API REST para gerenciamento de leads de vendas, construída com Node.js, TypeScript e PostgreSQL. O projeto cobre o ciclo completo de um lead — criação, consulta e atualização de status — com validação de entrada, tratamento centralizado de erros e testes de integração contra banco real.

---

## Objetivo

Demonstrar domínio sobre a construção de uma API back-end funcional, testável e organizada por responsabilidades, partindo do zero: escolha e configuração de stack, modelagem de banco de dados, organização de código por responsabilidade, tratamento de erros previsíveis e escrita de testes que realmente exercitam o comportamento do sistema.

---

## Stack

| Camada | Tecnologia |
| --- | --- |
| Runtime | Node.js (ESM) |
| Linguagem | TypeScript 6, modo `strict` |
| Framework HTTP | Express 5 |
| Banco de dados | PostgreSQL |
| Driver de banco | `pg` (node-postgres) com connection pool |
| Variáveis de ambiente | `dotenv` |
| Testes | Jest 30 + Supertest |
| Compilação TS em dev | `tsx watch` |
| Build de produção | `tsc` |

---

## Estrutura do projeto

```text
lead-management-api/
├── src/
│   ├── server.ts               # Bootstrap: valida DB e inicia o servidor
│   ├── app.ts                  # Monta a aplicação Express (rotas + middlewares)
│   ├── config/
│   │   └── index.ts            # Lê e valida variáveis de ambiente
│   ├── db/
│   │   └── pg.ts               # Pool de conexão, wrapper de query e helpers
│   └── http/
│       ├── routes/
│       │   └── leads.ts        # Handlers dos 3 endpoints de leads
│       └── middlewares/
│           └── error-handler.ts # Middleware de erro centralizado (traduz códigos pg)
├── migrations/
│   └── 001_create_leads_table.sql
├── tests/
│   └── leads.test.ts           # Testes de integração contra banco de teste real
├── .env.example
├── .env.test.example
├── jest.config.cjs
├── tsconfig.json
└── package.json
```

---

## Setup

### Pré-requisitos

- Node.js 20+
- PostgreSQL rodando localmente (ou via Docker)

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

```bash
cp .env.example .env
cp .env.test.example .env.test
```

Edite os dois arquivos com as suas credenciais (ver seção abaixo).

### 3. Criar os bancos de dados

```sql
CREATE DATABASE lead_management;
CREATE DATABASE lead_management_test;
```

### 4. Rodar a migration

A migration usa `gen_random_uuid()`, que depende da extensão `pgcrypto`. Execute os comandos abaixo **nos dois bancos** (desenvolvimento e teste):

```bash
# Banco de desenvolvimento
psql -U seu_usuario -d lead_management -c 'CREATE EXTENSION IF NOT EXISTS "pgcrypto";'
psql -U seu_usuario -d lead_management -f migrations/001_create_leads_table.sql

# Banco de teste
psql -U seu_usuario -d lead_management_test -c 'CREATE EXTENSION IF NOT EXISTS "pgcrypto";'
psql -U seu_usuario -d lead_management_test -f migrations/001_create_leads_table.sql
```

---

## Variáveis de ambiente

O arquivo `src/config/index.ts` lê o `.env` correspondente ao ambiente (`NODE_ENV`). Se `DATABASE_URL` não estiver definida, a aplicação **falha imediatamente na inicialização** — intencional para evitar erros silenciosos em produção.

### `.env` (desenvolvimento)

```env
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/lead_management
```

### `.env.test` (testes automatizados)

```env
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/lead_management_test
```

> O banco de teste é separado do banco de desenvolvimento para que os testes possam truncar tabelas livremente sem afetar dados reais.

---

## Banco de dados e migration

A tabela `leads` é criada pela migration `001_create_leads_table.sql`:

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE leads (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name       TEXT        NOT NULL,
    email      TEXT        NOT NULL UNIQUE,
    status     TEXT        NOT NULL DEFAULT 'new'
                           CHECK (status IN ('new', 'contacted', 'qualified', 'lost')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**Decisões de modelagem:**

- `UUID` gerado no banco com `gen_random_uuid()` — evita colisão e não expõe sequência incremental.
- `UNIQUE` em `email` é enforced pelo banco, não pela aplicação — mais robusto e sem race condition.
- `CHECK constraint` em `status` garante integridade de domínio a nível de banco.
- `TIMESTAMPTZ` em vez de `TIMESTAMP` — armazena com fuso horário, comportamento correto para sistemas distribuídos.

---

## Comandos

```bash
# Desenvolvimento com hot-reload
npm run dev

# Build de produção
npm run build

# Iniciar versão compilada
npm start

# Rodar todos os testes
npm test
```

---

## Endpoints

### `GET /health`

Verifica se a API está no ar.

#### Resposta `200`

```json
{ "status": "ok", "database": "ok" }
```

> `database: "ok"` reflete a verificação feita no startup — esta rota não executa nenhuma query ao banco por request.

---

### `POST /leads`

Cria um novo lead.

#### Body

```json
{ "name": "Ana Paula", "email": "ana@empresa.com" }
```

#### Resposta `201`

```json
{
  "id": "a1b2c3d4-...",
  "name": "Ana Paula",
  "email": "ana@empresa.com",
  "status": "new",
  "created_at": "2026-06-22T20:00:00.000Z",
  "updated_at": "2026-06-22T20:00:00.000Z"
}
```

| Situação | Status | Corpo |
| --- | --- | --- |
| `name` ou `email` vazio / ausente | `400` | `{ "error": "name and email are required" }` |
| E-mail já cadastrado | `409` | `{ "error": "email already exists" }` |

---

### `GET /leads/:id`

Retorna os dados de um lead pelo UUID.

#### Resposta `200`

```json
{
  "id": "a1b2c3d4-...",
  "name": "Ana Paula",
  "email": "ana@empresa.com",
  "status": "new",
  "created_at": "2026-06-22T20:00:00.000Z",
  "updated_at": "2026-06-22T20:00:00.000Z"
}
```

| Situação | Status | Corpo |
| --- | --- | --- |
| ID não é UUID válido | `400` | `{ "error": "invalid id" }` |
| Lead não encontrado | `404` | `{ "error": "Lead not found" }` |

---

### `PATCH /leads/:id/status`

Atualiza o status de um lead. Valores aceitos: `new`, `contacted`, `qualified`, `lost`.

#### Body

```json
{ "status": "qualified" }
```

#### Resposta `200`

```json
{
  "id": "a1b2c3d4-...",
  "name": "Ana Paula",
  "email": "ana@empresa.com",
  "status": "qualified",
  "created_at": "2026-06-22T20:00:00.000Z",
  "updated_at": "2026-06-22T20:01:00.000Z"
}
```

| Situação | Status | Corpo |
| --- | --- | --- |
| ID não é UUID válido | `400` | `{ "error": "invalid id" }` |
| Status fora dos valores permitidos | `400` | `{ "error": "invalid status value" }` |
| Lead não encontrado | `404` | `{ "error": "Lead not found" }` |

---

## Testes

Os testes são de **integração** — não usam mocks do banco. Eles sobem o app Express real via Supertest e fazem queries em um banco PostgreSQL dedicado (`lead_management_test`).

```bash
npm test
```

**Casos cobertos:**

| Caso | Endpoint | Expectativa |
| --- | --- | --- |
| Cria lead com dados válidos | `POST /leads` | `201` + objeto com `status: "new"` |
| Rejeita payload com `name` vazio | `POST /leads` | `400` |
| Rejeita e-mail duplicado | `POST /leads` | `409` |
| Retorna `404` para UUID inexistente | `GET /leads/:id` | `404` |
| Retorna `400` para UUID malformado | `GET /leads/:id` | `400` |
| Atualiza status com sucesso | `PATCH /leads/:id/status` | `200` + status atualizado |

**Estratégia de isolamento:**
`beforeEach` executa `TRUNCATE TABLE leads` para garantir que cada teste começa com banco limpo. `afterAll` fecha o pool de conexão explicitamente para que o Jest encerre sem processos pendentes.

O Jest é configurado com `--runInBand` para rodar testes **serialmente** — necessário porque todos compartilham o mesmo banco de teste e operações paralelas causariam race conditions.

---

## Decisões técnicas

### ESM nativo com `"type": "module"`

O projeto usa ES Modules nativamente (`"type": "module"` no `package.json`, `"module": "nodenext"` no `tsconfig.json`). Isso exige imports com extensão `.js` (mesmo sendo `.ts` em dev) e uma configuração extra no Jest (`moduleNameMapper` + `useESM`). A escolha foi deliberada para trabalhar com o padrão moderno do ecossistema Node.js.

### Pool de conexão único (`pg.Pool`)

O pool é instanciado uma única vez no módulo `src/db/pg.ts` e reutilizado por toda a aplicação. O módulo expõe uma função `query()` — um wrapper fino que registra texto da query, duração e quantidade de linhas afetadas/retornadas, mas **suprime o log em ambiente de teste** (`NODE_ENV !== 'test'`).

### Separação entre `server.ts` e `app.ts`

`server.ts` é responsável por validar a conexão com o banco e ligar o servidor HTTP. `app.ts` apenas monta a aplicação Express. Essa separação permite que os testes importem `app` diretamente sem precisar abrir uma porta TCP, o que é exatamente o que o Supertest faz.

### Tratamento de erros do PostgreSQL no middleware

Em vez de capturar erros no handler de cada rota (o que levaria a código repetido), os erros de banco de dados sobem via `next(error)` implícito (Express 5 propaga erros de `async` automaticamente) e são interceptados pelo `errorHandlerMiddleware`. O middleware inspeciona o campo `code` do erro e traduz códigos conhecidos:

- `23505` (unique violation) → `409 Conflict`
- `22P02` (invalid UUID format) → `400 Bad Request`

Erros não mapeados retornam `500` e são logados no servidor.

### Validação de ambiente no startup

`src/config/index.ts` joga uma exceção síncrona se `DATABASE_URL` não estiver definida. Isso garante que a aplicação falhe rápido e com mensagem clara, em vez de subir e falhar silenciosamente na primeira query.

### TypeScript em modo `strict` com `noUncheckedIndexedAccess`

Além do `strict`, habilitamos `noUncheckedIndexedAccess` e `exactOptionalPropertyTypes` — flags que adicionam segurança extra ao acesso de arrays e propriedades opcionais, forçando tratamento explícito de `undefined`.

---

## Limitações conscientes

Estas limitações são conhecidas e representam escopo fora do objetivo deste projeto:

- **Sem autenticação.** Nenhum dos endpoints exige token ou sessão.
- **Sem biblioteca de validação.** A validação de `name`/`email` é manual (typeof + trim). Um projeto de produção usaria Zod ou similar para validação declarativa e mensagens de erro uniformes.
- **Sem paginação.** Não há endpoint de listagem de leads. Adicionar `GET /leads` com paginação offset/cursor seria o próximo passo natural.
- **Migrations manuais.** A migration é um arquivo SQL aplicado manualmente. Não há ferramenta de controle de versão de schema (como `node-pg-migrate` ou Flyway).
- **Sem soft delete.** Leads não podem ser removidos. Adicionar `deleted_at` seria necessário para um sistema real.
- **Sem rate limiting.** A API não tem proteção contra abuso de requisições.
- **Sem Docker.** O setup exige PostgreSQL instalado localmente. Um `docker-compose.yml` eliminaria essa dependência.
