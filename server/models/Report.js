const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  interview: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Interview',
    required: true
  },
  candidateName: String,
  interviewType: String,
  interviewDate: Date,
  scores: {
    technical: Number,
    communication: Number,
    confidence: Number,
    clarity: Number,
    problemSolving: Number,
    leadership: Number,
    overall: Number
  },
  strengths: [String],
  weaknesses: [String],
  recommendations: [String],
  detailedFeedback: String,
  questionsAnalysis: [{
    question: String,
    answer: String,
    score: Number,
    feedback: String,
    answerQualityStatus: { type: String, enum: ['Strong', 'Needs Refinement', 'Incorrect', 'Incomplete'], default: 'Needs Refinement' },
    answerMode: { type: String, enum: ['refine', 'correct'], default: 'correct' },
    issueExplanation: String,
    whatInterviewerExpected: String,
    reasoning: String,
    whatYouDidWell: [String],
    whatWasMissing: [String],
    mistakes: [String],
    idealAnswer: String,
    refinedAnswer: String,
    improvementSuggestions: [String],
    whyIdealIsBetter: [String]
  }],
  learningRoadmap: [String],
  recruiterPerspective: String,
  practiceAreas: [String],
  pdfGenerated: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

reportSchema.index({ user: 1, createdAt: -1 });
reportSchema.index({ interview: 1 }, { unique: true });

module.exports = mongoose.model('Report', reportSchema);
