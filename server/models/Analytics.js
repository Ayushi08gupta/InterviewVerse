const mongoose = require('mongoose');

const analyticsSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true
  },
  totalUsers: { type: Number, default: 0 },
  newUsers: { type: Number, default: 0 },
  totalInterviews: { type: Number, default: 0 },
  completedInterviews: { type: Number, default: 0 },
  averageScore: { type: Number, default: 0 },
  interviewsByType: {
    hr: { type: Number, default: 0 },
    technical: { type: Number, default: 0 },
    managerial: { type: Number, default: 0 }
  },
  activeUsers: { type: Number, default: 0 }
}, { timestamps: true });

analyticsSchema.index({ date: -1 }, { unique: true });

module.exports = mongoose.model('Analytics', analyticsSchema);
