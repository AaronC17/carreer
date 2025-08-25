const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  // User and Job references
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  resumeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resume',
    required: true
  },
  jobId: {
    type: String, // Can be either ObjectId or string for scraped jobs
    required: true
  },

  // Job information (embedded for scraped jobs)
  job: {
    title: { type: String, required: true },
    company: { 
      name: { type: String, required: true },
      logo: { type: String, default: null }
    },
    location: {
      city: { type: String, required: true },
      country: { type: String, default: 'Costa Rica' }
    },
    compensation: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 0 },
      currency: { type: String, default: 'EUR' }
    },
    jobType: { type: String, default: 'Presencial' },
    requirements: {
      skills: [{ type: String }],
      experience: { type: String },
      education: { type: String }
    },
    description: { type: String, default: '' },
    postedAt: { type: Date, default: Date.now },
    source: { type: String, default: 'LinkedIn' },
    url: { type: String, default: '' }
  },

  // AI-driven match score
  matchScore: {
    overall: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    skills: { type: Number, min: 0, max: 100 },
    experience: { type: Number, min: 0, max: 100 },
    education: { type: Number, min: 0, max: 100 },
    location: { type: Number, min: 0, max: 100 },
    culture: { type: Number, min: 0, max: 100 },
    details: {
      skillMatch: { type: String },
      experienceMatch: { type: String },
      locationMatch: { type: String },
      recommendations: [{ type: String }]
    }
  },

  // Application status
  status: {
    type: String,
    enum: ['pending', 'applied', 'interviewed', 'rejected', 'accepted'],
    default: 'pending'
  },

  // Timestamps
  createdAt: { type: Date, default: Date.now },
  lastUpdated: { type: Date, default: Date.now }
}, {
  timestamps: true
});

// Indexes
matchSchema.index({ userId: 1 });
matchSchema.index({ userId: 1, resumeId: 1 });
matchSchema.index({ userId: 1, 'job.title': 1, 'job.company.name': 1 });
matchSchema.index({ userId: 1, 'matchScore.overall': -1 });
matchSchema.index({ userId: 1, status: 1 });
matchSchema.index({ createdAt: -1 });
matchSchema.index({ lastUpdated: -1 });

// Virtual for match quality
matchSchema.virtual('quality').get(function() {
  if (this.matchScore.overall >= 90) return 'excellent';
  if (this.matchScore.overall >= 80) return 'very_good';
  if (this.matchScore.overall >= 70) return 'good';
  if (this.matchScore.overall >= 60) return 'fair';
  return 'poor';
});

// Virtual for days since match
matchSchema.virtual('daysSinceMatch').get(function() {
  return Math.floor((Date.now() - this.createdAt) / (1000 * 60 * 60 * 24));
});

// Virtual for is recent
matchSchema.virtual('isRecent').get(function() {
  return this.daysSinceMatch <= 7;
});

// Pre-save middleware to update lastUpdated
matchSchema.pre('save', function(next) {
  this.lastUpdated = new Date();
  next();
});

// Static method to find matches for user
matchSchema.statics.findForUser = function(userId, filters = {}) {
  const query = { userId };
  
  if (filters.minScore) {
    query['matchScore.overall'] = { $gte: filters.minScore };
  }
  
  if (filters.status) {
    query.status = filters.status;
  }
  
  const sort = {};
  if (filters.sortBy === 'score') {
    sort['matchScore.overall'] = -1;
  } else if (filters.sortBy === 'recent') {
    sort.createdAt = -1;
  } else {
    sort['matchScore.overall'] = -1;
  }
  
  return this.find(query)
    .sort(sort)
    .limit(filters.limit || 20)
    .skip(filters.skip || 0);
};

// Static method to get top matches for user
matchSchema.statics.getTopMatches = function(userId, limit = 10) {
  return this.find({
    userId,
    'matchScore.overall': { $gte: 60 }
  })
  .sort({ 'matchScore.overall': -1 })
  .limit(limit);
};

module.exports = mongoose.model('Match', matchSchema);
