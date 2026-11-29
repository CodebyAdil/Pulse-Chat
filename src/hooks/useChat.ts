import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { api, getToken } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { Conversation, GroupMember, Message, PendingMsg, User } from '@/lib/types';

const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL as string) || 'http://localhost:5000';
const QUEUE_KEY = 'chat_pending_queue';

function loadQueue(): PendingMsg[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as PendingMsg[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(q: PendingMsg[]) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
}

export function useChat() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [pendingMessages, setPendingMessages] = useState<PendingMsg[]>(loadQueue());
  const [online, setOnline] = useState(navigator.onLine);
  const [connected, setConnected] = useState(false);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([]);
  const socketRef = useRef<Socket | null>(null);
  const activeConvRef = useRef<Conversation | null>(null);

  // keep ref in sync with state for socket callbacks
  useEffect(() => {
    activeConvRef.current = activeConversation;
  }, [activeConversation]);

  // ---- online/offline detection ----
  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // ---- persist pending queue ----
  useEffect(() => {
    saveQueue(pendingMessages);
  }, [pendingMessages]);

  // ---- load conversations ----
  const loadConversations = useCallback(async () => {
    if (!user) return;
    try {
      const list = await api.listConversations();
      setConversations(list);
    } catch (err) {
      console.error('load conversations', err);
    }
  }, [user]);

  useEffect(() => {
    if (user) loadConversations();
  }, [user, loadConversations]);

  // ---- load messages for active conversation ----
  const loadMessages = useCallback(async () => {
    if (!activeConversation) return;
    try {
      const list = await api.getMessages(activeConversation.id, activeConversation.type);
      setMessages(list);
    } catch (err) {
      console.error('load messages', err);
    }
  }, [activeConversation]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  // ---- load group members when a group is active ----
  useEffect(() => {
    if (!activeConversation || activeConversation.type !== 'group') {
      setGroupMembers([]);
      return;
    }
    api
      .getGroupMembers(activeConversation.id)
      .then(setGroupMembers)
      .catch((err) => console.error('load group members', err));
  }, [activeConversation]);

  // ---- Socket.io connection with retry tracking ----
  useEffect(() => {
    if (!user) return;

    const socket = io(SOCKET_URL, {
      auth: { token: getToken() },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 30000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      setRetryAttempt(0);
      // join a room for this user so the server can push DMs to us
      socket.emit('user:join', { userId: user.id });
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    // built-in reconnection attempt tracking
    socket.io.on('reconnect_attempt', (attempt: number) => {
      setRetryAttempt(attempt);
      setConnected(false);
    });
    socket.io.on('reconnect', () => {
      setRetryAttempt(0);
      setConnected(true);
    });

    // incoming new message
    socket.on('message:new', (msg: Message) => {
      const conv = activeConvRef.current;
      if (!conv) {
        loadConversations();
        return;
      }
      const isActive =
        (conv.type === 'direct' &&
          ((msg.senderId === conv.id && msg.recipientId === user.id) ||
            (msg.senderId === user.id && msg.recipientId === conv.id))) ||
        (conv.type === 'group' && msg.groupId === conv.id);
      if (isActive) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
      loadConversations();
    });

    socket.on('message:deleted', (msgId: string) => {
      setMessages((prev) => prev.filter((m) => m.id !== msgId));
      loadConversations();
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // ---- flush pending messages when reconnected ----
  const flushPending = useCallback(async () => {
    if (!user) return;
    const queue = loadQueue();
    if (queue.length === 0) return;
    const remaining: PendingMsg[] = [];
    for (const p of queue) {
      try {
        await api.sendMessage(p.content, p.recipientId, p.groupId);
      } catch {
        remaining.push(p);
      }
    }
    setPendingMessages(remaining);
    loadConversations();
    loadMessages();
  }, [user, loadConversations, loadMessages]);

  useEffect(() => {
    if (online && connected && user) flushPending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, connected, user]);

  // ---- send message (with offline queue) ----
  const sendMessage = useCallback(
    async (content: string, conv: Conversation) => {
      if (!user || !content.trim()) return;
      const payload: PendingMsg = {
        tempId: crypto.randomUUID(),
        content: content.trim(),
        recipientId: conv.type === 'direct' ? conv.id : null,
        groupId: conv.type === 'group' ? conv.id : null,
      };

      if (!navigator.onLine) {
        setPendingMessages((prev) => [...prev, payload]);
        return;
      }

      try {
        await api.sendMessage(payload.content, payload.recipientId, payload.groupId);
      } catch (err) {
        console.error('send failed, queuing', err);
        setPendingMessages((prev) => [...prev, payload]);
      }
    },
    [user]
  );

  // ---- start a new direct conversation ----
  const startDirectChat = useCallback(
    async (partnerId: string): Promise<Conversation | null> => {
      try {
        const users = await api.listUsers();
        const partner = users.find((u) => u.id === partnerId);
        if (!partner) return null;
        const conv: Conversation = {
          id: partner.id,
          type: 'direct',
          name: partner.displayName,
          avatarColor: partner.avatarColor,
        };
        setActiveConversation(conv);
        setConversations((prev) =>
          prev.some((c) => c.id === conv.id && c.type === 'direct') ? prev : [conv, ...prev]
        );
        return conv;
      } catch (err) {
        console.error('start direct chat', err);
        return null;
      }
    },
    []
  );

  // ---- create group chat ----
  const createGroup = useCallback(
    async (name: string, memberIds: string[]): Promise<Conversation | null> => {
      if (!user) return null;
      try {
        const group = await api.createGroup(name, memberIds);
        const conv: Conversation = {
          id: group.id,
          type: 'group',
          name: group.name,
          avatarColor: '#475569',
          lastAt: group.createdAt,
        };
        setActiveConversation(conv);
        setConversations((prev) => [conv, ...prev]);
        return conv;
      } catch (err) {
        console.error('create group', err);
        return null;
      }
    },
    [user]
  );

  const deleteMessage = useCallback(async (id: string) => {
    try {
      await api.deleteMessage(id);
    } catch (err) {
      console.error('delete message', err);
    }
  }, []);

  return {
    user,
    conversations,
    activeConversation,
    setActiveConversation,
    messages,
    pendingMessages,
    online,
    connected,
    retryAttempt,
    groupMembers,
    sendMessage,
    startDirectChat,
    createGroup,
    deleteMessage,
    loadConversations,
    loadMessages,
    flushPending,
  };
}

export type ChatHook = ReturnType<typeof useChat>;

// re-export User for convenience used by modal
export type { User };
