const FoodPost = require('../models/FoodPost');
const User = require('../models/User');
const { deleteImage, isOurImage } = require('../utils/cloudinary');

const serverError = (res, error) => {
  console.error(error);
  res.status(500).json({ error: 'Something went wrong' });
};

const clean = (value, max) => String(value || '').trim().slice(0, max);

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createPost = async (req, res) => {
  try {
    const { title, description, quantity, city, area, address, expiresAt, imageUrl, imagePublicId } =
      req.body || {};

    if (!title || !quantity || !city || !area || !address || !expiresAt) {
      return res.status(400).json({ error: 'Please fill in all required fields' });
    }

    const expiryDate = new Date(expiresAt);
    if (isNaN(expiryDate.getTime()) || expiryDate <= new Date()) {
      return res.status(400).json({ error: 'Expiry time must be a valid time in the future' });
    }

    let photo = {};
    if (imageUrl) {
      if (!isOurImage(imageUrl, imagePublicId)) {
        return res.status(400).json({ error: 'The photo is not valid. Please upload it again.' });
      }
      photo = { imageUrl, imagePublicId };
    }

    const poster = await User.findById(req.user.id).select('role');
    const approval = poster && poster.role === 'ADMIN' ? 'APPROVED' : 'PENDING';

    const post = await FoodPost.create({
      title: clean(title, 120),
      description: description ? clean(description, 1000) : null,
      quantity: clean(quantity, 80),
      city: clean(city, 100),
      area: clean(area, 100),
      address: clean(address, 250),
      expiresAt: expiryDate,
      donorId: req.user.id,
      approval,
      ...photo,
    });

    res.status(201).json({ ...post.toObject(), id: String(post._id) });
  } catch (error) {
    serverError(res, error);
  }
};

const getPosts = async (req, res) => {
  try {
    const { city, area } = req.query;
    const limit = Math.min(parseInt(req.query.limit, 10) || 100, 100);

    const filter = {
      status: 'AVAILABLE',
      approval: 'APPROVED',
      expiresAt: { $gt: new Date() },
    };
    if (city) filter.city = new RegExp(`^${escapeRegex(String(city).trim())}$`, 'i');
    if (area) filter.area = new RegExp(escapeRegex(String(area).trim()), 'i');

    const posts = await FoodPost.find(filter)
      .sort({ expiresAt: 1 })
      .limit(limit)
      .populate('donorId', 'name')
      .lean();

    const sanitized = posts.map(({ address, imagePublicId, donorId, ...rest }) => ({
      ...rest,
      id: String(rest._id),
      donor: donorId ? { name: donorId.name } : null,
    }));

    res.json(sanitized);
  } catch (error) {
    serverError(res, error);
  }
};

const getPublicStats = async (req, res) => {
  try {
    const [available, collected, members] = await Promise.all([
      FoodPost.countDocuments({
        status: 'AVAILABLE',
        approval: 'APPROVED',
        expiresAt: { $gt: new Date() },
      }),
      FoodPost.countDocuments({ status: 'COLLECTED' }),
      User.countDocuments(),
    ]);
    res.json({ available, collected, members });
  } catch (error) {
    serverError(res, error);
  }
};

const claimPost = async (req, res) => {
  try {
    const { id } = req.params;

    const updated = await FoodPost.findOneAndUpdate(
      {
        _id: id,
        status: 'AVAILABLE',
        approval: 'APPROVED',
        expiresAt: { $gt: new Date() },
        donorId: { $ne: req.user.id },
      },
      { $set: { status: 'CLAIMED', claimedById: req.user.id } },
      { new: true }
    ).populate('donorId', 'name phone');

    if (!updated) {
      return res.status(409).json({ error: 'This post is no longer available' });
    }

    const obj = updated.toObject();
    res.json({
      ...obj,
      id: String(obj._id),
      donor: obj.donorId ? { name: obj.donorId.name, phone: obj.donorId.phone } : null,
    });
  } catch (error) {
    serverError(res, error);
  }
};

const markCollected = async (req, res) => {
  try {
    const updated = await FoodPost.findOneAndUpdate(
      { _id: req.params.id, donorId: req.user.id, status: 'CLAIMED' },
      { $set: { status: 'COLLECTED' } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Claimed post not found' });
    }

    res.json({ message: 'Marked as collected' });
  } catch (error) {
    serverError(res, error);
  }
};

const releaseClaim = async (req, res) => {
  try {
    const me = req.user.id;
    const updated = await FoodPost.findOneAndUpdate(
      {
        _id: req.params.id,
        status: 'CLAIMED',
        $or: [{ claimedById: me }, { donorId: me }],
      },
      { $set: { status: 'AVAILABLE', claimedById: null } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Claimed post not found' });
    }

    res.json({ message: 'The food is available again' });
  } catch (error) {
    serverError(res, error);
  }
};

const cancelPost = async (req, res) => {
  try {
    const { id } = req.params;

    const post = await FoodPost.findOne({ _id: id, donorId: req.user.id }).select(
      '_id status imagePublicId'
    );
    if (!post) return res.status(404).json({ error: 'Post not found' });

    if (post.status === 'CLAIMED' || post.status === 'COLLECTED') {
      return res.status(409).json({
        error:
          post.status === 'CLAIMED'
            ? 'Someone has claimed this food. Release the claim first, or mark it as collected.'
            : 'This food was already collected, so it stays in your history.',
      });
    }

    const deleted = await FoodPost.findOneAndDelete({
      _id: id,
      donorId: req.user.id,
      status: { $in: ['AVAILABLE', 'EXPIRED'] },
    });
    if (!deleted) {
      return res.status(409).json({
        error: 'This post just changed, so it could not be cancelled. Please refresh.',
      });
    }

    deleteImage(post.imagePublicId);
    res.json({ message: 'Post cancelled' });
  } catch (error) {
    serverError(res, error);
  }
};

const getMyPosts = async (req, res) => {
  try {
    const posts = await FoodPost.find({ donorId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('claimedById', 'name phone')
      .lean();

    res.json(
      posts.map((p) => ({
        ...p,
        id: String(p._id),
        claimedBy: p.claimedById ? { name: p.claimedById.name, phone: p.claimedById.phone } : null,
      }))
    );
  } catch (error) {
    serverError(res, error);
  }
};

const getMyClaims = async (req, res) => {
  try {
    const posts = await FoodPost.find({ claimedById: req.user.id })
      .sort({ createdAt: -1 })
      .populate('donorId', 'name phone')
      .lean();

    res.json(
      posts.map((p) => ({
        ...p,
        id: String(p._id),
        donor: p.donorId ? { name: p.donorId.name, phone: p.donorId.phone } : null,
      }))
    );
  } catch (error) {
    serverError(res, error);
  }
};

module.exports = {
  createPost,
  getPosts,
  getPublicStats,
  claimPost,
  markCollected,
  releaseClaim,
  cancelPost,
  getMyPosts,
  getMyClaims,
};