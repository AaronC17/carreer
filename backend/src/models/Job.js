const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  // Job Information
  title: {
    type: String,
    required: true,
    trim: true
  },
  company: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    logo: String,
    website: String,
    industry: String,
    size: {
      type: String,
      enum: ['startup', 'small', 'medium', 'large', 'enterprise']
    },
    founded: Number,
    description: String,
    linkedin: String
  },

  // Location Information
  location: {
    city: String,
    state: String,
    country: String,
    postalCode: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    },
    remote: {
      type: String,
      enum: ['onsite', 'hybrid', 'remote', 'flexible'],
      default: 'onsite'
    },
    timezone: String
  },

  // Job Details
  description: {
    type: String,
    required: true
  },
  requirements: {
    experience: {
      min: Number,
      max: Number,
      unit: {
        type: String,
        enum: ['months', 'years'],
        default: 'years'
      }
    },
    education: {
      level: {
        type: String,
        enum: ['high_school', 'associate', 'bachelor', 'master', 'phd', 'none']
      },
      field: String
    },
    skills: [{
      name: String,
      required: {
        type: Boolean,
        default: true
      },
      level: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced', 'expert']
      }
    }],
    certifications: [String],
    languages: [{
      name: String,
      level: {
        type: String,
        enum: ['basic', 'conversational', 'fluent', 'native']
      }
    }]
  },

  // Compensation
  salary: {
    min: Number,
    max: Number,
    currency: {
      type: String,
      default: 'USD'
    },
    period: {
      type: String,
      enum: ['hourly', 'monthly', 'yearly'],
      default: 'yearly'
    },
    equity: {
      type: Boolean,
      default: false
    },
    benefits: [String]
  },

  // Job Type and Schedule
  type: {
    employment: {
      type: String,
      enum: ['full_time', 'part_time', 'contract', 'internship', 'freelance'],
      default: 'full_time'
    },
    schedule: {
      type: String,
      enum: ['day', 'night', 'rotating', 'flexible'],
      default: 'day'
    }
  },

  // Application Information
  application: {
    url: String,
    email: String,
    deadline: Date,
    process: [String],
    requirements: [String]
  },

  // Source Information
  source: {
    platform: {
      type: String,
      enum: ['linkedin', 'indeed', 'glassdoor', 'monster', 'careerbuilder', 'company_website', 'other'],
      required: true
    },
    sourceId: String,
    url: String,
    scrapedAt: {
      type: Date,
      default: Date.now
    },
    lastUpdated: Date
  },

  // AI Analysis
  analysis: {
    // Job Classification
    category: {
      primary: String,
      secondary: [String]
    },
    seniority: {
      level: {
        type: String,
        enum: ['intern', 'junior', 'mid', 'senior', 'lead', 'manager', 'director', 'executive']
      },
      confidence: Number
    },
    industry: {
      primary: String,
      secondary: [String],
      confidence: Number
    },

    // Keyword Analysis
    keywords: {
      primary: [String],
      secondary: [String],
      technical: [String],
      soft: [String]
    },

    // Skills Analysis
    skills: {
      required: [String],
      preferred: [String],
      nice_to_have: [String]
    },

    // Sentiment Analysis
    sentiment: {
      overall: {
        type: String,
        enum: ['positive', 'neutral', 'negative']
      },
      score: Number,
      aspects: {
        company_culture: Number,
        growth_opportunities: Number,
        work_life_balance: Number,
        compensation: Number
      }
    },

    // Market Analysis
    market: {
      demand_level: {
        type: String,
        enum: ['low', 'medium', 'high', 'very_high']
      },
      competition_level: {
        type: String,
        enum: ['low', 'medium', 'high', 'very_high']
      },
      salary_percentile: Number,
      similar_jobs_count: Number
    }
  },

  // Vector Embedding for AI Matching
  embedding: {
    type: [Number],
    index: true
  },

  // Engagement Metrics
  metrics: {
    views: { type: Number, default: 0 },
    applications: { type: Number, default: 0 },
    saves: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    matchScore: { type: Number, default: 0 }
  },

  // Status and Metadata
  status: {
    type: String,
    enum: ['active', 'paused', 'closed', 'expired', 'draft'],
    default: 'active'
  },
  tags: [String],
  highlights: [String],
  featured: {
    type: Boolean,
    default: false
  },
  urgent: {
    type: Boolean,
    default: false
  },

  // Timestamps
  postedAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: Date,
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
jobSchema.index({ title: 'text', 'company.name': 'text', description: 'text' });
jobSchema.index({ 'location.city': 1, 'location.country': 1 });
jobSchema.index({ 'location.remote': 1 });
jobSchema.index({ 'salary.min': 1, 'salary.max': 1 });
jobSchema.index({ 'type.employment': 1 });
jobSchema.index({ 'analysis.seniority.level': 1 });
jobSchema.index({ 'analysis.industry.primary': 1 });
jobSchema.index({ 'source.platform': 1 });
jobSchema.index({ status: 1 });
jobSchema.index({ postedAt: -1 });
jobSchema.index({ featured: 1, urgent: 1 });
jobSchema.index({ tags: 1 });

// Compound indexes for common queries
jobSchema.index({ 'location.city': 1, 'type.employment': 1, status: 1 });
jobSchema.index({ 'analysis.seniority.level': 1, 'location.remote': 1, status: 1 });
jobSchema.index({ 'salary.min': 1, 'analysis.seniority.level': 1, status: 1 });

// Virtual for job age
jobSchema.virtual('age').get(function() {
  return Math.floor((Date.now() - this.postedAt) / (1000 * 60 * 60 * 24));
});

// Virtual for salary range
jobSchema.virtual('salaryRange').get(function() {
  if (!this.salary.min && !this.salary.max) return 'Not specified';
  if (!this.salary.min) return `Up to ${this.salary.max} ${this.salary.currency}`;
  if (!this.salary.max) return `${this.salary.min}+ ${this.salary.currency}`;
  return `${this.salary.min} - ${this.salary.max} ${this.salary.currency}`;
});

// Virtual for location display
jobSchema.virtual('locationDisplay').get(function() {
  const parts = [this.location.city, this.location.state, this.location.country].filter(Boolean);
  return parts.join(', ');
});

// Virtual for is expired
jobSchema.virtual('isExpired').get(function() {
  if (!this.expiresAt) return false;
  return new Date() > this.expiresAt;
});

// Virtual for is urgent
jobSchema.virtual('isUrgent').get(function() {
  return this.urgent || this.age <= 3; // Jobs posted in last 3 days are urgent
});

// Pre-save middleware to update lastActivity
jobSchema.pre('save', function(next) {
  this.lastActivity = new Date();
  next();
});

// Instance method to increment view count
jobSchema.methods.incrementViews = function() {
  this.metrics.views += 1;
  return this.save();
};

// Instance method to increment application count
jobSchema.methods.incrementApplications = function() {
  this.metrics.applications += 1;
  return this.save();
};

// Instance method to get similar jobs
jobSchema.methods.getSimilarJobs = function(limit = 5) {
  return this.constructor.find({
    _id: { $ne: this._id },
    status: 'active',
    $or: [
      { 'analysis.seniority.level': this.analysis.seniority.level },
      { 'analysis.industry.primary': this.analysis.industry.primary },
      { 'location.city': this.location.city },
      { tags: { $in: this.tags } }
    ]
  })
  .limit(limit)
  .sort({ postedAt: -1 });
};

// Static method to find jobs by location
jobSchema.statics.findByLocation = function(city, country, options = {}) {
  const query = {
    status: 'active',
    $or: [
      { 'location.city': new RegExp(city, 'i') },
      { 'location.country': new RegExp(country, 'i') }
    ]
  };
  
  if (options.remote) {
    query.$or.push({ 'location.remote': { $in: ['remote', 'hybrid', 'flexible'] } });
  }
  
  return this.find(query).sort({ postedAt: -1 });
};

// Static method to find jobs by salary range
jobSchema.statics.findBySalaryRange = function(minSalary, maxSalary, currency = 'USD') {
  return this.find({
    status: 'active',
    'salary.currency': currency,
    $or: [
      { 'salary.min': { $gte: minSalary, $lte: maxSalary } },
      { 'salary.max': { $gte: minSalary, $lte: maxSalary } },
      { 
        'salary.min': { $lte: minSalary },
        'salary.max': { $gte: maxSalary }
      }
    ]
  }).sort({ 'salary.min': -1 });
};

// Static method to get job statistics
jobSchema.statics.getStats = function() {
  return this.aggregate([
    { $match: { status: 'active' } },
    {
      $group: {
        _id: null,
        totalJobs: { $sum: 1 },
        averageSalary: { $avg: '$salary.min' },
        remoteJobs: { $sum: { $cond: [{ $in: ['$location.remote', ['remote', 'hybrid']] }, 1, 0] } },
        bySeniority: {
          $push: '$analysis.seniority.level'
        },
        byIndustry: {
          $push: '$analysis.industry.primary'
        }
      }
    }
  ]);
};

// Static method to search jobs with filters
jobSchema.statics.searchJobs = function(filters = {}) {
  const query = { status: 'active' };
  
  if (filters.title) {
    query.$text = { $search: filters.title };
  }
  
  if (filters.location) {
    query.$or = [
      { 'location.city': new RegExp(filters.location, 'i') },
      { 'location.country': new RegExp(filters.location, 'i') }
    ];
  }
  
  if (filters.remote) {
    query['location.remote'] = { $in: ['remote', 'hybrid', 'flexible'] };
  }
  
  if (filters.seniority) {
    query['analysis.seniority.level'] = filters.seniority;
  }
  
  if (filters.employment) {
    query['type.employment'] = filters.employment;
  }
  
  if (filters.minSalary) {
    query['salary.min'] = { $gte: filters.minSalary };
  }
  
  if (filters.skills && filters.skills.length > 0) {
    query['requirements.skills.name'] = { $in: filters.skills };
  }
  
  const sort = {};
  if (filters.sortBy === 'salary') {
    sort['salary.min'] = -1;
  } else if (filters.sortBy === 'relevance') {
    sort.score = { $meta: 'textScore' };
  } else {
    sort.postedAt = -1;
  }
  
  return this.find(query)
    .sort(sort)
    .limit(filters.limit || 20)
    .skip(filters.skip || 0);
};

module.exports = mongoose.model('Job', jobSchema);
