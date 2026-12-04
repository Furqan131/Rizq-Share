const User = require('../models/User');

const requireAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('role').lean();

    if (!user || user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Admins only' });
    }
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Something went wrong' });
  }
};

module.exports = { requireAdmin };