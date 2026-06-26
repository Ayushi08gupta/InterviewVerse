const User = require('../models/User');
const Interview = require('../models/Interview');
const Report = require('../models/Report');
const Resume = require('../models/Resume');

const getAdminStats = async (req, res, next) => {
  try {
    const [totalUsers, totalInterviews, completedInterviews, activeUsers] = await Promise.all([
      User.countDocuments({ role: 'candidate' }),
      Interview.countDocuments(),
      Interview.countDocuments({ status: 'completed' }),
      User.countDocuments({ lastLogin: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } })
    ]);

    const recentUsers = await User.find({ role: 'candidate' }).sort({ createdAt: -1 }).limit(5).select('name email createdAt interviewCount averageScore');
    const recentInterviews = await Interview.find({ status: 'completed' }).sort({ createdAt: -1 }).limit(5).populate('user', 'name email');

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const dailyActivity = await Interview.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    const interviewsByType = await Interview.aggregate([
      { $group: { _id: '$type', count: { $sum: 1 } } }
    ]);

    const avgScoreResult = await Report.aggregate([
      { $group: { _id: null, avg: { $avg: '$scores.overall' } } }
    ]);
    const averageScore = avgScoreResult[0]?.avg ? Math.round(avgScoreResult[0].avg) : 0;

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalInterviews,
        completedInterviews,
        activeUsers,
        averageScore,
        recentUsers,
        recentInterviews,
        dailyActivity,
        interviewsByType
      }
    });
  } catch (error) {
    next(error);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const filter = { role: 'candidate' };
    if (search) filter.$or = [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];

    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({ success: true, users, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (user.role === 'admin') return res.status(403).json({ success: false, message: 'Cannot modify admin accounts.' });

    user.isActive = !user.isActive;
    await user.save();

    res.json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}.`, user });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAdminStats, getAllUsers, toggleUserStatus };
