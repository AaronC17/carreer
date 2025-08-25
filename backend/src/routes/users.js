const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();
const { auth } = require('../middleware/auth');
const User = require('../models/User');
const bcrypt = require('bcryptjs');

// @route   GET /api/users/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-password')
      .populate('skills')
      .populate('resumes');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Error fetching user profile:', error);
    res.status(500).json({ message: 'Error fetching user profile' });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', [
  auth,
  body('firstName').optional().trim().isLength({ min: 2 }).withMessage('First name must be at least 2 characters'),
  body('lastName').optional().trim().isLength({ min: 2 }).withMessage('Last name must be at least 2 characters'),
  body('headline').optional().trim().isLength({ max: 200 }).withMessage('Headline cannot exceed 200 characters'),
  body('summary').optional().trim().isLength({ max: 1000 }).withMessage('Summary cannot exceed 1000 characters'),
  body('location').optional().isObject().withMessage('Location must be an object'),
  body('seniority').optional().isIn(['junior', 'mid', 'senior', 'lead', 'executive']).withMessage('Invalid seniority'),
  body('targetRoles').optional().isArray().withMessage('Target roles must be an array'),
  body('experienceYears').optional().isInt({ min: 0, max: 50 }).withMessage('Invalid experience years'),
  body('education').optional().isArray().withMessage('Education must be an array'),
  body('certifications').optional().isArray().withMessage('Certifications must be an array'),
  body('languages').optional().isArray().withMessage('Languages must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      firstName,
      lastName,
      headline,
      summary,
      location,
      seniority,
      targetRoles,
      experienceYears,
      education,
      certifications,
      languages
    } = req.body;

    const updateData = {};

    // Update basic profile info
    if (firstName) updateData.firstName = firstName;
    if (lastName) updateData.lastName = lastName;

    // Update profile section
    if (headline || summary || location || seniority || targetRoles || experienceYears || education || certifications || languages) {
      updateData.profile = {};
      if (headline) updateData.profile.headline = headline;
      if (summary) updateData.profile.summary = summary;
      if (location) updateData.profile.location = location;
      if (seniority) updateData.profile.seniority = seniority;
      if (targetRoles) updateData.profile.targetRoles = targetRoles;
      if (experienceYears) updateData.profile.experienceYears = experienceYears;
      if (education) updateData.profile.education = education;
      if (certifications) updateData.profile.certifications = certifications;
      if (languages) updateData.profile.languages = languages;
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    res.json({ user });
  } catch (error) {
    console.error('Error updating user profile:', error);
    res.status(500).json({ message: 'Error updating user profile' });
  }
});

// @route   PUT /api/users/skills
// @desc    Update user skills
// @access  Private
router.put('/skills', [
  auth,
  body('technical').optional().isArray().withMessage('Technical skills must be an array'),
  body('soft').optional().isArray().withMessage('Soft skills must be an array'),
  body('languages').optional().isArray().withMessage('Languages must be an array'),
  body('tools').optional().isArray().withMessage('Tools must be an array'),
  body('certifications').optional().isArray().withMessage('Certifications must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { technical, soft, languages, tools, certifications } = req.body;

    const updateData = {};
    if (technical) updateData['skills.technical'] = technical;
    if (soft) updateData['skills.soft'] = soft;
    if (languages) updateData['skills.languages'] = languages;
    if (tools) updateData['skills.tools'] = tools;
    if (certifications) updateData['skills.certifications'] = certifications;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    res.json({ user });
  } catch (error) {
    console.error('Error updating user skills:', error);
    res.status(500).json({ message: 'Error updating user skills' });
  }
});

// @route   PUT /api/users/career
// @desc    Update user career preferences
// @access  Private
router.put('/career', [
  auth,
  body('targetRole').optional().trim().isLength({ min: 2 }).withMessage('Target role must be at least 2 characters'),
  body('targetSeniority').optional().isIn(['junior', 'mid', 'senior', 'lead', 'executive']).withMessage('Invalid target seniority'),
  body('targetSalary').optional().isInt({ min: 0 }).withMessage('Invalid target salary'),
  body('preferredIndustries').optional().isArray().withMessage('Preferred industries must be an array'),
  body('preferredLocations').optional().isArray().withMessage('Preferred locations must be an array'),
  body('remotePreference').optional().isIn(['onsite', 'hybrid', 'remote']).withMessage('Invalid remote preference'),
  body('willingToRelocate').optional().isBoolean().withMessage('Willing to relocate must be a boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      targetRole,
      targetSeniority,
      targetSalary,
      preferredIndustries,
      preferredLocations,
      remotePreference,
      willingToRelocate
    } = req.body;

    const updateData = {};
    if (targetRole) updateData['career.targetRole'] = targetRole;
    if (targetSeniority) updateData['career.targetSeniority'] = targetSeniority;
    if (targetSalary) updateData['career.targetSalary'] = targetSalary;
    if (preferredIndustries) updateData['career.preferredIndustries'] = preferredIndustries;
    if (preferredLocations) updateData['career.preferredLocations'] = preferredLocations;
    if (remotePreference) updateData['career.remotePreference'] = remotePreference;
    if (willingToRelocate !== undefined) updateData['career.willingToRelocate'] = willingToRelocate;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    res.json({ user });
  } catch (error) {
    console.error('Error updating user career preferences:', error);
    res.status(500).json({ message: 'Error updating user career preferences' });
  }
});

// @route   PUT /api/users/password
// @desc    Change user password
// @access  Private
router.put('/password', [
  auth,
  body('currentPassword').isLength({ min: 6 }).withMessage('Current password is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ message: 'Error changing password' });
  }
});

// @route   DELETE /api/users/account
// @desc    Delete user account
// @access  Private
router.delete('/account', auth, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.user.id);
    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Error deleting account:', error);
    res.status(500).json({ message: 'Error deleting account' });
  }
});

// @route   GET /api/users/stats
// @desc    Get user statistics
// @access  Private
router.get('/stats', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('resumes')
      .populate('matches');

    const stats = {
      profile: {
        completeness: user.getProfileCompleteness(),
        lastUpdated: user.updatedAt
      },
      resumes: {
        total: user.resumes?.length || 0,
        active: user.resumes?.filter(r => r.status === 'active').length || 0
      },
      applications: {
        total: user.matches?.filter(m => m.status === 'applied').length || 0,
        saved: user.matches?.filter(m => m.userActions?.saved).length || 0
      },
      skills: {
        technical: user.skills?.technical?.length || 0,
        soft: user.skills?.soft?.length || 0,
        certifications: user.skills?.certifications?.length || 0
      }
    };

    res.json({ stats });
  } catch (error) {
    console.error('Error fetching user stats:', error);
    res.status(500).json({ message: 'Error fetching user stats' });
  }
});

// @route   POST /api/users/verify-email
// @desc    Verify user email
// @access  Private
router.post('/verify-email', auth, async (req, res) => {
  try {
    // This would typically send a verification email
    // For now, we'll just mark the user as verified
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { isVerified: true },
      { new: true }
    ).select('-password');

    res.json({ message: 'Email verification sent', user });
  } catch (error) {
    console.error('Error sending email verification:', error);
    res.status(500).json({ message: 'Error sending email verification' });
  }
});

// @route   POST /api/users/forgot-password
// @desc    Send password reset email
// @access  Public
router.post('/forgot-password', [
  body('email').isEmail().withMessage('Valid email is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      // Don't reveal if user exists or not
      return res.json({ message: 'If an account with that email exists, a password reset link has been sent' });
    }

    // Generate reset token
    const resetToken = user.generatePasswordResetToken();
    await user.save();

    // This would typically send an email with the reset token
    // For now, we'll just return a success message
    res.json({ message: 'If an account with that email exists, a password reset link has been sent' });
  } catch (error) {
    console.error('Error sending password reset:', error);
    res.status(500).json({ message: 'Error sending password reset' });
  }
});

// @route   POST /api/users/reset-password
// @desc    Reset password with token
// @access  Public
router.post('/reset-password', [
  body('token').notEmpty().withMessage('Reset token is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { token, newPassword } = req.body;

    const user = await User.findOne({
      'passwordReset.token': token,
      'passwordReset.expires': { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.passwordReset = undefined;
    await user.save();

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({ message: 'Error resetting password' });
  }
});

module.exports = router;
