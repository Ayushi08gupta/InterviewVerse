const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const { getMyReports, getReportById, downloadReport, getDashboardStats } = require('../controllers/report.controller');

const router = express.Router();

router.use(protect);
router.get('/dashboard', getDashboardStats);
router.get('/', getMyReports);
router.get('/:id', getReportById);
router.get('/:id/download', downloadReport);

module.exports = router;
