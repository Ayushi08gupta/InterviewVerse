const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const { updateProfile, changePassword } = require('../controllers/user.controller');

const router = express.Router();

router.use(protect);
router.put('/profile', updateProfile);
router.put('/change-password', changePassword);

module.exports = router;
