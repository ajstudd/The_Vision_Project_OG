# 🚀 Quick Start Guide - Project Synapse Backend

## Step-by-Step Setup

### 1. Install Dependencies

Open terminal in the Backend folder and run:

```bash
npm install
```

This will install all required packages (Express, MongoDB driver, Gemini SDK, etc.)

### 2. Setup MongoDB Atlas

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free account (if you don't have one)
3. Create a new cluster (Free M0 tier is fine)
4. Create a database named `Vision`
5. Create a collection named `synapses`
6. **Important**: Create a Vector Search Index:
   - Go to your cluster → Browse Collections
   - Select `Vision` database → `synapses` collection
   - Click "Search Indexes" tab → "Create Search Index"
   - Choose "JSON Editor" and paste:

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

   - Name it: `vector_index`
   - Click "Create Search Index"

7. Get your connection string:
   - Go to "Database Access" → Create a database user
   - Go to "Network Access" → Add IP (allow 0.0.0.0/0 for development)
   - Go to "Database" → Click "Connect" → "Connect your application"
   - Copy the connection string (looks like: `mongodb+srv://username:password@cluster...`)

### 3. Get Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the key

### 4. Setup Environment Variables

Copy the example file:

```bash
copy .env.example .env
```

Open `.env` and fill in:

```env
# Your MongoDB connection string
MONGODB_URI=mongodb+srv://youruser:yourpassword@cluster.mongodb.net/Vision?retryWrites=true&w=majority

# Generate a random secret (at least 32 characters)
JWT_SECRET=my_super_secret_jwt_key_change_this_in_production

# Your Gemini API key
GEMINI_API_KEY=AIzaSyC...your_key_here

# Server config
PORT=3000
NODE_ENV=development
```

### 5. Start the Server

Development mode (auto-reload on changes):

```bash
npm run dev
```

You should see:
```
✓ MongoDB connected
✓ Background jobs started
✓ Server running on port 3000
✓ Environment: development
✓ Health check: http://localhost:3000/health
```

### 6. Test the API

Open a new terminal and test the health endpoint:

```bash
curl http://localhost:3000/health
```

You should get:
```json
{"status":"ok","timestamp":"2024-01-01T00:00:00.000Z"}
```

## 🧪 Quick API Test

### Register a user:

```bash
curl -X POST http://localhost:3000/api/auth/register ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"test@example.com\",\"password\":\"test123\",\"name\":\"Test User\"}"
```

### Login:

```bash
curl -X POST http://localhost:3000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"test@example.com\",\"password\":\"test123\"}"
```

Copy the `token` from the response.

### Ingest your first synapse:

```bash
curl -X POST http://localhost:3000/api/ingest ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_TOKEN_HERE" ^
  -d "{\"content\":\"I love building AI applications with vector search\",\"title\":\"My First Note\",\"type\":\"note\"}"
```

### Search for it:

```bash
curl -X POST http://localhost:3000/api/synapses ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_TOKEN_HERE" ^
  -d "{\"query\":\"AI applications\",\"limit\":5}"
```

### Ask a question (RAG):

```bash
curl -X POST http://localhost:3000/api/ask ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_TOKEN_HERE" ^
  -d "{\"query\":\"What do I think about AI?\"}"
```

## 📁 What Got Created?

Your backend now has:

- ✅ **Authentication**: JWT-based login/register
- ✅ **Ingestion API**: Handles text, URLs, images
- ✅ **Vector Search**: Semantic search using MongoDB Atlas
- ✅ **RAG**: Question-answering with context
- ✅ **Image OCR**: Gemini Vision extracts text from images
- ✅ **Metadata Extraction**: Auto-extracts titles, descriptions from URLs
- ✅ **Background Jobs**: Auto-generates summaries hourly
- ✅ **GridFS Storage**: Compressed image storage

## 🎯 Next Steps

1. **Chrome Extension**: Build the extension to capture content
2. **Web Dashboard**: Create the Next.js frontend
3. **Testing**: Add more test data to see search quality
4. **Deploy**: Deploy to Vercel/Railway/Render for production

## 🐛 Troubleshooting

**Cannot find module errors?**
- Run `npm install` again

**MongoDB connection failed?**
- Check your connection string in `.env`
- Make sure your IP is whitelisted in MongoDB Atlas
- Verify database user has read/write permissions

**Gemini API errors?**
- Verify your API key is correct
- Check you have free quota remaining
- Try regenerating the API key

**Vector search not working?**
- Make sure you created the `vector_index` in MongoDB Atlas
- Wait 5-10 minutes after creating the index
- Verify the index is "Active" in Atlas UI

## 📞 Need Help?

Check the full README.md for detailed API documentation and architecture details.
