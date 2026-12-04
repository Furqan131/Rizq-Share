const User = require('../models/User');
const FoodPost = require('../models/FoodPost');
const ContactMessage = require('../models/ContactMessage');
const { deleteImage } = require('../utils/cloudinary');

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Something went wrong' });
  }
};

const getStats = handle(async (req, res) => {
  const now = new Date();
  const [users, admins, posts, available, claimed, collected, pendingPosts, unreadMessages] =
    await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'ADMIN' }),
      FoodPost.countDocuments(),
      FoodPost.countDocuments({
        status: 'AVAILABLE',
        approval: 'APPROVED',
        expiresAt: { $gt: now },
      }),
      FoodPost.countDocuments({ status: 'CLAIMED' }),
      FoodPost.countDocuments({ status: 'COLLECTED' }),
      FoodPost.countDocuments({
        approval: 'PENDING',
        status: 'AVAILABLE',
        expiresAt: { $gt: now },
      }),
      ContactMessage.countDocuments({ isRead: false }),
    ]);

  res.json({ users, admins, posts, available, claimed, collected, pendingPosts, unreadMessages });
});

const getAllPosts = handle(async (req, res) => {
  const { approval } = req.query;
  let filter = ['PENDING', 'APPROVED', 'REJECTED'].includes(approval) ? { approval } : {};
  if (approval === 'PENDING') {
    filter = { approval: 'PENDING', status: 'AVAILABLE', expiresAt: { $gt: new Date() } };
  }

  const posts = await FoodPost.find(filter)
    .sort({ createdAt: -1 })
    .limit(200)
    .populate('donorId', 'name email')
    .populate('claimedById', 'name')
    .lean();

  res.json(
    posts.map((p) => ({
      ...p,
      id: String(p._id),
      donor: p.donorId ? { name: p.donorId.name, email: p.donorId.email } : null,
      claimedBy: p.claimedById ? { name: p.claimedById.name } : null,
    }))
  );
});

const approvePost = handle(async (req, res) => {
  const updated = await FoodPost.findOneAndUpdate(
    { _id: req.params.id, approval: { $ne: 'APPROVED' } },
    { $set: { approval: 'APPROVED', rejectionReason: null } },
    { new: true }
  );
  if (!updated) {
    return res.status(404).json({ error: 'Post not found or already approved' });
  }
  res.json({ message: 'Post approved' });
});

const rejectPost = handle(async (req, res) => {
  const reason = String((req.body || {}).reason || '').trim().slice(0, 200);

  const updated = await FoodPost.findOneAndUpdate(
    { _id: req.params.id, status: 'AVAILABLE' },
    { $set: { approval: 'REJECTED', rejectionReason: reason || null } },
    { new: true }
  );
  if (!updated) {
    return res.status(404).json({ error: 'Post not found, or it was already claimed' });
  }
  res.json({ message: 'Post rejected' });
});

const deletePost = handle(async (req, res) => {
  const deleted = await FoodPost.findByIdAndDelete(req.params.id).select('imagePublicId');
  if (!deleted) return res.status(404).json({ error: 'Post not found' });
  deleteImage(deleted.imagePublicId);
  res.json({ message: 'Post deleted' });
});

const getUsers = handle(async (req, res) => {
  const [users, postCounts, claimCounts] = await Promise.all([
    User.find()
      .sort({ createdAt: -1 })
      .limit(200)
      .select('name email role city phone createdAt')
      .lean(),
    FoodPost.aggregate([{ $group: { _id: '$donorId', count: { $sum: 1 } } }]),
    FoodPost.aggregate([
      { $match: { claimedById: { $ne: null } } },
      { $group: { _id: '$claimedById', count: { $sum: 1 } } },
    ]),
  ]);

  const postMap = new Map(postCounts.map((x) => [String(x._id), x.count]));
  const claimMap = new Map(claimCounts.map((x) => [String(x._id), x.count]));

  res.json(
    users.map((u) => {
      const id = String(u._id);
      return {
        ...u,
        id,
        _count: {
          posts: postMap.get(id) || 0,
          claims: claimMap.get(id) || 0,
        },
      };
    })
  );
});

const setUserRole = handle(async (req, res) => {
  const { role } = req.body || {};
  if (!['ADMIN', 'MEMBER'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }
  if (String(req.params.id) === String(req.user.id)) {
    return res.status(400).json({ error: "You can't change your own role" });
  }

  const dbRole = role === 'ADMIN' ? 'ADMIN' : 'RECEIVER';
  const updated = await User.findByIdAndUpdate(
    req.params.id,
    { $set: { role: dbRole } },
    { new: true }
  );
  if (!updated) return res.status(404).json({ error: 'User not found' });
  res.json({ message: 'Role updated' });
});

const getMessages = handle(async (req, res) => {
  const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(200).lean();
  res.json(messages.map((m) => ({ ...m, id: String(m._id) })));
});

const markMessageRead = handle(async (req, res) => {
  const updated = await ContactMessage.findByIdAndUpdate(
    req.params.id,
    { $set: { isRead: true } },
    { new: true }
  );
  if (!updated) return res.status(404).json({ error: 'Message not found' });
  res.json({ message: 'Marked as read' });
});

const deleteMessage = handle(async (req, res) => {
  const deleted = await ContactMessage.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Message not found' });
  res.json({ message: 'Message deleted' });
});

module.exports = {
  getStats,
  getAllPosts,
  approvePost,
  rejectPost,
  deletePost,
  getUsers,
  setUserRole,
  getMessages,
  markMessageRead,
deleteMessage,
};