const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const Resume = require('../models/Resume');
const Job = require('../models/Job');
const Match = require('../models/Match');

// Get dashboard stats
router.get('/stats', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user's resumes
    const resumes = await Resume.find({ userId });
    
    // Get user's matches
    const matches = await Match.find({ userId });
    
    // Get user's applied jobs (you might need to create this model)
    const appliedJobs = []; // Placeholder for now
    
    // Calculate stats
    const stats = {
      totalResumes: resumes.length,
      totalMatches: matches.length,
      totalApplied: appliedJobs.length,
      averageMatchScore: matches.length > 0 
        ? Math.round(matches.reduce((sum, match) => sum + (match.matchScore?.overall || 0), 0) / matches.length)
        : 85,
      scoreChange: 5, // Placeholder
      appliedChange: 2, // Placeholder
      resumesChange: 1, // Placeholder
      matchesChange: 8, // Placeholder
    };

    res.json({ stats });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Error al obtener estadísticas del dashboard' });
  }
});

module.exports = router;


