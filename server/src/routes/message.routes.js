import { Router } from 'express';
import { Group, Message } from '../models/index.js';
import { authMiddleware } from '../middleware/auth.js';
import { formatMessage } from '../utils/formatters.js';

const router = Router();

router.get('/', authMiddleware, async (req, res) => {
  const { conversationId, type } = req.query;
  const uid = req.user._id;

  let query = {};
  if (type === 'direct') {
    query = {
      $or: [
        { senderId: uid, recipientId: conversationId },
        { senderId: conversationId, recipientId: uid },
      ],
    };
  } else if (type === 'group') {
    const group = await Group.findById(conversationId);
    if (!group || !group.members.some((m) => m.equals(uid))) {
      return res.status(403).json({ error: 'Not a member of this group' });
    }
    query = { groupId: conversationId };
  } else {
    return res.status(400).json({ error: 'type must be direct or group' });
  }

  const messages = await Message.find(query).sort({ createdAt: 1 }).limit(500);
  res.json(messages.map(formatMessage));
});

router.post('/', authMiddleware, async (req, res) => {
  const { content, recipientId, groupId } = req.body || {};
  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'content is required' });
  }
  if (!recipientId && !groupId) {
    return res.status(400).json({ error: 'recipientId or groupId is required' });
  }

  if (groupId) {
    const group = await Group.findById(groupId);
    if (!group || !group.members.some((m) => m.equals(req.user._id))) {
      return res.status(403).json({ error: 'Not a member of this group' });
    }
  }

  const msg = await Message.create({
    senderId: req.user._id,
    recipientId: recipientId || null,
    groupId: groupId || null,
    content: content.trim(),
  });

  const populated = formatMessage(msg);
  req.io.emitMessage(populated);
  res.json(populated);
});

router.delete('/:id', authMiddleware, async (req, res) => {
  const msg = await Message.findById(req.params.id);
  if (!msg) return res.status(404).json({ error: 'Message not found' });
  if (!msg.senderId.equals(req.user._id)) {
    return res.status(403).json({ error: 'You can only delete your own messages' });
  }

  await msg.deleteOne();
  req.io.emitDelete(String(msg._id));
  res.status(204).end();
});

export default router;
