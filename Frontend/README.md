# 🧠 Synapse - Frontend Dashboard

**Your Second Brain - Built with Next.js 15**

A beautiful, AI-powered dashboard for capturing, searching, and exploring your digital knowledge. Features type-specific card designs, semantic search, and ChatGPT-style RAG interface.

---

## ✨ Features

### 🎯 Core Features

- **Type-Specific Cards** - Unique designs for products, articles, videos, images, notes, and todos
- **Semantic Search** - Vector search powered by Gemini embeddings (Cmd/Ctrl + K shortcut)
- **AI Chat Interface** - ChatGPT-style RAG with source citations
- **Infinite Scroll** - Auto-loading grid as you scroll
- **Dark Mode** - Beautiful light/dark/auto theme switcher
- **Extension Integration** - Seamless authentication flow with Chrome extension

### 🛍️ Product Cards

- Product image display
- Price with currency formatting
- "Buy Now" button with external link
- Domain and timestamp

### 📰 Article Cards

- Preview image
- Title and snippet
- Author attribution
- Domain and read time

### 🎥 Video Cards

- Thumbnail with play button
- YouTube inline embeds
- Platform detection (YouTube/Vimeo)
- Video metadata

### 🖼️ Image Cards

- Full image display
- OCR text preview
- Gallery-style presentation

### 📝 Note Cards

- Text content with formatting
- Hashtag support
- Source app indicator

### ✅ Todo Cards

- Checkbox list view
- Item count
- Completion status

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- Backend running on `http://localhost:3000`
- MongoDB Atlas with data
- Chrome Extension loaded (optional)

### Installation

```bash
# Navigate to frontend
cd Frontend

# Install dependencies
npm install

# Create environment file
copy .env.example .env.local

# Edit .env.local
# Set: NEXT_PUBLIC_API_URL=http://localhost:3000

# Start development server
npm run dev
```

The app will start at **http://localhost:3001**

---

## 📁 Project Structure

```
Frontend/
├── app/                          # Next.js App Router
│   ├── layout.tsx               # Root layout with providers
│   ├── page.tsx                 # Root redirect to dashboard
│   ├── globals.css              # Tailwind + CSS variables
│   ├── (auth)/                  # Auth group
│   │   ├── login/
│   │   │   └── page.tsx        # Login with extension redirect
│   │   └── signup/
│   │       └── page.tsx        # Registration page
│   ├── dashboard/               # Main dashboard
│   │   ├── layout.tsx          # Dashboard layout wrapper
│   │   └── page.tsx            # Grid with infinite scroll
│   ├── search/
│   │   └── page.tsx            # Semantic search with filters
│   ├── chat/
│   │   └── page.tsx            # AI chat interface (RAG)
│   ├── settings/
│   │   └── page.tsx            # Settings and preferences
│   └── synapse/
│       └── [id]/
│           └── page.tsx        # Synapse detail page
├── components/
│   ├── providers.tsx            # React Query + Theme provider
│   ├── sidebar.tsx              # Navigation sidebar
│   ├── synapse-card.tsx         # Type-specific card renderer
│   └── ui/
│       └── toast.tsx            # Radix Toast component
├── lib/
│   ├── api.ts                   # API client with auth
│   ├── types.ts                 # TypeScript interfaces
│   └── utils.ts                 # Helper functions
├── package.json                 # Dependencies
├── tsconfig.json                # TypeScript config
├── next.config.js               # Next.js config
├── tailwind.config.js           # Tailwind theme
├── postcss.config.js            # PostCSS config
├── .env.example                 # Environment template
└── README.md                    # This file
```

---

## 🎨 Design System

### Colors (CSS Variables)

```css
/* Light Mode */
--primary: 262.1 83.3% 57.8%      /* Purple */
--background: 0 0% 100%            /* White */
--foreground: 222.2 84% 4.9%       /* Near black */

/* Dark Mode */
--primary: 262.1 83.3% 57.8%      /* Purple */
--background: 222.2 84% 4.9%       /* Near black */
--foreground: 210 40% 98%          /* Off white */
```

### Type Colors

- 📝 **Notes** - Yellow (`bg-yellow-100 text-yellow-800`)
- 📰 **Articles** - Blue (`bg-blue-100 text-blue-800`)
- 🛍️ **Products** - Green (`bg-green-100 text-green-800`)
- 🎥 **Videos** - Red (`bg-red-100 text-red-800`)
- 🖼️ **Images** - Purple (`bg-purple-100 text-purple-800`)
- ✅ **Todos** - Indigo (`bg-indigo-100 text-indigo-800`)

### Icons

Using Lucide React for all icons:

- Navigation: `Home`, `Search`, `MessageSquare`, `Settings`
- Actions: `Plus`, `Trash2`, `Share2`, `ExternalLink`
- UI: `Loader2`, `X`, `ArrowLeft`, `Brain`

---

## 🔗 API Integration

### Base URL

```typescript
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
```

### Authentication

JWT token stored in `localStorage` and sent as Bearer token:

```typescript
headers["Authorization"] = `Bearer ${token}`;
```

### Endpoints Used

- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Get current user
- `GET /api/search/all` - Get all synapses (paginated)
- `GET /api/search/synapse/:id` - Get synapse by ID
- `GET /api/search/related/:id` - Get related synapses
- `DELETE /api/search/synapse/:id` - Delete synapse
- `POST /api/search/semantic` - Semantic search
- `POST /api/rag/ask` - Ask AI question
- `GET /api/rag/stats` - Get statistics
- `GET /api/health` - Health check

---

## 📄 Pages

### Dashboard (`/dashboard`)

**Features:**

- Infinite scroll grid (3 columns on desktop)
- Type filters in sidebar
- Stats widget (total count, weekly count)
- Theme toggle
- Type-specific card rendering
- Click card → detail page

**Data Flow:**

```typescript
useInfiniteQuery({
  queryKey: ["synapses", selectedType],
  queryFn: ({ pageParam }) => getSynapses(pageParam, 12, selectedType),
  getNextPageParam: (lastPage, allPages) => allPages.length + 1,
});
```

### Search (`/search`)

**Features:**

- Semantic search with vector similarity
- Cmd/Ctrl + K keyboard shortcut
- Advanced filters (date range, relevance score)
- Relevance percentage on results
- Type filter integration

**Search Flow:**

```typescript
searchMutation.mutate(query);
// Calls: POST /api/search/semantic
// Returns: { results: [{ synapse, score }], query }
```

### Chat (`/chat`)

**Features:**

- ChatGPT-style interface
- AI-powered answers from your synapses
- Source citations with clickable links
- Markdown formatting in responses
- Message history

**RAG Flow:**

```typescript
askMutation.mutate(question);
// Calls: POST /api/rag/ask
// Returns: { answer, sources: [Synapse], question }
```

### Synapse Detail (`/synapse/[id]`)

**Features:**

- Full content display
- Video embeds for YouTube/Vimeo
- Image gallery view
- Related content (AI-powered)
- Delete confirmation modal
- Share button (UI ready)

### Settings (`/settings`)

**Features:**

- Theme switcher (Light/Dark/Auto)
- Account information display
- Notification preferences (UI ready)
- Data export button (UI ready)
- Delete account button (UI ready)
- Logout

---

## 🔐 Extension Integration

### Authentication Flow

1. Extension popup shows "Not authenticated"
2. User clicks "Login" → Opens `http://localhost:3001/login?redirect=extension`
3. User logs in on dashboard
4. Token stored in `localStorage.setItem('token', token)`
5. Login page checks for `?redirect=extension` query param
6. If present, calls `window.close()` instead of redirecting
7. Extension checks `localStorage.getItem('token')` on window close
8. Extension switches to authenticated state

### Implementation

```typescript
// In login page
const searchParams = useSearchParams();
const isExtensionRedirect = searchParams.get("redirect") === "extension";

// After successful login
if (isExtensionRedirect) {
  window.close(); // Close the auth window
} else {
  router.push("/dashboard"); // Normal redirect
}
```

---

## 🎯 Key Components

### SynapseCard

Type-specific card renderer with 6 variants:

```typescript
<SynapseCard
  synapse={synapse}
  onClick={() => router.push(`/synapse/${synapse._id}`)}
/>
```

Renders:

- `ProductCard` - Image, price, "Buy Now"
- `ArticleCard` - Image, title, snippet, author
- `VideoCard` - Thumbnail, play button, embed
- `ImageCard` - Full image, OCR text
- `NoteCard` - Text content, tags
- `TodoCard` - Checkbox list, item count

### Sidebar

Navigation and filters:

```typescript
<Sidebar selectedType={selectedType} onTypeSelect={setSelectedType} />
```

Features:

- Logo and branding
- Main navigation (Dashboard, Search, Chat, Settings)
- Type filters with counts
- Stats widget
- Logout button

---

## 🛠️ Development

### Commands

```bash
npm run dev      # Start dev server (port 3001)
npm run build    # Production build
npm run start    # Start production server
npm run lint     # Run ESLint
```

### Hot Reload

Next.js Fast Refresh automatically updates:

- React components
- CSS changes
- Route changes

### TypeScript

Strict mode enabled with path aliases:

```typescript
import { Synapse } from "@/lib/types";
import { api } from "@/lib/api";
```

---

## 🧪 Testing

### Manual Test Checklist

#### Authentication

- [ ] Register new user
- [ ] Login with credentials
- [ ] Token stored in localStorage
- [ ] Redirect to dashboard after login
- [ ] Extension redirect (`?redirect=extension`) closes window
- [ ] Logout clears token

#### Dashboard

- [ ] Synapses load in grid
- [ ] Infinite scroll loads more
- [ ] Type filters work
- [ ] Theme toggle works
- [ ] Stats update correctly
- [ ] Card click opens detail

#### Search

- [ ] Cmd/Ctrl + K focuses input
- [ ] Search returns results
- [ ] Relevance scores show
- [ ] Filters work (date, type, score)
- [ ] No results message displays

#### Chat

- [ ] Can ask questions
- [ ] Responses include sources
- [ ] Markdown renders
- [ ] Sources are clickable
- [ ] Message history persists

#### Synapse Detail

- [ ] Content displays correctly
- [ ] Images load
- [ ] Videos embed
- [ ] Related items show
- [ ] Delete works
- [ ] Back button works

---

## 🐛 Troubleshooting

### Port Already in Use

```bash
# Find process on port 3001
netstat -ano | findstr :3001

# Kill process
taskkill /PID <PID> /F

# Or use different port
npm run dev -- -p 3002
```

### Backend Connection Failed

```bash
# Check backend is running
curl http://localhost:3000/api/health

# Verify .env.local
cat .env.local  # Should show NEXT_PUBLIC_API_URL=http://localhost:3000
```

### TypeScript Errors

All errors are expected until `npm install` completes:

- Cannot find module 'react'
- Cannot find module '@tanstack/react-query'
- Cannot find module 'lucide-react'

These resolve automatically after installation.

### Dark Mode Not Working

```typescript
// Check ThemeProvider is in layout
import { Providers } from '@/components/providers';

// In layout.tsx
<html suppressHydrationWarning>  {/* Important! */}
```

### Infinite Scroll Not Loading

Check scroll detection:

```typescript
// Should trigger at 500px before bottom
window.innerHeight + window.scrollY >=
  document.documentElement.scrollHeight - 500;
```

---

## 🚀 Deployment

### Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variable
vercel env add NEXT_PUBLIC_API_URL production
# Enter your production API URL
```

### Environment Variables

Production `.env`:

```bash
NEXT_PUBLIC_API_URL=https://your-api-domain.com
```

### Build

```bash
npm run build  # Creates .next/ folder
npm start      # Serves production build
```

---

## 📚 Tech Stack

### Core

- **Next.js 15** - React framework with App Router
- **React 18** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Utility-first styling

### Data Fetching

- **TanStack Query v5** - Server state management
- **Infinite Queries** - Pagination support

### UI Components

- **Radix UI** - Headless components (Dialog, Toast, Dropdown, etc.)
- **Lucide React** - Icon library
- **Framer Motion** - Animation library

### Utilities

- **next-themes** - Theme management
- **date-fns** - Date formatting
- **react-markdown** - Markdown rendering
- **clsx + tailwind-merge** - Class merging

---

## 📖 Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [React Query Documentation](https://tanstack.com/query/latest)
- [Radix UI Documentation](https://www.radix-ui.com/docs/primitives/overview/introduction)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

---

## 📝 License

MIT License - Built for The Vision Project

---

**Built with ❤️ using Next.js 15**
