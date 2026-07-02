# ordem das coisas

A ordem correta de leitura começa pelo **entrypoint**: `src/server.ts`. Não comece pelo `app.ts`. O `app.ts` parece “principal”, mas ele só monta o app HTTP. Quem inicia o processo é o `server.ts`.

Fluxo atual, do começo ao fim:

```text
1. npm run dev
   -> executa: tsx watch src/server.ts
```

`tsx` carrega e executa `src/server.ts`.

```text
2. server.ts começa a ser lido
```

Ele encontra os imports:

```ts
import app from './app.js'
import { config } from './config/index.js'
import { checkDatabaseConnection } from './db/pg.js'
```

Antes de rodar o corpo do `server.ts`, o Node precisa carregar esses módulos importados.

```text
3. Carrega app.ts
```

Dentro de `app.ts`:

```text
3.1 importa express
3.2 cria app = express()
3.3 registra rota GET /health
3.4 exporta app
```

Importante: registrar rota **não atende request ainda**. Só guarda a regra dentro do Express:

```text
Se algum dia chegar GET /health, responda isso.
```

```text
4. Carrega config/index.ts
```

Dentro de `config/index.ts`:

```text
4.1 importa dotenv
4.2 executa dotenv.config()
4.3 lê .env
4.4 injeta PORT e DATABASE_URL em process.env
4.5 valida se PORT e DATABASE_URL existem
4.6 exporta config
```

Aqui ainda não conecta no banco. Só lê configuração.

```text
5. Carrega db/pg.ts
```

Dentro de `db/pg.ts`:

```text
5.1 importa config
5.2 importa pg
5.3 extrai Pool do pg
5.4 cria pool usando config.databaseUrl
5.5 declara função checkDatabaseConnection()
5.6 declara função query()
5.7 exporta essas funções
```

Importante: criar o `Pool` **não significa que a query já rodou**. A conexão real é testada quando você chama:

```ts
await pool.query('SELECT 1')
```

```text
6. Volta para server.ts
```

Agora os imports já foram resolvidos. O `server.ts` declara:

```ts
async function start() { ... }
```

Declarar função **não executa** a função.

Depois ele chama:

```ts
start()
```

Agora começa a execução real do startup.

```text
7. start() começa
```

Dentro de `start()`:

```ts
await checkDatabaseConnection()
```

Aqui acontece a primeira espera importante.

```text
8. checkDatabaseConnection() roda
```

Ela faz:

```ts
await pool.query('SELECT 1')
```

Fluxo:

```text
8.1 Node envia query para o Postgres
8.2 operação fica pendente
8.3 start() fica pausada no await
8.4 Node continua vivo, mas ainda NÃO executa app.listen
8.5 Postgres responde
```

Aqui existe paralelismo/assincronia:

```text
EM PARALELO:
- Postgres processa SELECT 1 fora do Node
- Node não bloqueia o runtime inteiro
- mas a função start() está pausada aguardando a Promise
```

Se o Postgres responder sucesso:

```text
9. checkDatabaseConnection() termina
10. execução volta para start()
11. app.listen(config.port, callback) é chamado
12. Express começa a ouvir a porta 3000
13. callback do listen roda e loga mensagem
```

Agora a aplicação está viva.

```text
14. Browser/curl chama GET /health
```

Aí sim Express usa a rota registrada lá no passo 3:

```text
14.1 request chega na porta 3000
14.2 Express procura rota GET /health
14.3 encontra handler
14.4 executa (req, res) => { ... }
14.5 envia JSON de resposta
```

Esse handler do `/health` **não é async** no seu código atual. Ele responde imediatamente.

Se o Postgres falhar no startup:

```text
8.5 Postgres responde erro
9. checkDatabaseConnection() lança erro
10. start() cai no catch
11. console.error(...)
12. process.exit(1)
13. app.listen nunca roda
```

Resumo em diagrama:

```text
npm run dev
  -> tsx src/server.ts
      -> importa app.ts
          -> cria Express app
          -> registra /health
          -> exporta app
      -> importa config/index.ts
          -> dotenv.config()
          -> lê .env
          -> exporta config
      -> importa db/pg.ts
          -> cria Pool
          -> exporta checkDatabaseConnection/query
      -> declara start()
      -> chama start()
          -> await checkDatabaseConnection()
              -> await pool.query('SELECT 1')
                  -> EM PARALELO: Postgres processa query
              -> sucesso
          -> app.listen(...)
              -> API começa a aceitar requests
```

Regra prática para ler o projeto:

```text
1. Comece pelo script no package.json.
2. Veja qual arquivo ele executa.
3. Leia esse arquivo primeiro.
4. Siga os imports locais.
5. Diferencie "declarar função" de "chamar função".
6. Onde tiver await, marque: aqui a função pausa.
7. Onde tiver handler de rota, lembre: só roda quando chega request.
```

No seu projeto atual:

```text
Roda no startup:
- server.ts
- config/index.ts
- db/pg.ts parcialmente
- app.ts parcialmente
- checkDatabaseConnection()

Só roda quando chega request:
- função handler do GET /health

Só roda quando alguém chamar depois:
- query()
```

Ponto-chave: `import` não “pega o arquivo inteiro para executar tudo como script solto”. Ele carrega o módulo uma vez, executa o código de topo daquele módulo, e disponibiliza o que foi exportado. Funções exportadas só executam quando chamadas.
