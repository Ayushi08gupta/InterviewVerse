const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  answer: { type: String, default: '' },
  evaluation: {

    score: {
        type: Number,
        default: 0
    },

    candidateAnswer: {
        type: String,
        default: ''
    },

    framedAnswer: {
        type: String,
        default: ''
    },

    quality: {
        type: String,
        enum: ['valid', 'invalid'],
        default: 'valid'
    }

},
  difficulty: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'intermediate'
  },
  category: String,
  isFollowUp: { type: Boolean, default: false },
  timeSpent: { type: Number, default: 0 }
});

const interviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  resume: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resume'
  },
  type: {
    type: String,
    enum: ['hr', 'technical', 'managerial'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed', 'abandoned'],
    default: 'pending'
  },
  questions: [questionSchema],
  currentQuestionIndex: {
    type: Number,
    default: 0
  },
  scores: {
    technical: { type: Number, default: 0 },
    communication: { type: Number, default: 0 },
    confidence: { type: Number, default: 0 },
    clarity: { type: Number, default: 0 },
    problemSolving: { type: Number, default: 0 },
    leadership: { type: Number, default: 0 },
    overall: { type: Number, default: 0 }
  },
  duration: { type: Number, default: 0 },
  startedAt: Date,
  completedAt: Date,
  skills: [String],
  jobRole: String,
  difficulty: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'intermediate'
  }
}, { timestamps: true });

interviewSchema.index({ user: 1, createdAt: -1 });
interviewSchema.index({ user: 1, status: 1 });
interviewSchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('Interview', interviewSchema);
