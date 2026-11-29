export type User = {
  id: string;
  email: string;
  displayName: string;
  avatarColor: string;
};

export type Conversation = {
  id: string;
  type: 'direct' | 'group';
  name: string;
  avatarColor: string;
  lastMessage?: string;
  lastAt?: string;
};

export type Message = {
  id: string;
  senderId: string;
  recipientId: string | null;
  groupId: string | null;
  content: string;
  createdAt: string;
  senderName?: string;
  senderColor?: string;
};

export type Group = {
  id: string;
  name: string;
  createdBy: string;
  createdAt: string;
};

export type GroupMember = {
  id: string;
  displayName: string;
  avatarColor: string;
};

export type PendingMsg = {
  tempId: string;
  content: string;
  recipientId: string | null;
  groupId: string | null;
};

export type AuthResponse = {
  token: string;
  user: User;
};
