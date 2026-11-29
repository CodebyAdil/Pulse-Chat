# Pulse Chat

> Real-time conversations, effortlessly.

A full-stack real-time chat application supporting direct messages, group chats, and live message updates.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Socket.io Client
- **Backend:** Express.js, Node.js, Socket.io, JWT (`jsonwebtoken`), `bcryptjs`
- **Database:** MongoDB with Mongoose

## Project Structure

```text
├── src/                    # Frontend (React + TypeScript)
│   ├── components/         # UI components (AuthScreen, ChatApp, NewChatModal)
│   ├── context/            # AuthContext
│   ├── hooks/              # useChat hook (Socket.io + offline queue)
│   └── lib/                # API client & TypeScript types
├── server/                 # Backend (Express + Mongoose + Socket.io)
│   ├── src/
│   │   ├── config/         # Environment & MongoDB connection
│   │   ├── middleware/     # JWT auth for Express & Socket.io
│   │   ├── models/         # Mongoose models (User, Group, Message)
│   │   ├── routes/         # Modular API routes
│   │   ├── socket/         # Socket.io room & event emitters
│   │   ├── utils/          # Formatters & helpers
│   │   └── app.js          # Express app configuration
│   └── server.js           # Server entrypoint
├── .env.example            # Frontend environment template
└── server/.env.example     # Backend environment template
```

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- MongoDB running locally (or a MongoDB Atlas connection string)

### 1. Configure Environment Variables

**Frontend (`.env` in root):**
```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

**Backend (`server/.env`):**
```env
MONGODB_URI=mongodb://127.0.0.1:27017/chatapp
JWT_SECRET=change-this-to-a-long-random-string
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

### 2. Install Dependencies

```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd server
npm install
```

### 3. Run the Application

Start the backend server (from `server/`):
```bash
npm run dev
```

Start the frontend dev server (from the project root):
```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

## Available Scripts

**Frontend (root):**
- `npm run dev` — Start Vite dev server
- `npm run build` — Build for production
- `npm run typecheck` — Run TypeScript type checking
- `npm run lint` — Run ESLint

**Backend (`server/`):**
- `npm run dev` — Start server with file watching (`node --watch server.js`)
- `npm start` — Start server (`node server.js`)
