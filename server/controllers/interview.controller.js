const Interview = require('../models/Interview');
const Resume = require('../models/Resume');
const Report = require('../models/Report');
const User = require('../models/User');
const {
  generateInterviewQuestions,
  generateFollowUpQuestion,
  evaluateAnswer,
  generateReportInsights,
  generateAnswerImprovements
} = require('../services/ai.service');

const createInterview = async (req, res, next) => {
  try {
    const { type, difficulty = 'intermediate', jobRole, skills: customSkills } = req.body;

    const resume = await Resume.findOne({ user: req.user._id, isActive: true });
    const skills = customSkills?.length > 0
      ? customSkills
      : (resume?.parsedData?.skills || []);

    const rawQuestions = await generateInterviewQuestions(type, skills, difficulty, resume?.parsedData || {});

    const questions = rawQuestions.map(q => ({
      text: q.text,
      difficulty: q.difficulty || difficulty,
      category: q.category || type,
      answer: '',
      isFollowUp: q.isFollowUp || false
    }));

    const interview = await Interview.create({
      user: req.user._id,
      resume: resume?._id,
      type,
      difficulty,
      jobRole,
      skills,
      questions,
      status: 'pending'
    });

    res.status(201).json({ success: true, interview });
  } catch (error) {
    next(error);
  }
};

const startInterview = async (req, res, next) => {
  try {
    const interview = await Interview.findOne({ _id: req.params.id, user: req.user._id });
    if (!interview) return res.status(404).json({ success: false, message: 'Interview not found.' });
    if (interview.status === 'completed') return res.status(400).json({ success: false, message: 'Interview already completed.' });

    interview.status = 'in-progress';
    interview.startedAt = new Date();
    await interview.save();

    res.json({ success: true, interview });
  } catch (error) {
    next(error);
  }
};

const submitAnswer = async (req, res, next) => {
  try {
    const { questionIndex, answer, timeSpent, voiceMetrics } = req.body;
    const interview = await Interview.findOne({ _id: req.params.id, user: req.user._id });

    if (!interview) return res.status(404).json({ success: false, message: 'Interview not found.' });
    if (interview.status !== 'in-progress') return res.status(400).json({ success: false, message: 'Interview is not in progress.' });

    const question = interview.questions[questionIndex];
    if (!question) return res.status(400).json({ success: false, message: 'Invalid question index.' });

    const evaluation = await evaluateAnswer(question.text, answer, interview.type, voiceMetrics || {});

    interview.questions[questionIndex].answer = answer;
    interview.questions[questionIndex].evaluation = evaluation;
    interview.questions[questionIndex].timeSpent = timeSpent || 0;
    interview.currentQuestionIndex = questionIndex + 1;
    await interview.save();

    const isLastQuestion = questionIndex >= interview.questions.length - 1;
    const shouldAddFollowUp = !isLastQuestion
      && evaluation.score < 45
      && interview.questions.filter(q => q.isFollowUp).length < 2;

    let followUpQuestion = null;
    if (shouldAddFollowUp) {
      followUpQuestion = await generateFollowUpQuestion(question.text, answer, interview.type, interview.skills);
      interview.questions.splice(questionIndex + 1, 0, {
        text: followUpQuestion.text,
        difficulty: followUpQuestion.difficulty,
        category: followUpQuestion.category,
        isFollowUp: true,
        answer: ''
      });
      await interview.save();
    }

    // Generate per-answer coaching/improvements (ideal answer, missing points, weaknesses)
    let improvements = [];
    try {
      improvements = await generateAnswerImprovements([{ question: question.text, answer }], interview.type);
    } catch (e) {
      console.warn('Per-answer improvement generation failed:', e?.message || e);
      improvements = [];
    }

    // Save improvements to question for persistence (optional)
    interview.questions[questionIndex].improvements = improvements[0] || {};
    await interview.save();

    res.json({
      success: true,
      evaluation,
      improvement: improvements[0] || {},
      followUpAdded: !!followUpQuestion,
      nextQuestion: interview.questions[questionIndex + 1] || null,
      isComplete: questionIndex >= interview.questions.length - 1
    });
  } catch (error) {
    next(error);
  }
};

const completeInterview = async (req, res, next) => {
  try {
    const interview = await Interview.findOne({ _id: req.params.id, user: req.user._id });
    if (!interview) return res.status(404).json({ success: false, message: 'Interview not found.' });

    const answeredQuestions = interview.questions.filter(q => q.answer && q.answer.trim());

    if (answeredQuestions.length === 0) {
      return res.status(400).json({ success: false, message: 'No answers submitted yet.' });
    }

    const scores = calculateScores(interview.questions, interview.type);

    interview.scores = scores;
    interview.status = 'completed';
    interview.completedAt = new Date();
    interview.duration = interview.startedAt
      ? Math.floor((new Date() - interview.startedAt) / 1000)
      : 0;

    await interview.save();

    const user = await User.findById(req.user._id);
    const allCompletedInterviews = await Interview.find({ user: req.user._id, status: 'completed' });
    user.interviewCount = allCompletedInterviews.length;
    user.averageScore = allCompletedInterviews.reduce((sum, i) => sum + (i.scores?.overall || 0), 0) / allCompletedInterviews.length;
    await user.save();

    const { strengths, weaknesses, recommendations, learningRoadmap, recruiterPerspective, practiceAreas } = generateReportInsights(scores, interview.questions, interview.type);

    // Build answered questions array
    const answeredForReport = interview.questions
      .filter(q => q.answer)
      .map(q => ({
        question: q.text,
        answer: q.answer,
        score: q.evaluation?.score || 0,
        feedback: q.evaluation?.feedback || ''
      }));

    let improvements = [];
    try {
      improvements = await generateAnswerImprovements(
        answeredForReport.map(q => ({ question: q.question, answer: q.answer, score: q.score })),
        interview.type
      );
    } catch (e) {
      console.warn('Answer improvement generation failed:', e?.message || e);
      improvements = [];
    }

    const questionsAnalysis = answeredForReport.map((q, idx) => {
      const imp = improvements[idx] || {};
      return {
        question: q.question,
        answer: q.answer,
        score: q.score,
        feedback: q.feedback,
        answerQualityStatus: imp.answerQualityStatus || 'Needs Refinement',
        answerMode: imp.answerMode || 'correct',
        issueExplanation: imp.issueExplanation || null,
        whatInterviewerExpected: imp.whatInterviewerExpected || null,
        reasoning: imp.reasoning || '',
        whatYouDidWell: imp.whatYouDidWell || [],
        whatWasMissing: imp.whatWasMissing || [],
        mistakes: imp.mistakes || [],
        refinedAnswer: imp.refinedAnswer || null,
        idealAnswer: imp.idealAnswer || null,
        whyIdealIsBetter: imp.whyIdealIsBetter || [],
        improvementSuggestions: imp.improvementSuggestions || []
      };
    });

    const report = await Report.create({
      user: req.user._id,
      interview: interview._id,
      candidateName: user.name,
      interviewType: interview.type,
      interviewDate: interview.completedAt,
      scores,
      strengths,
      weaknesses,
      recommendations,
      learningRoadmap,
      recruiterPerspective,
      practiceAreas,
      questionsAnalysis
    });

    res.json({ success: true, interview, report });
  } catch (error) {
    next(error);
  }
};

const calculateScores = (questions, type) => {
  const answered = questions.filter(q => q.answer && q.evaluation);
  if (answered.length === 0) return { technical: 0, communication: 0, confidence: 0, clarity: 0, problemSolving: 0, leadership: 0, overall: 0 };

  const avgScore = answered.reduce((sum, q) => sum + (q.evaluation?.score || 0), 0) / answered.length;
  const avgWordCount = answered.reduce((sum, q) => sum + q.answer.split(' ').length, 0) / answered.length;
  const hasExamplesRatio = answered.filter(q => /example|instance|situation|when/i.test(q.answer)).length / answered.length;

  const communication = Math.min(Math.round(avgScore * 0.9 + avgWordCount * 0.3), 100);
  const confidence = Math.min(Math.round(avgScore * 0.8 + hasExamplesRatio * 20), 100);
  const clarity = Math.min(Math.round(avgScore * 0.85), 100);
  const technical = type === 'technical' ? Math.min(Math.round(avgScore * 1.05), 100) : Math.min(Math.round(avgScore * 0.7), 100);
  const problemSolving = Math.min(Math.round(avgScore * 0.9 + hasExamplesRatio * 10), 100);
  const leadership = type === 'managerial' ? Math.min(Math.round(avgScore * 1.05), 100) : Math.min(Math.round(avgScore * 0.75), 100);

  const overall = Math.round((technical + communication + confidence + clarity + problemSolving + leadership) / 6);

  return { technical, communication, confidence, clarity, problemSolving, leadership, overall };
};

const getMyInterviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status, type } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;
    if (type) filter.type = type;

    const total = await Interview.countDocuments(filter);
    const interviews = await Interview.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .select('-questions.answer');

    res.json({ success: true, interviews, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

const getInterviewById = async (req, res, next) => {
  try {
    const interview = await Interview.findOne({ _id: req.params.id, user: req.user._id });
    if (!interview) return res.status(404).json({ success: false, message: 'Interview not found.' });
    res.json({ success: true, interview });
  } catch (error) {
    next(error);
  }
};

const abandonInterview = async (req, res, next) => {
  try {
    const interview = await Interview.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id, status: 'in-progress' },
      { status: 'abandoned' },
      { new: true }
    );
    if (!interview) return res.status(404).json({ success: false, message: 'Interview not found or not in progress.' });
    res.json({ success: true, message: 'Interview abandoned.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createInterview, startInterview, submitAnswer, completeInterview, getMyInterviews, getInterviewById, abandonInterview };
