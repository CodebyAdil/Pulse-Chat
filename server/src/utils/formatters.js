/**
 * Serialize a Mongoose User document for public API responses.
 */
export function publicUser(user) {
  return {
    id: String(user._id),
    email: user.email,
    displayName: user.displayName,
    avatarColor: user.avatarColor,
  };
}

/**
 * Serialize a Mongoose Message document for API responses and Socket.io events.
 */
export function formatMessage(msg) {
  return {
    id: String(msg._id),
    senderId: String(msg.senderId),
    recipientId: msg.recipientId ? String(msg.recipientId) : null,
    groupId: msg.groupId ? String(msg.groupId) : null,
    content: msg.content,
    createdAt: msg.createdAt.toISOString(),
  };
}
