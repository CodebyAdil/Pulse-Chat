# Backend Contract — Express + Socket.io + MongoDB

The frontend talks to your backend over **REST (HTTP)** for data and **Socket.io (WebSocket)** for realtime. Set two env vars in the frontend `.env`:

```
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

A complete reference server is in `server/`. Run it with:

```
cd server
npm install
cp .env.example .env   # set MONGODB_URI and JWT_SECRET
npm run dev
```

---

## REST API

All protected routes require `Authorization: Bearer <token>` header.

### Auth

| Method | Path | Body | Response |
|--------|------|------|----------|
| POST | `/api/auth/register` | `{ email, password, displayName }` | `{ token, user }` |
| POST | `/api/auth/login` | `{ email, password }` | `{ token, user }` |
| GET | `/api/auth/me` | — | `User` |

### Users

| Method | Path | Response |
|--------|------|----------|
| GET | `/api/users` | `User[]` — all users except the current user |

### Conversations

| Method | Path | Response |
|--------|------|----------|
| GET | `/api/conversations` | `Conversation[]` — DM partners + groups for the current user |

### Messages

| Method | Path | Query / Body | Response |
|--------|------|--------------|----------|
| GET | `/api/messages` | `?conversationId=<id>&type=direct\|group` | `Message[]` |
| POST | `/api/messages` | `{ content, recipientId?, groupId? }` | `Message` |
| DELETE | `/api/messages/:id` | — | `204` |

### Groups

| Method | Path | Body | Response |
|--------|------|------|----------|
| POST | `/api/groups` | `{ name, memberIds[] }` | `Group` |
| GET | `/api/groups/:id/members` | — | `GroupMember[]` |

---

## Socket.io events

The client connects with `auth: { token }` and `transports: ['websocket']`.
Socket.io's built-in reconnection handles retry (exponential backoff, max 30s).

### Client → Server

| Event | Payload | Purpose |
|-------|---------|---------|
| `user:join` | `{ userId }` | Join a personal room so the server can push DMs to this user |

### Server → Client

| Event | Payload | Purpose |
|-------|---------|---------|
| `message:new` | `Message` | A new message was created (sent to all participants) |
| `message:deleted` | `string` (messageId) | A message was deleted |

The server should emit `message:new` to:
- For a DM: the recipient's personal room (`user:<recipientId>`) and back to the sender.
- For a group: all members' personal rooms (or a shared `group:<groupId>` room).

---

## Data shapes (camelCase JSON)

```ts
type User = { id, email, displayName, avatarColor }
type Conversation = { id, type: 'direct'|'group', name, avatarColor, lastMessage?, lastAt? }
type Message = { id, senderId, recipientId, groupId, content, createdAt }
type Group = { id, name, createdBy, createdAt }
type GroupMember = { id, displayName, avatarColor }
type AuthResponse = { token, user }
```

`id` can be a MongoDB ObjectId string or any unique string. Dates are ISO strings.

---

## What the frontend handles itself

- **Offline message queue**: if `navigator.onLine` is false, the client stores messages in `localStorage` and flushes them via REST when back online. No server involvement needed.
- **Retry indicator**: the client tracks `reconnect_attempt` events from Socket.io to show "Reconnecting (attempt N)…".
- **Token storage**: JWT stored in `localStorage` under `chat_token`.
