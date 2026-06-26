const Report = require('../models/Report');
const { generateReportPDF } = require('../services/pdf.service');

const getMyReports = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const total = await Report.countDocuments({ user: req.user._id });
    const reports = await Report.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('interview', 'type duration');

    res.json({ success: true, reports, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

const getReportById = async (req, res, next) => {
  try {
    const report = await Report.findOne({ _id: req.params.id, user: req.user._id })
      .populate('interview', 'type duration questions skills');

    if (!report) return res.status(404).json({ success: false, message: 'Report not found.' });
    res.json({ success: true, report });
  } catch (error) {
    next(error);
  }
};

const downloadReport = async (req, res, next) => {
  try {
    console.log('DownloadReport called for report', req.params.id, 'by user', req.user?._id);
    const report = await Report.findOne({ _id: req.params.id, user: req.user._id });
    if (!report) {
      console.warn('Report not found', req.params.id, 'user', req.user._id);
      return res.status(404).json({ success: false, message: 'Report not found.' });
    }

    const pdfBytes = await generateReportPDF(report);

    report.pdfGenerated = true;
    await report.save();

    const buffer = Buffer.from(pdfBytes);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="InterviewVerse_Report_${report._id}.pdf"`);
    res.setHeader('Content-Length', buffer.length);
    res.status(200).send(buffer);
    console.log('PDF sent, bytes:', buffer.length);
  } catch (error) {
    console.error('Error generating/sending PDF for report', req.params.id, error);
    next(error);
  }
};

const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const reports = await Report.find({ user: userId });

    if (reports.length === 0) {
      return res.json({ success: true, stats: { totalInterviews: 0, averageScore: 0, highestScore: 0, recentReports: [], skillTrends: [], scoresByType: {} } });
    }

    const totalInterviews = reports.length;
    const scores = reports.map(r => r.scores?.overall || 0);
    const averageScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const highestScore = Math.max(...scores);

    const recentReports = await Report.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('interview', 'type');

    const scoresByType = reports.reduce((acc, r) => {
      const type = r.interviewType;
      if (!acc[type]) acc[type] = { total: 0, count: 0 };
      acc[type].total += r.scores?.overall || 0;
      acc[type].count += 1;
      return acc;
    }, {});

    Object.keys(scoresByType).forEach(k => {
      scoresByType[k].average = Math.round(scoresByType[k].total / scoresByType[k].count);
    });

    const skillTrends = reports.slice(-10).map(r => ({
      date: r.createdAt,
      technical: r.scores?.technical || 0,
      communication: r.scores?.communication || 0,
      overall: r.scores?.overall || 0
    }));

    res.json({ success: true, stats: { totalInterviews, averageScore, highestScore, recentReports, skillTrends, scoresByType } });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyReports, getReportById, downloadReport, getDashboardStats };
