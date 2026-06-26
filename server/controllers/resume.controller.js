const Resume = require('../models/Resume');
const { parseResume } = require('../utils/resumeParser.utils');

const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No PDF file uploaded.' });
    }

    const parsedData = await parseResume(req.file.buffer);

    await Resume.updateMany({ user: req.user._id }, { isActive: false });

    const resume = await Resume.create({
      user: req.user._id,
      fileName: req.file.originalname,
      parsedData,
      rawText: parsedData.name
    });

    res.status(201).json({
      success: true,
      message: 'Resume uploaded and parsed successfully.',
      resume
    });
  } catch (error) {
    next(error);
  }
};

const getMyResume = async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ user: req.user._id, isActive: true }).sort({ createdAt: -1 });
    if (!resume) {
      return res.status(404).json({ success: false, message: 'No resume found.' });
    }
    res.json({ success: true, resume });
  } catch (error) {
    next(error);
  }
};

const getAllResumes = async (req, res, next) => {
  try {
    const resumes = await Resume.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, resumes });
  } catch (error) {
    next(error);
  }
};

const deleteResume = async (req, res, next) => {
  try {
    const resume = await Resume.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!resume) {
      return res.status(404).json({ success: false, message: 'Resume not found.' });
    }
    res.json({ success: true, message: 'Resume deleted.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadResume, getMyResume, getAllResumes, deleteResume };
