import { useEffect, useRef, useState } from 'react';
import {
  MessageCircle, Plus, Send, LogOut, Users, User, Wifi, WifiOff,
  CloudOff, Trash2, RefreshCw,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/hooks/useChat';
import { NewChatModal } from '@/components/NewChatModal';
import type { Conversation } from '@/lib/types';

function Avatar({ name, color, size = 40 }: { name: string; color: string; size?: number }) {
  return (
    <div
      className="rounded-full flex items-center justify-center text-white font-semibold shrink-0"
      style={{ backgroundColor: color, width: size, height: size, fontSize: size * 0.4 }}
    >
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}

function formatTime(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function ChatApp() {
  const { user, signOut } = useAuth();
  const chat = useChat();
  const [showNew, setShowNew] = useState(false);
  const [input, setInput] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const {
    conversations, activeConversation, setActiveConversation, messages,
    pendingMessages, online, connected, retryAttempt, groupMembers,
    sendMessage, startDirectChat, createGroup, deleteMessage, flushPending,
  } = chat;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, pendingMessages.length]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !activeConversation) return;
    const text = input;
    setInput('');
    await sendMessage(text, activeConversation);
  }

  function openConv(c: Conversation) {
    setActiveConversation(c);
    setSidebarOpen(false);
  }

  const pendingForActive = pendingMessages.filter((p) => {
    if (!activeConversation) return false;
    if (activeConversation.type === 'direct') return p.recipientId === activeConversation.id;
    return p.groupId === activeConversation.id;
  });

  return (
    <div className="h-screen flex bg-slate-900 text-white overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0 fixed md:relative z-40 w-80 h-full bg-slate-800 border-r border-slate-700 flex flex-col transition-transform`}
      >
        <div className="p-4 border-b border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-blue-500 flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-lg">Pulse Chat</span>
            </div>
            <button
              onClick={signOut}
              className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-700 transition"
              title="Sign out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-2 mb-3">
            {user && <Avatar name={user.displayName} color={user.avatarColor} size={32} />}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.displayName}</p>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>

          <button
            onClick={() => setShowNew(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium rounded-lg transition"
          >
            <Plus className="w-4 h-4" />
            New chat
          </button>
        </div>

        {/* connection status */}
        <div className="px-4 py-2 border-b border-slate-700">
          <div className="flex items-center gap-2 text-xs">
            {online && connected ? (
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Wifi className="w-3.5 h-3.5" /> Connected
              </span>
            ) : !online ? (
              <span className="flex items-center gap-1.5 text-amber-400">
                <WifiOff className="w-3.5 h-3.5" /> Offline — messages queued
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-amber-400">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Reconnecting{retryAttempt > 0 ? ` (attempt ${retryAttempt})` : ''}…
              </span>
            )}
            {pendingMessages.length > 0 && (
              <span className="flex items-center gap-1 text-slate-500 ml-auto">
                <CloudOff className="w-3.5 h-3.5" /> {pendingMessages.length} queued
                {online && (
                  <button onClick={flushPending} className="ml-1 text-blue-400 hover:underline">send now</button>
                )}
              </span>
            )}
          </div>
        </div>

        {/* conversations list */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {conversations.length === 0 && (
            <div className="text-center text-slate-500 text-sm py-10 px-4">
              No conversations yet. Click <strong>New chat</strong> to start.
            </div>
          )}
          {conversations.map((c) => {
            const isActive = activeConversation?.id === c.id && activeConversation?.type === c.type;
            return (
              <button
                key={`${c.type}-${c.id}`}
                onClick={() => openConv(c)}
                className={`w-full flex items-center gap-3 p-3 rounded-lg transition text-left ${
                  isActive ? 'bg-blue-500/20 border border-blue-500/30' : 'hover:bg-slate-700/50'
                }`}
              >
                {c.type === 'group' ? (
                  <div className="w-10 h-10 rounded-full bg-slate-600 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5 text-slate-200" />
                  </div>
                ) : (
                  <Avatar name={c.name} color={c.avatarColor} />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{c.name}</p>
                  {c.lastMessage && (
                    <p className="text-xs text-slate-500 truncate">{c.lastMessage}</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main chat pane */}
      <main className="flex-1 flex flex-col min-w-0">
        {!activeConversation ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
            <div className="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center mb-4">
              <MessageCircle className="w-10 h-10 text-slate-600" />
            </div>
            <p className="text-lg font-medium text-slate-400">No conversation selected</p>
            <p className="text-sm mt-1">Pick a chat or start a new one.</p>
            <button
              onClick={() => { setSidebarOpen(true); }}
              className="md:hidden mt-4 px-4 py-2 bg-slate-800 rounded-lg text-sm"
            >
              Open conversations
            </button>
          </div>
        ) : (
          <>
            {/* header */}
            <div className="flex items-center gap-3 p-4 border-b border-slate-700 bg-slate-800">
              <button
                onClick={() => setSidebarOpen(true)}
                className="md:hidden text-slate-400 hover:text-white"
              >
                <Users className="w-5 h-5" />
              </button>
              {activeConversation.type === 'group' ? (
                <div className="w-10 h-10 rounded-full bg-slate-600 flex items-center justify-center">
                  <Users className="w-5 h-5 text-slate-200" />
                </div>
              ) : (
                <Avatar name={activeConversation.name} color={activeConversation.avatarColor} />
              )}
              <div className="flex-1 min-w-0">
                <h2 className="font-semibold truncate">{activeConversation.name}</h2>
                {activeConversation.type === 'group' && groupMembers.length > 0 && (
                  <p className="text-xs text-slate-500 truncate">
                    {groupMembers.map((m) => m.displayName).join(', ')}
                  </p>
                )}
                {activeConversation.type === 'direct' && (
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <User className="w-3 h-3" /> Direct message
                  </p>
                )}
              </div>
            </div>

            {/* messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2 bg-slate-900">
              {messages.length === 0 && pendingForActive.length === 0 && (
                <div className="text-center text-slate-600 text-sm py-10">
                  No messages yet. Say hello!
                </div>
              )}
              {messages.map((m) => {
                const mine = m.senderId === user?.id;
                return (
                  <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'} group`}>
                    <div
                      className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                        mine
                          ? 'bg-blue-500 text-white rounded-br-sm'
                          : 'bg-slate-800 text-slate-100 rounded-bl-sm'
                      }`}
                    >
                      {activeConversation.type === 'group' && !mine && (
                        <p className="text-xs font-semibold mb-0.5" style={{ color: '#93c5fd' }}>
                          {groupMembers.find((gm) => gm.id === m.senderId)?.displayName ?? 'Unknown'}
                        </p>
                      )}
                      <p className="text-sm whitespace-pre-wrap break-words">{m.content}</p>
                      <div className="flex items-center justify-end gap-2 mt-0.5">
                        <span className={`text-[10px] ${mine ? 'text-blue-100' : 'text-slate-500'}`}>
                          {formatTime(m.createdAt)}
                        </span>
                        {mine && (
                          <button
                            onClick={() => deleteMessage(m.id)}
                            className="opacity-0 group-hover:opacity-100 transition text-blue-100 hover:text-red-300"
                            title="Delete"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {/* pending (offline-queued) messages */}
              {pendingForActive.map((p) => (
                <div key={p.tempId} className="flex justify-end">
                  <div className="max-w-[75%] rounded-2xl px-4 py-2 bg-blue-500/40 text-white rounded-br-sm border border-blue-400/30">
                    <p className="text-sm whitespace-pre-wrap break-words">{p.content}</p>
                    <span className="text-[10px] text-blue-100 flex items-center gap-1 mt-0.5">
                      <CloudOff className="w-3 h-3" /> Queued — will send when back online
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* composer */}
            <form onSubmit={handleSend} className="p-4 border-t border-slate-700 bg-slate-800 flex items-center gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={online ? 'Type a message…' : 'You are offline — messages will be queued'}
                className="flex-1 px-4 py-2.5 bg-slate-900/60 border border-slate-700 rounded-full text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="w-10 h-10 rounded-full bg-blue-500 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition shrink-0"
              >
                <Send className="w-5 h-5 text-white" />
              </button>
            </form>
          </>
        )}
      </main>

      <NewChatModal
        open={showNew}
        onClose={() => setShowNew(false)}
        onStartDirect={startDirectChat}
        onCreateGroup={createGroup}
      />
    </div>
  );
}
