const jwt = require('jsonwebtoken');
const User = require('../models/User');

const publicUser = (u) => ({
  id: String(u._id || u.id),
  name: u.name,
  email: u.email,
  role: u.role,
  city: u.city,
  phone: u.phone,
  createdAt: u.createdAt,
});

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Account not found' });
    res.json(publicUser(user));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Something went wrong' });
  }
};

const updateMe = async (req, res) => {
  try {
    const { name, city, phone } = req.body || {};

    const current = await User.findById(req.user.id);
    if (!current) return res.status(404).json({ error: 'Account not found' });

    const updates = {};
    if (name !== undefined) {
      const n = String(name).trim();
      if (!n || n.length > 100) {
        return res.status(400).json({ error: 'Name is required (up to 100 characters)' });
      }
      updates.name = n;
    }
    if (city !== undefined) updates.city = String(city).trim().slice(0, 100) || null;
    if (phone !== undefined) updates.phone = String(phone).trim().slice(0, 30) || null;

    const user = await User.findByIdAndUpdate(current._id, updates, { new: true });

    const token = jwt.sign({ id: String(user._id), role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });

    res.json({ token, user: publicUser(user) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Something went wrong' });
  }
};

module.exports = { getMe, updateMe };