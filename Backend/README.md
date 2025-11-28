# Project Synapse - Backend API

Second brain application backend with semantic search, RAG, and AI-powered content ingestion.

## Tech Stack

- **Runtime**: Node.js + TypeScript
- **Framework**: Express.js
- **Database**: MongoDB Atlas (with Vector Search)
- **AI/ML**: Google Gemini API (embeddings, vision, chat)
- **Storage**: GridFS (for images)
- **Authentication**: JWT
- **Background Jobs**: node-cron

## Prerequisites

- Node.js 18+
- MongoDB Atlas account (free tier works)
- Google Gemini API key

## Setup Instructions

### 1. Clone and Install

```bash
cd Backend
npm install
```

### 2. Configure Environment

Copy the example environment file:

```bash
copy .env.example .env
```

Edit `.env` and fill in your credentials:

```env
# MongoDB Atlas connection string
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/Vision?retryWrites=true&w=majority

# JWT secret (generate a strong random string)
JWT_SECRET=your_super_secret_jwt_key_here

# Gemini API key from Google AI Studio
GEMINI_API_KEY=your_gemini_api_key_here

# Server configuration
PORT=3000
NODE_ENV=development
```

### 3. Setup MongoDB Atlas Vector Search Index

In MongoDB Atlas:

1. Navigate to your cluster → Collections → `Vision` database → `synapses` collection
2. Go to "Search Indexes" tab
3. Create a new "Atlas Vector Search" index named `vector_index`
4. Use this JSON configuration:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 768,
      "similarity": "cosine"
    },
    {
      "type": "filter",
      "path": "userId"
    },
    {
      "type": "filter",
      "path": "type"
    }
  ]
}
```

### 4. Run the Server

Development mode (with auto-reload):

```bash
npm run dev
```

Production build:

```bash
npm run build
npm start
```

The server will start on `http://localhost:3000`

## API Endpoints

### Authentication

- **POST** `/api/auth/register` - Register new user

  ```json
  {
    "email": "user@example.com",
    "password": "password123",
    "name": "John Doe"
  }
  ```

- **POST** `/api/auth/login` - Login

  ```json
  {
    "email": "user@example.com",
    "password": "password123"
  }
  ```

- **GET** `/api/auth/me` - Get current user (requires auth)

### Ingestion

- **POST** `/api/ingest` - Ingest content (requires auth)

  **For text/notes:**

  ```json
  {
    "content": "Your note content here",
    "title": "Optional title",
    "type": "note"
  }
  ```

  **For URLs:**

  ```json
  {
    "url": "https://example.com/article",
    "type": "article"
  }
  ```

  **For images:**

  ```
  multipart/form-data with 'image' field
  ```

### Search & Retrieval

- **POST** `/api/synapses` - Semantic search

  ```json
  {
    "query": "machine learning articles",
    "limit": 10,
    "type": "article",
    "startDate": "2024-01-01",
    "endDate": "2024-12-31"
  }
  ```

- **GET** `/api/synapses` - Get all synapses (paginated)
  - Query params: `page`, `limit`, `type`

- **GET** `/api/synapses/:id` - Get single synapse

- **GET** `/api/synapses/:id/related` - Get related synapses

- **DELETE** `/api/synapses/:id` - Delete synapse

### RAG (Ask Questions)

- **POST** `/api/ask` - Ask question using RAG

  ```json
  {
    "query": "What are my notes about machine learning?"
  }
  ```

- **GET** `/api/ask/stats` - Get usage statistics

### Health Check

- **GET** `/health` - Server health status

## Authentication

All endpoints except `/api/auth/register`, `/api/auth/login`, and `/health` require authentication.

Include the JWT token in the Authorization header:

```
Authorization: Bearer <your_token>
```

## Project Structure

```
Backend/
├── src/
│   ├── config/           # Configuration files
│   │   ├── index.ts      # Environment validation
│   │   └── database.ts   # MongoDB connection
│   ├── controllers/      # Request handlers
│   │   ├── auth.controller.ts
│   │   ├── ingest.controller.ts
│   │   ├── search.controller.ts
│   │   └── rag.controller.ts
│   ├── middleware/       # Express middleware
│   │   └── auth.middleware.ts
│   ├── routes/           # API routes
│   │   ├── auth.routes.ts
│   │   ├── ingest.routes.ts
│   │   ├── search.routes.ts
│   │   └── rag.routes.ts
│   ├── services/         # Business logic
│   │   ├── gemini.service.ts
│   │   └── metadata.service.ts
│   ├── jobs/             # Background jobs
│   │   └── background.jobs.ts
│   ├── types/            # TypeScript types
│   │   └── index.ts
│   └── index.ts          # Entry point
├── package.json
├── tsconfig.json
└── .env.example
```

## Testing with cURL

Register a user:

```bash
curl -X POST http://localhost:3000/api/auth/register ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"test@example.com\",\"password\":\"test123\",\"name\":\"Test User\"}"
```

Login:

```bash
curl -X POST http://localhost:3000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"test@example.com\",\"password\":\"test123\"}"
```

Ingest a note (replace TOKEN):

```bash
curl -X POST http://localhost:3000/api/ingest ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_TOKEN" ^
  -d "{\"content\":\"My first note about AI\",\"title\":\"AI Note\",\"type\":\"note\"}"
```

Search:

```bash
curl -X POST http://localhost:3000/api/synapses ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_TOKEN" ^
  -d "{\"query\":\"AI notes\",\"limit\":5}"
```

## Features

- JWT authentication
- Semantic search with MongoDB Vector Search
- Image OCR with Gemini Vision
- Automatic metadata extraction from URLs
- RAG-based question answering
- Background summarization jobs
- Image compression and GridFS storage
- Auto-classification of content types
- Related synapses discovery

## Environment Variables

| Variable         | Description                          | Required |
| ---------------- | ------------------------------------ | -------- |
| `MONGODB_URI`    | MongoDB Atlas connection string      | Yes      |
| `JWT_SECRET`     | Secret for JWT token signing         | Yes      |
| `GEMINI_API_KEY` | Google Gemini API key                | Yes      |
| `PORT`           | Server port (default: 3000)          | No       |
| `NODE_ENV`       | Environment (development/production) | No       |

## Deployment

For production deployment:

1. Set `NODE_ENV=production` in your environment
2. Use a strong `JWT_SECRET`
3. Enable MongoDB Atlas IP whitelist
4. Consider using PM2 for process management:
   ```bash
   npm install -g pm2
   pm2 start dist/index.js --name synapse-api
   ```

## License

MIT

## Support

For issues or questions, create an issue in the repository.
