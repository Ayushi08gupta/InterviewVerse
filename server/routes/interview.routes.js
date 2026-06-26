const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middlewares/auth.middleware');
const {
  createInterview, startInterview, submitAnswer,
  completeInterview, getMyInterviews, getInterviewById, abandonInterview
} = require('../controllers/interview.controller');

const router = express.Router();

router.use(protect);
router.post('/', body('type').isIn(['hr', 'technical', 'managerial']), createInterview);
router.get('/', getMyInterviews);
router.get('/:id', getInterviewById);
router.patch('/:id/start', startInterview);
router.post('/:id/answer', submitAnswer);
router.patch('/:id/complete', completeInterview);
router.patch('/:id/abandon', abandonInterview);

module.exports = router;
