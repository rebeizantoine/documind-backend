# DocuMind Backend

[![CI](https://github.com/rebeizantoine/documind-backend/actions/workflows/ci.yml/badge.svg)](https://github.com/rebeizantoine/documind-backend/actions/workflows/ci.yml)

A REST API for asking questions about your own documents. Upload a PDF or text
file, and answers come from its contents, with the passages they were based on.

Frontend: [documind](https://github.com/rebeizantoine/documind)

**Stack:** Node.js 22, Express 5, MongoDB (Mongoose), OpenAI, Docker, GitHub Actions

## How it works

```mermaid
flowchart LR
  subgraph Upload
    A[PDF or TXT] --> B[Extract text] --> C[Split into<br/>overlapping chunks] --> D[Embed in batches]
  end
  D --> E[(MongoDB)]
  subgraph Ask
    F[Question] --> G[Embed] --> H[Rank chunks by<br/>cosine similarity] --> I[Top 5 chunks<br/>to the model] --> J[Answer, sources,<br/>token cost]
  end
  E --> H
```

## API

| Method | Path | Sign-in | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | No | Create an account and get a token |
| `POST` | `/api/auth/login` | No | Get a token |
| `GET` | `/api/documents` | Yes | List your documents |
| `POST` | `/api/documents/upload` | Yes | Upload a PDF or TXT file, up to 5 MB |
| `DELETE` | `/api/documents/:id` | Yes | Delete one of your documents |
| `POST` | `/api/ask` | Yes | Ask a question about one document |
| `GET` | `/api/health` | No | Health check, including the database |

Send the token as `Authorization: Bearer <token>`. Interactive docs are served
at `/api-docs`. Errors always have the same shape:

```json
{ "success": false, "code": "DOCUMENT_NOT_FOUND", "message": "Document not found." }
```

## Run it locally

Copy the example configuration, then fill in `OPENAI_API_KEY` and `JWT_SECRET`:

```bash
cp .env.example .env
```

With Docker, which also starts MongoDB:

```bash
docker compose up --build
```

Or with Node.js 22 and your own MongoDB:

```bash
npm install
npm run dev
```

The API runs at http://localhost:8000.

## Tests

```bash
npm run lint
TEST_MONGODB_URI=mongodb://127.0.0.1:27017/documind-test npm test
```

Tests send real HTTP requests to the app and use a real MongoDB. Only OpenAI is
replaced with a fake, so they cost nothing to run. Each test file creates and
drops its own database, named `documind-test-*`.

## Project structure

```
src/
  app.js         Builds the Express app from its dependencies
  server.js      Starts and stops the process
  config/        Environment validation, database connection
  routes/        Paths, input validation, rate limits
  controllers/   HTTP in, HTTP out
  services/      Business logic, OpenAI and token handling
  models/        Mongoose schemas
  middlewares/   Authentication, uploads, errors
  utils/         Text extraction, chunking, ranking
```

## Design decisions

**Ownership is part of every query.** Documents are fetched by id *and* owner.
Someone else's document returns the same 404 as one that doesn't exist, so ids
can't be probed.

**Similarity is computed in the app, not in a vector database.** A question
searches one document, which has at most 400 chunks, so scanning them all is
simple and exact. Searching across many documents would change that, and MongoDB
Atlas Vector Search would be the next step.

**Chunks are stored inside their document.** They are always read and deleted
together. The cost is MongoDB's 16 MB limit: an embedding takes about 21 KB, so
uploads are capped at 400 chunks and one million characters. Larger files would
need a separate chunk collection.

**Uploads are processed during the request.** This keeps the system small, but a
long file holds the connection open while it is embedded. A job queue would fix
that at the price of another moving part.

**Tokens are short-lived and can't be revoked.** They expire after an hour by
default. Signing out everywhere would need refresh tokens stored on the server.

## Known limitations

- Scanned PDFs are refused, because there is no OCR.
- Rate limits are kept in memory, so each running instance counts separately.
- There is no email verification or password reset.
- The model is told to answer only from the document and to ignore instructions
  inside it. That lowers the risk of wrong or manipulated answers but doesn't
  remove it.

## Upgrading from version 1

- `JWT_SECRET` is now required, and `CORS_ORIGINS` must list your frontend.
- `MONGODB_URL2` and `port` still work, but `MONGODB_URI` and `PORT` are preferred.
- Documents uploaded before accounts existed have no owner, so nobody can see
  them. To give them to an account, run this in `mongosh`:

```js
const user = db.users.findOne({ email: "you@example.com" });
db.documents.updateMany({ owner: { $exists: false } }, { $set: { owner: user._id } });
```
