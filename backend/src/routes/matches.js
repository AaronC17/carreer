const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const Match = require('../models/Match');
const Job = require('../models/Job');
const Resume = require('../models/Resume');
const User = require('../models/User');

// Apply authentication middleware to all routes
router.use(auth);

// Get user matches
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, minScore } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    console.log(`🔍 [MATCHES] Fetching matches for user: ${userId}`);
    console.log(`🔍 [MATCHES] Query params:`, { page, limit, minScore });

    // Build query
    const query = { userId };
    if (minScore) {
      query['matchScore.overall'] = { $gte: parseFloat(minScore) };
    }

    const matches = await Match.find(query)
      .sort({ 'matchScore.overall': -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Match.countDocuments(query);

    console.log(`🔍 [MATCHES] Found ${matches.length} matches out of ${total} total`);

    res.json({
      matches: matches.map(match => ({
        _id: match._id,
        matchScore: match.matchScore,
        job: match.job,
        userActions: match.userActions,
        status: match.status,
        createdAt: match.createdAt,
        updatedAt: match.updatedAt
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('🔍 [MATCHES] Error fetching matches:', error);
    console.error('🔍 [MATCHES] Error stack:', error.stack);
    res.status(500).json({ message: 'Error fetching matches' });
  }
});

// Get recent matches
router.get('/recent', async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 4 } = req.query;

    const matches = await Match.find({ userId })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json({
      matches: matches.map(match => ({
        _id: match._id,
        matchScore: match.matchScore,
        job: match.job,
        userActions: match.userActions,
        status: match.status,
        createdAt: match.createdAt,
        updatedAt: match.updatedAt
      }))
    });

  } catch (error) {
    console.error('Error fetching recent matches:', error);
    res.status(500).json({ message: 'Error fetching recent matches' });
  }
});

// Generate matches for user using LinkedIn scraping
router.post('/generate', async (req, res) => {
  try {
    console.log('🔍 [BACKEND] ==========================================');
    console.log('🔍 [BACKEND] /matches/generate endpoint called');
    console.log('🔍 [BACKEND] ==========================================');
    console.log('🔍 [BACKEND] Request body:', req.body);
    console.log('🔍 [BACKEND] Request body type:', typeof req.body);
    console.log('🔍 [BACKEND] Request body keys:', Object.keys(req.body));
    console.log('🔍 [BACKEND] Request body resumeId:', req.body.resumeId);
    console.log('🔍 [BACKEND] Request body resumeId type:', typeof req.body.resumeId);
    console.log('🔍 [BACKEND] Request headers content-type:', req.headers['content-type']);
    console.log('🔍 [BACKEND] Request user:', req.user);
    
    const userId = req.user.id;
    const { resumeId } = req.body;
    
    console.log('🔍 [BACKEND] Extracted resumeId:', resumeId);
    console.log('🔍 [BACKEND] Extracted resumeId type:', typeof resumeId);
    console.log('🔍 [BACKEND] Extracted resumeId === undefined:', resumeId === undefined);
    console.log('🔍 [BACKEND] Extracted resumeId === null:', resumeId === null);
    
    console.log(`🔍 [BACKEND] Generating matches for user: ${userId}`);
    console.log(`📄 [BACKEND] Resume ID: ${resumeId || 'latest'}`);
    console.log(`📄 [BACKEND] Resume ID type: ${typeof resumeId}`);
    console.log(`📄 [BACKEND] Resume ID string: ${resumeId?.toString()}`);
    console.log(`📄 [BACKEND] Full request body:`, req.body);
    console.log(`📄 [BACKEND] Request params:`, req.params);
    console.log(`📄 [BACKEND] Request query:`, req.query);
    
    // Validate user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }
    
    // Validate resume if provided
    let targetResumeId = resumeId;
    if (resumeId) {
      const resume = await Resume.findOne({ 
        _id: resumeId, 
        userId: userId,
        'analysis.status': 'completed'
      });
      if (!resume) {
        return res.status(404).json({ message: 'CV no encontrado o no analizado' });
      }
      console.log(`✅ Using specified resume: ${resume.fileName}`);
    } else {
      console.log(`✅ Will use latest analyzed resume`);
    }
    
    // Import our improved match generation function (exact same logic as test-matches-flow.js)
    console.log('🔍 [BACKEND] Importing generateMatchesForUser from test-matches-flow.js');
    const { generateMatchesForUser } = require('../../test-matches-flow');
    console.log('🔍 [BACKEND] generateMatchesForUser imported successfully');
    
    // Generate matches using our LinkedIn scraping system with Selenium
    console.log('🔍 [BACKEND] About to call generateMatchesForUser...');
    console.log('🔍 [BACKEND] userId:', userId);
    console.log('🔍 [BACKEND] targetResumeId:', targetResumeId);
    console.log('🔍 [BACKEND] targetResumeId type:', typeof targetResumeId);
    console.log('🔍 [BACKEND] targetResumeId string:', targetResumeId?.toString());
    
    console.log('🔍 [BACKEND] Calling generateMatchesForUser with:', { 
      userId, 
      targetResumeId,
      targetResumeIdType: typeof targetResumeId,
      targetResumeIdString: targetResumeId?.toString()
    });
    const result = await generateMatchesForUser(userId, targetResumeId);
    console.log('🔍 [BACKEND] generateMatchesForUser completed with result:', result);
    
    res.json({
      status: 'success',
      message: `${result.matchesCreated} matches generados exitosamente usando IA`,
      matches: result.matches,
      resumeUsed: {
        id: targetResumeId,
        fileName: resume?.fileName || 'Latest analyzed resume'
      },
      stats: {
        jobsAnalyzed: result.jobsAnalyzed,
        matchesCreated: result.matchesCreated,
        averageScore: result.averageScore
      }
    });

  } catch (error) {
    console.error('🔍 [BACKEND] Error generating matches:', error);
    console.error('🔍 [BACKEND] Error stack:', error.stack);
    res.status(500).json({ 
      message: 'Error al generar matches', 
      error: error.message 
    });
  }
});

// Get match details
router.get('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const matchId = req.params.id;

    const match = await Match.findOne({ _id: matchId, userId })
      .populate('jobId')
      .populate('jobId.company', 'name logo industry website description');

    if (!match) {
      return res.status(404).json({ message: 'Match no encontrado' });
    }

    res.json({
      match: {
        id: match._id,
        score: match.matchScore.overall,
        gaps: match.skills.gaps,
        recommendations: match.recommendations,
        isApplied: match.userActions?.applied || false,
        appliedAt: match.userActions?.appliedAt,
        createdAt: match.createdAt,
        job: match.jobId
      }
    });

  } catch (error) {
    console.error('Error fetching match:', error);
    res.status(500).json({ message: 'Error fetching match' });
  }
});

// Update match (mark as applied)
router.patch('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const matchId = req.params.id;
    const { isApplied } = req.body;

    const match = await Match.findOneAndUpdate(
      { _id: matchId, userId },
      {
        'userActions.applied': isApplied,
        'userActions.appliedAt': isApplied ? new Date() : null
      },
      { new: true }
    );

    if (!match) {
      return res.status(404).json({ message: 'Match no encontrado' });
    }

    res.json({
      message: 'Match actualizado exitosamente'
    });

  } catch (error) {
    console.error('Error updating match:', error);
    res.status(500).json({ message: 'Error updating match' });
  }
});

// Delete match
router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const matchId = req.params.id;

    const match = await Match.findOneAndDelete({ _id: matchId, userId });

    if (!match) {
      return res.status(404).json({ message: 'Match no encontrado' });
    }

    res.json({
      message: 'Match eliminado exitosamente'
    });

  } catch (error) {
    console.error('Error deleting match:', error);
    res.status(500).json({ message: 'Error deleting match' });
  }
});

// Get match statistics
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user.id;

    const stats = await Match.aggregate([
      { $match: { userId: userId } },
      {
        $group: {
          _id: null,
          totalMatches: { $sum: 1 },
          avgScore: { $avg: '$matchScore.overall' },
          highQualityMatches: {
            $sum: { $cond: [{ $gte: ['$matchScore.overall', 80] }, 1, 0] }
          },
          goodMatches: {
            $sum: { 
              $cond: [
                { $and: [
                  { $gte: ['$matchScore.overall', 60] },
                  { $lt: ['$matchScore.overall', 80] }
                ]}, 1, 0 
              ]
            }
          },
          lowMatches: {
            $sum: { $cond: [{ $lt: ['$matchScore.overall', 60] }, 1, 0] }
          },
          appliedJobs: {
            $sum: { $cond: ['$userActions.applied', 1, 0] }
          }
        }
      }
    ]);

    const result = stats[0] || {};

    res.json({
      stats: {
        totalMatches: result.totalMatches || 0,
        avgScore: Math.round(result.avgScore || 0),
        highQualityMatches: result.highQualityMatches || 0,
        goodMatches: result.goodMatches || 0,
        lowMatches: result.lowMatches || 0,
        appliedJobs: result.appliedJobs || 0
      }
    });

  } catch (error) {
    console.error('Error fetching match stats:', error);
    res.status(500).json({ message: 'Error fetching match stats' });
  }
});

module.exports = router;
