const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireUserAuth } = require('../middleware/auth');
const { otpRequestLimiter, otpVerifyLimiter } = require('../middleware/rateLimiters');

router.post('/request-otp', otpRequestLimiter, authController.requestOtp);
router.post('/verify-otp', otpVerifyLimiter, authController.verifyOtp);
router.post('/refresh', authController.refreshSession);
router.post('/logout', authController.logoutSession);

router.get('/me', requireUserAuth, authController.getMe);
router.patch('/me', requireUserAuth, authController.updateMe);
router.post('/switch-role', requireUserAuth, authController.switchRole);
router.post('/logout-all', requireUserAuth, authController.logoutAllSessions);

module.exports = router;
