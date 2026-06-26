const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const Interview = require('../models/Interview');
const Report = require('../models/Report');

const router = express.Router();

router.get('/performance', protect, async (req, res, next) => {
  try {
    const last6Months = new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000);
    const reports = await Report.find({ user: req.user._id, createdAt: { $gte: last6Months } })
      .sort({ createdAt: 1 })
      .select('scores interviewType createdAt');

    res.json({ success: true, data: reports });
  } catch (error) {
    next(error);
  }
});

router.get('/skill-breakdown', protect, async (req, res, next) => {
  try {
    const reports = await Report.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(10);

    if (!reports.length) return res.json({ success: true, data: [] });

    const avg = (field) => Math.round(reports.reduce((s, r) => s + (r.scores?.[field] || 0), 0) / reports.length);

    const breakdown = [
      { skill: 'Technical', score: avg('technical') },
      { skill: 'Communication', score: avg('communication') },
      { skill: 'Confidence', score: avg('confidence') },
      { skill: 'Clarity', score: avg('clarity') },
      { skill: 'Problem Solving', score: avg('problemSolving') },
      { skill: 'Leadership', score: avg('leadership') }
    ];

    res.json({ success: true, data: breakdown });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
