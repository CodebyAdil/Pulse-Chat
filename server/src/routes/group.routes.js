import { Router } from 'express';
import { Group } from '../models/index.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.post('/', authMiddleware, async (req, res) => {
  const { name, memberIds } = req.body || {};
  if (!name || !Array.isArray(memberIds) || memberIds.length === 0) {
    return res.status(400).json({ error: 'name and memberIds[] are required' });
  }

  const allMembers = [...new Set([String(req.user._id), ...memberIds])];
  const group = await Group.create({
    name,
    createdBy: req.user._id,
    members: allMembers,
  });

  res.json({
    id: String(group._id),
    name: group.name,
    createdBy: String(group.createdBy),
    createdAt: group.createdAt.toISOString(),
  });
});

router.get('/:id/members', authMiddleware, async (req, res) => {
  const group = await Group.findById(req.params.id).populate('members');
  if (!group) return res.status(404).json({ error: 'Group not found' });
  if (!group.members.some((m) => String(m._id) === String(req.user._id))) {
    return res.status(403).json({ error: 'Not a member' });
  }

  res.json(
    group.members.map((m) => ({
      id: String(m._id),
      displayName: m.displayName,
      avatarColor: m.avatarColor,
    }))
  );
});

export default router;
