import { Router } from 'express';
import { User, Group, Message } from '../models/index.js';
import { authMiddleware } from '../middleware/auth.js';
import { publicUser } from '../utils/formatters.js';

const router = Router();

router.get('/users', authMiddleware, async (req, res) => {
  const users = await User.find({ _id: { $ne: req.user._id } }).limit(100);
  res.json(users.map(publicUser));
});

router.get('/conversations', authMiddleware, async (req, res) => {
  const uid = req.user._id;

  const dmMessages = await Message.find({
    $or: [{ senderId: uid }, { recipientId: uid }],
  }).sort({ createdAt: -1 });

  const directMap = new Map();
  for (const m of dmMessages) {
    const partnerId = String(m.senderId.equals(uid) ? m.recipientId : m.senderId);
    if (!partnerId || directMap.has(partnerId)) continue;
    directMap.set(partnerId, { lastMessage: m.content, lastAt: m.createdAt });
  }

  const partnerIds = [...directMap.keys()];
  const partners = partnerIds.length
    ? await User.find({ _id: { $in: partnerIds } })
    : [];

  const directs = partners.map((p) => ({
    id: String(p._id),
    type: 'direct',
    name: p.displayName,
    avatarColor: p.avatarColor,
    lastMessage: directMap.get(String(p._id))?.lastMessage,
    lastAt: directMap.get(String(p._id))?.lastAt?.toISOString(),
  }));

  const groups = await Group.find({ members: uid }).sort({ createdAt: -1 });
  const groupsConv = groups.map((g) => ({
    id: String(g._id),
    type: 'group',
    name: g.name,
    avatarColor: '#475569',
    lastAt: g.createdAt.toISOString(),
  }));

  const all = [...directs, ...groupsConv].sort((a, b) =>
    (b.lastAt || '').localeCompare(a.lastAt || '')
  );
  res.json(all);
});

export default router;
