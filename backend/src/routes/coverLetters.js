const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const CoverLetter = require('../models/CoverLetter');
const User = require('../models/User');
const Job = require('../models/Job');
const Resume = require('../models/Resume');
const { generateCoverLetter, analyzeCoverLetter } = require('../ai/coverLetterGenerator');

// @route   POST /api/cover-letters
// @desc    Generate a new cover letter
// @access  Private
router.post('/', [
  auth,
  body('jobId').isMongoId().withMessage('Valid job ID is required'),
  body('resumeId').optional().isMongoId().withMessage('Valid resume ID is required'),
  body('style.tone').optional().isIn(['professional', 'enthusiastic', 'confident', 'humble', 'casual', 'formal']),
  body('style.length').optional().isIn(['short', 'medium', 'long']),
  body('style.focus').optional().isIn(['experience', 'skills', 'achievements', 'motivation', 'culture_fit', 'balanced']),
  body('personalization.companyName').optional().isString(),
  body('personalization.recruiterName').optional().isString(),
  body('generationSettings.maxLength').optional().isInt({ min: 100, max: 2000 }),
  body('generationSettings.temperature').optional().isFloat({ min: 0, max: 2 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { jobId, resumeId, style, personalization, generationSettings } = req.body;
    const userId = req.user.id;

    // Check if user can create more cover letters
    const user = await User.findById(userId).populate('subscription');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check subscription limits
    if (user.subscription && !user.subscription.canUseFeature('coverLetters')) {
      return res.status(403).json({ 
        message: 'Cover letter limit reached. Please upgrade your plan.',
        limit: user.subscription.plan.limits.coverLetters,
        used: user.subscription.usage.coverLetters.used
      });
    }

    // Get job and resume data
    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    let resume = null;
    if (resumeId) {
      resume = await Resume.findById(resumeId);
      if (!resume || resume.userId.toString() !== userId) {
        return res.status(404).json({ message: 'Resume not found' });
      }
    }

    // Generate cover letter using AI
    const startTime = Date.now();
    const coverLetterData = await generateCoverLetter({
      job,
      resume,
      user,
      style: style || {},
      personalization: personalization || {},
      settings: generationSettings || {}
    });
    const processingTime = Date.now() - startTime;

    // Create cover letter document
    const coverLetter = new CoverLetter({
      userId,
      jobId,
      resumeId,
      content: coverLetterData.content,
      style: coverLetterData.style,
      analysis: coverLetterData.analysis,
      personalization: coverLetterData.personalization,
      aiModel: {
        version: coverLetterData.aiModel.version,
        model: coverLetterData.aiModel.model,
        parameters: coverLetterData.aiModel.parameters,
        processingTime,
        tokens: coverLetterData.aiModel.tokens
      },
      generationSettings: generationSettings || {},
      versions: [{
        version: 1,
        content: {
          fullText: coverLetterData.content.fullText,
          changes: []
        },
        analysis: {
          score: coverLetterData.analysis.atsOptimization.score,
          feedback: coverLetterData.analysis.atsOptimization.suggestions
        },
        createdAt: new Date(),
        createdBy: 'ai'
      }]
    });

    await coverLetter.save();

    // Increment usage
    if (user.subscription) {
      await user.subscription.incrementUsage('coverLetters');
    }

    res.status(201).json({
      message: 'Cover letter generated successfully',
      coverLetter
    });

  } catch (error) {
    console.error('Error generating cover letter:', error);
    res.status(500).json({ message: 'Error generating cover letter' });
  }
});

// @route   GET /api/cover-letters
// @desc    Get user's cover letters
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      status, 
      used, 
      minScore, 
      sortBy = 'recent' 
    } = req.query;

    const filters = {
      status,
      used: used === 'true',
      minScore: minScore ? parseInt(minScore) : undefined,
      sortBy,
      limit: parseInt(limit),
      skip: (parseInt(page) - 1) * parseInt(limit)
    };

    const coverLetters = await CoverLetter.findForUser(req.user.id, filters);
    const total = await CoverLetter.countDocuments({ userId: req.user.id });

    res.json({
      coverLetters,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Error fetching cover letters:', error);
    res.status(500).json({ message: 'Error fetching cover letters' });
  }
});

// @route   GET /api/cover-letters/:id
// @desc    Get specific cover letter
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const coverLetter = await CoverLetter.findById(req.params.id)
      .populate('jobId', 'title company location requirements')
      .populate('resumeId', 'fileName parsedData');

    if (!coverLetter) {
      return res.status(404).json({ message: 'Cover letter not found' });
    }

    if (coverLetter.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(coverLetter);

  } catch (error) {
    console.error('Error fetching cover letter:', error);
    res.status(500).json({ message: 'Error fetching cover letter' });
  }
});

// @route   PUT /api/cover-letters/:id
// @desc    Update cover letter
// @access  Private
router.put('/:id', [
  auth,
  body('content.fullText').optional().isString().isLength({ min: 100 }),
  body('style.tone').optional().isIn(['professional', 'enthusiastic', 'confident', 'humble', 'casual', 'formal']),
  body('style.length').optional().isIn(['short', 'medium', 'long']),
  body('status').optional().isIn(['draft', 'reviewed', 'finalized', 'used', 'archived'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const coverLetter = await CoverLetter.findById(req.params.id);
    if (!coverLetter) {
      return res.status(404).json({ message: 'Cover letter not found' });
    }

    if (coverLetter.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update fields
    const updateFields = ['content', 'style', 'status', 'notes', 'tags'];
    updateFields.forEach(field => {
      if (req.body[field] !== undefined) {
        coverLetter[field] = req.body[field];
      }
    });

    // If content changed, create new version
    if (req.body.content && req.body.content.fullText !== coverLetter.content.fullText) {
      await coverLetter.createVersion(req.body.content.fullText, 'user');
    }

    await coverLetter.save();

    res.json({
      message: 'Cover letter updated successfully',
      coverLetter
    });

  } catch (error) {
    console.error('Error updating cover letter:', error);
    res.status(500).json({ message: 'Error updating cover letter' });
  }
});

// @route   POST /api/cover-letters/:id/improve
// @desc    Improve cover letter using AI
// @access  Private
router.post('/:id/improve', [
  auth,
  body('improvements.keywords').optional().isArray(),
  body('improvements.tone').optional().isString(),
  body('improvements.focus').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const coverLetter = await CoverLetter.findById(req.params.id)
      .populate('jobId')
      .populate('resumeId')
      .populate('userId');

    if (!coverLetter) {
      return res.status(404).json({ message: 'Cover letter not found' });
    }

    if (coverLetter.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check subscription limits
    const user = await User.findById(req.user.id).populate('subscription');
    if (user.subscription && !user.subscription.canUseFeature('coverLetters')) {
      return res.status(403).json({ 
        message: 'Cover letter limit reached. Please upgrade your plan.'
      });
    }

    const { improvements } = req.body;

    // Improve the cover letter
    await coverLetter.improveContent(improvements);

    // Increment usage
    if (user.subscription) {
      await user.subscription.incrementUsage('coverLetters');
    }

    res.json({
      message: 'Cover letter improved successfully',
      coverLetter
    });

  } catch (error) {
    console.error('Error improving cover letter:', error);
    res.status(500).json({ message: 'Error improving cover letter' });
  }
});

// @route   POST /api/cover-letters/:id/analyze
// @desc    Analyze cover letter
// @access  Private
router.post('/:id/analyze', auth, async (req, res) => {
  try {
    const coverLetter = await CoverLetter.findById(req.params.id)
      .populate('jobId')
      .populate('resumeId');

    if (!coverLetter) {
      return res.status(404).json({ message: 'Cover letter not found' });
    }

    if (coverLetter.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Analyze the cover letter
    const analysis = await analyzeCoverLetter(coverLetter);

    // Update analysis
    coverLetter.analysis = {
      ...coverLetter.analysis,
      ...analysis
    };

    await coverLetter.save();

    res.json({
      message: 'Cover letter analyzed successfully',
      analysis: coverLetter.analysis
    });

  } catch (error) {
    console.error('Error analyzing cover letter:', error);
    res.status(500).json({ message: 'Error analyzing cover letter' });
  }
});

// @route   POST /api/cover-letters/:id/feedback
// @desc    Add user feedback to cover letter
// @access  Private
router.post('/:id/feedback', [
  auth,
  body('rating').isInt({ min: 1, max: 5 }),
  body('helpfulness').optional().isInt({ min: 1, max: 5 }),
  body('accuracy').optional().isInt({ min: 1, max: 5 }),
  body('comments').optional().isString(),
  body('used').optional().isBoolean(),
  body('appliedWith').optional().isBoolean(),
  body('applicationResult').optional().isIn(['pending', 'interview', 'offer', 'rejected', 'no_response'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const coverLetter = await CoverLetter.findById(req.params.id);
    if (!coverLetter) {
      return res.status(404).json({ message: 'Cover letter not found' });
    }

    if (coverLetter.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update feedback
    const feedbackFields = ['rating', 'helpfulness', 'accuracy', 'comments', 'used', 'appliedWith', 'applicationResult'];
    feedbackFields.forEach(field => {
      if (req.body[field] !== undefined) {
        coverLetter.userFeedback[field] = req.body[field];
      }
    });

    await coverLetter.save();

    res.json({
      message: 'Feedback added successfully',
      feedback: coverLetter.userFeedback
    });

  } catch (error) {
    console.error('Error adding feedback:', error);
    res.status(500).json({ message: 'Error adding feedback' });
  }
});

// @route   DELETE /api/cover-letters/:id
// @desc    Delete cover letter
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const coverLetter = await CoverLetter.findById(req.params.id);
    if (!coverLetter) {
      return res.status(404).json({ message: 'Cover letter not found' });
    }

    if (coverLetter.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await CoverLetter.findByIdAndDelete(req.params.id);

    res.json({ message: 'Cover letter deleted successfully' });

  } catch (error) {
    console.error('Error deleting cover letter:', error);
    res.status(500).json({ message: 'Error deleting cover letter' });
  }
});

// @route   GET /api/cover-letters/stats/overview
// @desc    Get cover letter statistics
// @access  Private
router.get('/stats/overview', auth, async (req, res) => {
  try {
    const stats = await CoverLetter.getUserStats(req.user.id);
    const topPerformances = await CoverLetter.getTopPerformances(req.user.id, 5);
    const improvementSuggestions = await CoverLetter.getImprovementSuggestions(req.user.id);

    res.json({
      stats: stats[0] || {},
      topPerformances,
      improvementSuggestions
    });

  } catch (error) {
    console.error('Error fetching cover letter stats:', error);
    res.status(500).json({ message: 'Error fetching statistics' });
  }
});

module.exports = router;
