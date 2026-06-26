const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  parsedData: {
    name: String,
    email: String,
    phone: String,
    summary: String,
    skills: [String],
    education: [{
      degree: String,
      institution: String,
      year: String,
      gpa: String
    }],
    experience: [{
      title: String,
      company: String,
      duration: String,
      description: String
    }],
    projects: [{
      name: String,
      description: String,
      technologies: [String]
    }],
    certifications: [String],
    languages: [String]
  },
  rawText: String,
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

resumeSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Resume', resumeSchema);
