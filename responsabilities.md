# responsabilities

app.ts
  registra middlewares globais
  registra rotas

lead routes/controller
  recebe req/res
  valida body manualmente
  chama camada de database

db/pg.ts
  executa query genérica

Postgres
  persiste e protege constraints
