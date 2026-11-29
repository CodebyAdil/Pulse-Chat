import { useEffect, useState } from 'react';
import { Search, UserPlus, Users, X, Loader2, Check } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { User } from '@/lib/types';

type Props = {
  open: boolean;
  onClose: () => void;
  onStartDirect: (partnerId: string) => void;
  onCreateGroup: (name: string, memberIds: string[]) => void;
};

export function NewChatModal({ open, onClose, onStartDirect, onCreateGroup }: Props) {
  const { user } = useAuth();
  const [mode, setMode] = useState<'direct' | 'group' | null>(null);
  const [groupName, setGroupName] = useState('');
  const [search, setSearch] = useState('');
  const [userList, setUserList] = useState<User[]>([]);
  const [results, setResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<User[]>([]);

  useEffect(() => {
    if (!open) {
      setMode(null);
      setSelected([]);
      setGroupName('');
      setSearch('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    api
      .listUsers()
      .then((list) => {
        const filtered = list.filter((u) => u.id !== user?.id);
        setUserList(filtered);
        setResults(filtered);
      })
      .catch((err) => console.error('list users', err));
  }, [open, user]);

  function runSearch(q: string) {
    setSearch(q);
    setSearching(true);
    const filtered = q.trim()
      ? userList.filter((u) => u.displayName.toLowerCase().includes(q.toLowerCase()))
      : userList;
    setResults(filtered);
    setSearching(false);
  }

  if (!open) return null;

  function toggleSelect(p: User) {
    setSelected((prev) =>
      prev.some((s) => s.id === p.id) ? prev.filter((s) => s.id !== p.id) : [...prev, p]
    );
  }

  function handleStartDirect(p: User) {
    onStartDirect(p.id);
    onClose();
  }

  function handleCreateGroup() {
    if (!groupName.trim() || selected.length === 0) return;
    onCreateGroup(groupName.trim(), selected.map((s) => s.id));
    onClose();
  }

  const list = search ? results : userList;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-md bg-slate-800 rounded-2xl border border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          <h2 className="text-lg font-semibold text-white">New chat</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {!mode && (
          <div className="p-4 space-y-3">
            <button
              onClick={() => setMode('direct')}
              className="w-full flex items-center gap-3 p-4 rounded-xl bg-slate-900/50 hover:bg-slate-900 border border-slate-700 transition text-left"
            >
              <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                <UserPlus className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="text-white font-medium">Direct message</p>
                <p className="text-sm text-slate-400">Chat one-to-one with someone</p>
              </div>
            </button>
            <button
              onClick={() => setMode('group')}
              className="w-full flex items-center gap-3 p-4 rounded-xl bg-slate-900/50 hover:bg-slate-900 border border-slate-700 transition text-left"
            >
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <Users className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-white font-medium">Group chat</p>
                <p className="text-sm text-slate-400">Chat with multiple people</p>
              </div>
            </button>
          </div>
        )}

        {mode === 'direct' && (
          <div className="p-4">
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                value={search}
                onChange={(e) => runSearch(e.target.value)}
                autoFocus
                placeholder="Search people…"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
              />
              {searching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 animate-spin" />}
            </div>
            <div className="max-h-72 overflow-y-auto space-y-1">
              {list.length === 0 && (
                <p className="text-center text-slate-500 text-sm py-8">No people found.</p>
              )}
              {list.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleStartDirect(p)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-900/60 transition text-left"
                >
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-semibold text-sm" style={{ backgroundColor: p.avatarColor }}>
                    {p.displayName.slice(0, 1).toUpperCase()}
                  </div>
                  <span className="text-white text-sm font-medium">{p.displayName}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'group' && (
          <div className="p-4">
            <input
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name"
              className="w-full px-4 py-2.5 mb-3 bg-slate-900/60 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
            />
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                value={search}
                onChange={(e) => runSearch(e.target.value)}
                placeholder="Add members…"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
              />
            </div>

            {selected.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {selected.map((p) => (
                  <span key={p.id} className="flex items-center gap-1.5 bg-blue-500/20 text-blue-300 text-xs px-2.5 py-1 rounded-full">
                    {p.displayName}
                    <button onClick={() => toggleSelect(p)} className="hover:text-white"><X className="w-3 h-3" /></button>
                  </span>
                ))}
              </div>
            )}

            <div className="max-h-48 overflow-y-auto space-y-1">
              {list.map((p) => {
                const isSelected = selected.some((s) => s.id === p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => toggleSelect(p)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-900/60 transition text-left"
                  >
                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-semibold text-sm" style={{ backgroundColor: p.avatarColor }}>
                      {p.displayName.slice(0, 1).toUpperCase()}
                    </div>
                    <span className="text-white text-sm font-medium flex-1">{p.displayName}</span>
                    {isSelected && <Check className="w-4 h-4 text-blue-400" />}
                  </button>
                );
              })}
            </div>

            <button
              onClick={handleCreateGroup}
              disabled={!groupName.trim() || selected.length === 0}
              className="w-full mt-4 py-2.5 bg-blue-500 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium rounded-lg transition"
            >
              Create group
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
