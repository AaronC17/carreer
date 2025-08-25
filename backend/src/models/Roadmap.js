const mongoose = require('mongoose');

const roadmapSchema = new mongoose.Schema({
  // User reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Career Goals
  goals: {
    primary: {
      title: {
        type: String,
        required: true
      },
      description: String,
      targetDate: Date,
      priority: {
        type: String,
        enum: ['high', 'medium', 'low'],
        default: 'medium'
      }
    },
    secondary: [{
      title: String,
      description: String,
      targetDate: Date,
      priority: {
        type: String,
        enum: ['high', 'medium', 'low']
      }
    }],
    longTerm: [{
      title: String,
      description: String,
      timeline: String, // e.g., "3-5 years"
      milestones: [String]
    }]
  },

  // Current Position Analysis
  currentPosition: {
    role: String,
    company: String,
    industry: String,
    seniority: {
      type: String,
      enum: ['intern', 'junior', 'mid', 'senior', 'lead', 'manager', 'director', 'executive']
    },
    yearsOfExperience: Number,
    salary: {
      amount: Number,
      currency: String
    },
    satisfaction: {
      type: Number,
      min: 1,
      max: 10
    },
    growthOpportunities: {
      type: String,
      enum: ['excellent', 'good', 'fair', 'poor']
    }
  },

  // Target Position
  targetPosition: {
    role: String,
    industry: String,
    company: String,
    seniority: {
      type: String,
      enum: ['intern', 'junior', 'mid', 'senior', 'lead', 'manager', 'director', 'executive']
    },
    expectedSalary: {
      min: Number,
      max: Number,
      currency: String
    },
    timeline: {
      type: String,
      enum: ['3_months', '6_months', '1_year', '2_years', '3_years', '5_years']
    },
    location: {
      city: String,
      country: String,
      remote: {
        type: String,
        enum: ['onsite', 'hybrid', 'remote', 'flexible']
      }
    }
  },

  // Skills Analysis
  skills: {
    current: [{
      name: String,
      level: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced', 'expert']
      },
      yearsOfExperience: Number,
      relevance: {
        type: String,
        enum: ['high', 'medium', 'low']
      }
    }],
    required: [{
      name: String,
      importance: {
        type: String,
        enum: ['critical', 'important', 'nice_to_have']
      },
      currentLevel: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced', 'expert']
      },
      targetLevel: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced', 'expert']
      },
      gap: {
        type: String,
        enum: ['none', 'small', 'medium', 'large']
      }
    }],
    gaps: [{
      skill: String,
      currentLevel: String,
      targetLevel: String,
      importance: String,
      estimatedTime: String,
      difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard']
      }
    }]
  },

  // Learning Path
  learningPath: {
    courses: [{
      name: String,
      platform: String,
      instructor: String,
      duration: String,
      cost: Number,
      currency: String,
      url: String,
      description: String,
      skills: [String],
      difficulty: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced']
      },
      rating: Number,
      enrolled: {
        type: Boolean,
        default: false
      },
      completed: {
        type: Boolean,
        default: false
      },
      progress: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
      },
      startDate: Date,
      completionDate: Date,
      certificate: {
        obtained: Boolean,
        url: String
      }
    }],
    certifications: [{
      name: String,
      issuer: String,
      cost: Number,
      duration: String,
      validity: String,
      difficulty: String,
      url: String,
      status: {
        type: String,
        enum: ['planned', 'in_progress', 'completed', 'expired']
      },
      targetDate: Date,
      completedDate: Date
    }],
    projects: [{
      name: String,
      description: String,
      technologies: [String],
      github: String,
      liveUrl: String,
      status: {
        type: String,
        enum: ['planned', 'in_progress', 'completed', 'on_hold']
      },
      startDate: Date,
      completionDate: Date,
      impact: {
        type: String,
        enum: ['low', 'medium', 'high']
      }
    }]
  },

  // Milestones and Timeline
  milestones: [{
    title: String,
    description: String,
    category: {
      type: String,
      enum: ['skill', 'certification', 'project', 'application', 'interview', 'job_change']
    },
    targetDate: Date,
    completedDate: Date,
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'overdue', 'cancelled']
    },
    priority: {
      type: String,
      enum: ['high', 'medium', 'low']
    },
    dependencies: [String], // IDs of other milestones
    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    notes: String
  }],

  // Job Search Strategy
  jobSearch: {
    targetCompanies: [{
      name: String,
      industry: String,
      size: String,
      location: String,
      priority: {
        type: String,
        enum: ['high', 'medium', 'low']
      },
      applied: {
        type: Boolean,
        default: false
      },
      applicationDate: Date,
      status: {
        type: String,
        enum: ['not_applied', 'applied', 'interviewing', 'offered', 'rejected']
      },
      notes: String
    }],
    networking: [{
      contact: String,
      company: String,
      position: String,
      relationship: String,
      lastContact: Date,
      nextFollowUp: Date,
      notes: String
    }],
    applications: {
      target: Number,
      submitted: {
        type: Number,
        default: 0
      },
      interviews: {
        type: Number,
        default: 0
      },
      offers: {
        type: Number,
        default: 0
      }
    }
  },

  // Progress Tracking
  progress: {
    overall: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    skills: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    certifications: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    projects: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    applications: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },

  // AI Recommendations
  recommendations: {
    nextSteps: [{
      action: String,
      priority: {
        type: String,
        enum: ['high', 'medium', 'low']
      },
      timeline: String,
      impact: {
        type: String,
        enum: ['high', 'medium', 'low']
      },
      effort: {
        type: String,
        enum: ['low', 'medium', 'high']
      }
    }],
    marketInsights: {
      demand: {
        type: String,
        enum: ['high', 'medium', 'low']
      },
      salaryTrends: String,
      skillTrends: [String],
      industryGrowth: String
    },
    riskAssessment: [{
      risk: String,
      probability: {
        type: String,
        enum: ['low', 'medium', 'high']
      },
      impact: {
        type: String,
        enum: ['low', 'medium', 'high']
      },
      mitigation: String
    }]
  },

  // Timeline and Deadlines
  timeline: {
    startDate: {
      type: Date,
      default: Date.now
    },
    targetCompletion: Date,
    phases: [{
      name: String,
      description: String,
      startDate: Date,
      endDate: Date,
      milestones: [String],
      status: {
        type: String,
        enum: ['not_started', 'in_progress', 'completed', 'delayed']
      }
    }]
  },

  // Status and Metadata
  status: {
    type: String,
    enum: ['draft', 'active', 'paused', 'completed', 'archived'],
    default: 'draft'
  },
  visibility: {
    type: String,
    enum: ['private', 'public', 'shared'],
    default: 'private'
  },
  tags: [String],
  notes: String,
  version: {
    type: Number,
    default: 1
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
roadmapSchema.index({ userId: 1 });
roadmapSchema.index({ userId: 1, status: 1 });
roadmapSchema.index({ 'progress.overall': -1 });
roadmapSchema.index({ 'timeline.targetCompletion': 1 });
roadmapSchema.index({ tags: 1 });
roadmapSchema.index({ createdAt: -1 });

// Compound indexes
roadmapSchema.index({ userId: 1, 'progress.overall': -1 });
roadmapSchema.index({ userId: 1, 'timeline.targetCompletion': 1 });

// Virtual for days remaining
roadmapSchema.virtual('daysRemaining').get(function() {
  if (!this.timeline.targetCompletion) return null;
  const remaining = this.timeline.targetCompletion - new Date();
  return Math.ceil(remaining / (1000 * 60 * 60 * 24));
});

// Virtual for completion status
roadmapSchema.virtual('completionStatus').get(function() {
  if (this.progress.overall >= 100) return 'completed';
  if (this.progress.overall >= 75) return 'near_completion';
  if (this.progress.overall >= 50) return 'halfway';
  if (this.progress.overall >= 25) return 'early_stages';
  return 'just_started';
});

// Virtual for overdue milestones
roadmapSchema.virtual('overdueMilestones').get(function() {
  if (!this.milestones) return [];
  const now = new Date();
  return this.milestones.filter(milestone => 
    milestone.targetDate && 
    milestone.targetDate < now && 
    milestone.status !== 'completed'
  );
});

// Virtual for upcoming milestones
roadmapSchema.virtual('upcomingMilestones').get(function() {
  if (!this.milestones) return [];
  const now = new Date();
  const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return this.milestones.filter(milestone => 
    milestone.targetDate && 
    milestone.targetDate > now && 
    milestone.targetDate <= thirtyDaysFromNow &&
    milestone.status !== 'completed'
  );
});

// Pre-save middleware to update progress
roadmapSchema.pre('save', function(next) {
  this.progress.lastUpdated = new Date();
  next();
});

// Instance method to update progress
roadmapSchema.methods.updateProgress = function() {
  let totalProgress = 0;
  let completedMilestones = 0;
  
  if (this.milestones && this.milestones.length > 0) {
    completedMilestones = this.milestones.filter(m => m.status === 'completed').length;
    totalProgress = Math.round((completedMilestones / this.milestones.length) * 100);
  }
  
  this.progress.overall = totalProgress;
  return this.save();
};

// Instance method to add milestone
roadmapSchema.methods.addMilestone = function(milestoneData) {
  this.milestones.push({
    ...milestoneData,
    status: 'pending',
    progress: 0
  });
  return this.save();
};

// Instance method to complete milestone
roadmapSchema.methods.completeMilestone = function(milestoneId) {
  const milestone = this.milestones.id(milestoneId);
  if (milestone) {
    milestone.status = 'completed';
    milestone.completedDate = new Date();
    milestone.progress = 100;
  }
  return this.save();
};

// Instance method to get next recommended action
roadmapSchema.methods.getNextAction = function() {
  if (!this.recommendations.nextSteps || this.recommendations.nextSteps.length === 0) {
    return null;
  }
  
  return this.recommendations.nextSteps
    .filter(step => step.priority === 'high')
    .sort((a, b) => {
      const impactOrder = { high: 3, medium: 2, low: 1 };
      return impactOrder[b.impact] - impactOrder[a.impact];
    })[0];
};

// Static method to find roadmaps for user
roadmapSchema.statics.findForUser = function(userId, filters = {}) {
  const query = { userId };
  
  if (filters.status) {
    query.status = filters.status;
  }
  
  if (filters.visibility) {
    query.visibility = filters.visibility;
  }
  
  const sort = {};
  if (filters.sortBy === 'progress') {
    sort['progress.overall'] = -1;
  } else if (filters.sortBy === 'deadline') {
    sort['timeline.targetCompletion'] = 1;
  } else {
    sort.createdAt = -1;
  }
  
  return this.find(query)
    .sort(sort)
    .limit(filters.limit || 20)
    .skip(filters.skip || 0);
};

// Static method to get roadmap statistics for user
roadmapSchema.statics.getUserStats = function(userId) {
  return this.aggregate([
    { $match: { userId: mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        totalRoadmaps: { $sum: 1 },
        activeRoadmaps: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
        averageProgress: { $avg: '$progress.overall' },
        completedRoadmaps: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        totalMilestones: { $sum: { $size: '$milestones' } },
        completedMilestones: {
          $sum: {
            $size: {
              $filter: {
                input: '$milestones',
                cond: { $eq: ['$$this.status', 'completed'] }
              }
            }
          }
        }
      }
    }
  ]);
};

// Static method to get popular roadmaps
roadmapSchema.statics.getPopularRoadmaps = function(limit = 10) {
  return this.find({
    visibility: 'public',
    status: 'active'
  })
  .populate('userId', 'name profile.avatar')
  .sort({ 'progress.overall': -1 })
  .limit(limit);
};

module.exports = mongoose.model('Roadmap', roadmapSchema);
