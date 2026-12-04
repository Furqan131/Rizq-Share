const FoodPost = require('../models/FoodPost');
const PasswordResetToken = require('../models/PasswordResetToken');
const { deleteImage } = require('../utils/cloudinary');

const HOUR = 60 * 60 * 1000;
const KEEP_DAYS = 30;

async function runCleanup() {
  const now = new Date();

  const expired = await FoodPost.updateMany(
    { status: 'AVAILABLE', expiresAt: { $lt: now } },
    { $set: { status: 'EXPIRED' } }
  );

  const cutoff = new Date(Date.now() - KEEP_DAYS * 24 * HOUR);
  const old = await FoodPost.find({ status: 'EXPIRED', expiresAt: { $lt: cutoff } })
    .select('_id imagePublicId')
    .lean();

  let removed = 0;
  if (old.length > 0) {
    const result = await FoodPost.deleteMany({ _id: { $in: old.map((p) => p._id) } });
    removed = result.deletedCount || 0;
    for (const post of old) await deleteImage(post.imagePublicId);
  }

  await PasswordResetToken.deleteMany({ expiresAt: { $lt: now } });

  const markedCount = expired.modifiedCount || 0;
  if (markedCount || removed) {
    console.log(`Cleanup: ${markedCount} post(s) marked expired, ${removed} old post(s) deleted`);
  }
  return { expired: markedCount, removed };
}

function startCleanupJob() {
  const safeRun = () =>
    runCleanup().catch((error) => console.error('Cleanup failed:', error.message));
  setTimeout(safeRun, 10 * 1000).unref();
  setInterval(safeRun, HOUR).unref();
}

module.exports = { runCleanup, startCleanupJob };