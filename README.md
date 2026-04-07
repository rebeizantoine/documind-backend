DocuMind Backend

Backend for DocuMind, an AI-powered document intelligence system that enables users to upload documents and ask questions with accurate, context-aware answers using Retrieval-Augmented Generation (RAG).

🚀 Features
📄 Document upload and processing (PDF / text)
✂️ Text extraction and chunking
🧠 Embedding generation (OpenAI / Cohere)
🔍 Semantic search across document chunks
🤖 Grounded AI answers (RAG pipeline)
📊 Token usage and cost tracking
☁️ File storage via AWS S3
🔐 Multi-tenant architecture (store-based isolation)
⚡ Production-ready API structure
🏗️ Tech Stack
Backend: Node.js, Express
Database: MongoDB (Mongoose)
AI: OpenAI, Cohere
Storage: AWS S3
Authentication: Clerk (optional)
Payments: Stripe (optional)
Docs: Swagger / OpenAPI
⚙️ How It Works
User uploads a document
Backend:
Extracts text
Splits into chunks
Generates embeddings
Stores chunks in database
User asks a question
Backend:
Converts query to embedding
Finds most relevant chunks
Sends context + question to LLM
Returns:
Grounded answer
Source chunks
Token usage
📡 API Endpoints
Upload Document
POST /api/documents/upload
Ask Question
POST /api/ask

Request:

{
  "documentId": "string",
  "question": "string"
}
🔌 Environment Variables

Create a .env file:

PORT=8000
MONGO_URI=your_mongodb_connection
OPENAI_API_KEY=your_openai_key
COHERE_API_KEY=your_cohere_key

AWS_ACCESS_KEY_ID=your_aws_key
AWS_SECRET_ACCESS_KEY=your_aws_secret
AWS_REGION=your_region
AWS_BUCKET_NAME=your_bucket
🧪 Run Locally
npm install
npm run dev

or:

npm start
📂 Project Structure
controllers/
routes/
models/
middlewares/
utils/
config/
docs/
🔮 Future Improvements
Multi-document querying (store-level search)
Conversation history
Streaming responses
Improved ranking (reranking models)
Admin dashboard analytics
Better chunking strategies
