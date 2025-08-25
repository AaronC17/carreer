const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const Job = require('../models/Job');
const Match = require('../models/Match');
const User = require('../models/User');

// @route   GET /api/jobs/search
// @desc    Search jobs
// @access  Private
router.get('/search', auth, async (req, res) => {
  try {
    const {
      q: searchQuery,
      location,
      industry,
      experience,
      salary,
      page = 1,
      limit = 20,
      sortBy = 'postedDate',
      sortOrder = 'desc'
    } = req.query;

    const userId = req.user.id;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build search query
    const searchCriteria = {};

    if (searchQuery) {
      searchCriteria.$or = [
        { title: { $regex: searchQuery, $options: 'i' } },
        { 'company.name': { $regex: searchQuery, $options: 'i' } },
        { description: { $regex: searchQuery, $options: 'i' } }
      ];
    }

    if (location) {
      searchCriteria['location.city'] = { $regex: location, $options: 'i' };
    }

    if (industry) {
      searchCriteria['analysis.industry'] = industry;
    }

    if (experience) {
      searchCriteria['analysis.seniority'] = experience;
    }

    if (salary) {
      const [min, max] = salary.split('-').map(s => parseInt(s));
      if (min) searchCriteria['compensation.min'] = { $gte: min };
      if (max) searchCriteria['compensation.max'] = { $lte: max };
    }

    // Build sort object
    const sort = {};
    const validSortFields = ['postedDate', 'title', 'company.name', 'location.city', 'matchScore'];
    const validSortOrders = ['asc', 'desc'];
    
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'postedDate';
    const sortDirection = validSortOrders.includes(sortOrder) ? sortOrder : 'desc';
    
    sort[sortField] = sortDirection === 'desc' ? -1 : 1;

    // Execute search
    const jobs = await Job.find(searchCriteria)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('company', 'name logo industry size');

    // Get total count for pagination
    const total = await Job.countDocuments(searchCriteria);

    // Get matches for current user
    const matches = await Match.find({
      userId,
      jobId: { $in: jobs.map(job => job._id) }
    }).populate('jobId', 'title company');

    // Combine jobs with match data
    const jobsWithMatches = jobs.map(job => {
      const match = matches.find(m => m.jobId._id.toString() === job._id.toString());
      return {
        ...job.toObject(),
        matchScore: match ? match.matchScore.overall : null,
        matchGaps: match ? match.skills.gaps : [],
        matchRecommendations: match ? match.recommendations : []
      };
    });

    res.json({
      jobs: jobsWithMatches,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Error searching jobs:', error);
    res.status(500).json({ message: 'Error searching jobs' });
  }
});

// @route   GET /api/jobs/:id
// @desc    Get specific job
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('company', 'name logo industry size website description');

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Get match for current user
    const match = await Match.findOne({
      userId: req.user.id,
      jobId: job._id
    });

    // Increment view count
    await job.incrementViews();

    res.json({
      job: {
        ...job.toObject(),
        matchScore: match ? match.matchScore.overall : null,
        matchGaps: match ? match.skills.gaps : [],
        matchRecommendations: match ? match.recommendations : []
      }
    });

  } catch (error) {
    console.error('Error fetching job:', error);
    res.status(500).json({ message: 'Error fetching job' });
  }
});

// @route   GET /api/jobs/recommended
// @desc    Get recommended jobs for user
// @access  Private
router.get('/recommended', auth, async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const userId = req.user.id;

    // Get user's skills and preferences
    const user = await User.findById(userId).populate('skills');
    const userSkills = [
      ...(user.skills?.technical || []),
      ...(user.skills?.soft || [])
    ];

    // Find jobs that match user skills
    const recommendedJobs = await Job.find({
      'requirements.skills': { $in: userSkills },
      'analysis.seniority': user.career?.targetSeniority || 'mid',
      'location.country': user.profile?.location?.country
    })
    .sort({ 'analysis.market.demand': -1, postedDate: -1 })
    .limit(parseInt(limit))
    .populate('company', 'name logo industry');

    res.json({ jobs: recommendedJobs });

  } catch (error) {
    console.error('Error fetching recommended jobs:', error);
    res.status(500).json({ message: 'Error fetching recommended jobs' });
  }
});

// @route   POST /api/jobs/:id/save
// @desc    Save job
// @access  Private
router.post('/:id/save', auth, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Create or update match with saved status
    await Match.findOneAndUpdate(
      { userId: req.user.id, jobId: job._id },
      { 
        userId: req.user.id, 
        jobId: job._id,
        status: 'saved',
        userActions: { saved: true, savedAt: new Date() }
      },
      { upsert: true, new: true }
    );

    res.json({ message: 'Job saved successfully' });

  } catch (error) {
    console.error('Error saving job:', error);
    res.status(500).json({ message: 'Error saving job' });
  }
});

// @route   DELETE /api/jobs/:id/save
// @desc    Unsave job
// @access  Private
router.delete('/:id/save', auth, async (req, res) => {
  try {
    await Match.findOneAndUpdate(
      { userId: req.user.id, jobId: req.params.id },
      { 
        status: 'viewed',
        'userActions.saved': false,
        'userActions.savedAt': null
      }
    );

    res.json({ message: 'Job unsaved successfully' });

  } catch (error) {
    console.error('Error unsaving job:', error);
    res.status(500).json({ message: 'Error unsaving job' });
  }
});

// @route   POST /api/jobs/:id/apply
// @desc    Apply to job
// @access  Private
router.post('/:id/apply', [
  auth,
  body('resumeId').isMongoId().withMessage('Valid resume ID is required'),
  body('coverLetterId').optional().isMongoId().withMessage('Valid cover letter ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { resumeId, coverLetterId } = req.body;
    const jobId = req.params.id;

    // Verify job exists
    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Update match with application
    await Match.findOneAndUpdate(
      { userId: req.user.id, jobId },
      {
        status: 'applied',
        'userActions.applied': true,
        'userActions.appliedAt': new Date(),
        applicationData: {
          resumeId,
          coverLetterId,
          appliedAt: new Date()
        }
      },
      { upsert: true, new: true }
    );

    // Increment application count
    await job.incrementApplications();

    res.json({ message: 'Application submitted successfully' });

  } catch (error) {
    console.error('Error applying to job:', error);
    res.status(500).json({ message: 'Error applying to job' });
  }
});

// @route   GET /api/jobs/saved
// @desc    Get saved jobs
// @access  Private
router.get('/saved', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const matches = await Match.find({
      userId: req.user.id,
      'userActions.saved': true
    })
    .populate('jobId')
    .populate('jobId.company', 'name logo industry')
    .sort({ 'userActions.savedAt': -1 })
    .skip(skip)
    .limit(parseInt(limit));

    const total = await Match.countDocuments({
      userId: req.user.id,
      'userActions.saved': true
    });

    res.json({
      jobs: matches.map(match => ({
        ...match.jobId.toObject(),
        savedAt: match.userActions.savedAt,
        matchScore: match.matchScore.overall
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Error fetching saved jobs:', error);
    res.status(500).json({ message: 'Error fetching saved jobs' });
  }
});

// @route   GET /api/jobs/applied
// @desc    Get applied jobs
// @access  Private
router.get('/applied', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const matches = await Match.find({
      userId: req.user.id,
      'userActions.applied': true
    })
    .populate('jobId')
    .populate('jobId.company', 'name logo industry')
    .sort({ 'userActions.appliedAt': -1 })
    .skip(skip)
    .limit(parseInt(limit));

    const total = await Match.countDocuments({
      userId: req.user.id,
      'userActions.applied': true
    });

    res.json({
      applications: matches.map(match => ({
        job: match.jobId,
        appliedAt: match.userActions.appliedAt,
        applicationData: match.applicationData,
        matchScore: match.matchScore.overall
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Error fetching applied jobs:', error);
    res.status(500).json({ message: 'Error fetching applied jobs' });
  }
});

// @route   GET /api/jobs/stats
// @desc    Get job statistics
// @access  Private
router.get('/stats', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    const stats = await Match.aggregate([
      { $match: { userId: userId } },
      {
        $group: {
          _id: null,
          totalViewed: { $sum: 1 },
          totalSaved: { $sum: { $cond: ['$userActions.saved', 1, 0] } },
          totalApplied: { $sum: { $cond: ['$userActions.applied', 1, 0] } },
          averageMatchScore: { $avg: '$matchScore.overall' },
          topIndustries: { $addToSet: '$jobId.analysis.industry' }
        }
      }
    ]);

    res.json({ stats: stats[0] || {} });

  } catch (error) {
    console.error('Error fetching job stats:', error);
    res.status(500).json({ message: 'Error fetching job stats' });
  }
});

// @route   GET /api/jobs/filters
// @desc    Get available job filters
// @access  Private
router.get('/filters', auth, async (req, res) => {
  try {
    const filters = await Job.aggregate([
      {
        $group: {
          _id: null,
          industries: { $addToSet: '$analysis.industry' },
          seniorities: { $addToSet: '$analysis.seniority' },
          jobTypes: { $addToSet: '$jobType' },
          locations: { $addToSet: '$location.city' },
          companies: { $addToSet: '$company.name' }
        }
      }
    ]);

    res.json({ filters: filters[0] || {} });

  } catch (error) {
    console.error('Error fetching job filters:', error);
    res.status(500).json({ message: 'Error fetching job filters' });
  }
});

// @route   GET /api/jobs/trends
// @desc    Get job market trends
// @access  Private
router.get('/trends', auth, async (req, res) => {
  try {
    const trends = await Job.aggregate([
      {
        $group: {
          _id: {
            industry: '$analysis.industry',
            month: { $month: '$postedDate' }
          },
          count: { $sum: 1 },
          avgSalary: { $avg: '$compensation.min' }
        }
      },
      {
        $group: {
          _id: '$_id.industry',
          monthlyTrends: {
            $push: {
              month: '$_id.month',
              count: '$count',
              avgSalary: '$avgSalary'
            }
          }
        }
      }
    ]);

    res.json({ trends });

  } catch (error) {
    console.error('Error fetching job trends:', error);
    res.status(500).json({ message: 'Error fetching job trends' });
  }
});

module.exports = router;
