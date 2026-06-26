const express = require('express');
const { protect, authorize } = require('../middlewares/auth.middleware');
const { getAdminStats, getAllUsers, toggleUserStatus } = require('../controllers/admin.controller');

const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.patch('/users/:id/toggle', toggleUserStatus);

module.exports = router;
