const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');
const { uploadResume, getMyResume, getAllResumes, deleteResume } = require('../controllers/resume.controller');

const router = express.Router();

router.use(protect);
router.post('/upload', upload.single('resume'), uploadResume);
router.get('/my', getMyResume);
router.get('/all', getAllResumes);
router.delete('/:id', deleteResume);

module.exports = router;
