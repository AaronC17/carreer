const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema({
  // User reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // File information
  originalName: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  fileUrl: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  },

  // AI Analysis Results
  parsedData: {
    // Personal Information
    personalInfo: {
      name: String,
      email: String,
      phone: String,
      location: {
        city: String,
        country: String
      },
      linkedin: String,
      website: String,
      github: String
    },

    // Professional Summary
    summary: {
      text: String,
      keywords: [String],
      sentiment: {
        type: String,
        enum: ['positive', 'neutral', 'negative']
      }
    },

    // Work Experience
    experience: [{
      company: String,
      position: String,
      startDate: Date,
      endDate: Date,
      current: {
        type: Boolean,
        default: false
      },
      description: String,
      achievements: [String],
      technologies: [String],
      duration: Number // in months
    }],

    // Education
    education: [{
      institution: String,
      degree: String,
      field: String,
      startDate: Date,
      endDate: Date,
      gpa: Number,
      honors: [String]
    }],

    // Skills
    skills: {
      technical: [{
        name: String,
        level: {
          type: String,
          enum: ['beginner', 'intermediate', 'advanced', 'expert']
        },
        yearsOfExperience: Number,
        category: String
      }],
      soft: [String],
      languages: [{
        name: String,
        level: {
          type: String,
          enum: ['basic', 'conversational', 'fluent', 'native']
        }
      }]
    },

    // Certifications
    certifications: [{
      name: String,
      issuer: String,
      date: Date,
      expiryDate: Date,
      credentialId: String
    }],

    // Projects
    projects: [{
      name: String,
      description: String,
      technologies: [String],
      url: String,
      github: String,
      startDate: Date,
      endDate: Date
    }],

    // Awards and Achievements
    awards: [{
      title: String,
      issuer: String,
      date: Date,
      description: String
    }],

    // Publications
    publications: [{
      title: String,
      authors: [String],
      journal: String,
      date: Date,
      url: String
    }]
  },

  // AI Analysis Metadata
  analysis: {
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending'
    },
    score: {
      type: Number,
      min: 0,
      max: 100
    },
    recommendations: [String],
    skills: [{
      name: String,
      level: String,
      relevance: Number
    }],
    experience: [{
      role: String,
      company: String,
      duration: String,
      relevance: Number
    }],
    education: [{
      degree: String,
      institution: String,
      year: String,
      relevance: Number
    }],
    languages: [{
      name: String,
      level: String
    }],
    summary: String,
    strengths: [String],
    weaknesses: [String],
    optimization: {
      jobTitle: String,
      jobDescription: String,
      optimizedScore: Number,
      keyChanges: [String],
      missingSkills: [String],
      strengthsToHighlight: [String],
      summary: String,
      optimizedAt: Date
    }
  },

  // Optimization History
  optimizations: [{
    jobTitle: String,
    company: String,
    jobDescription: String,
    optimizedContent: {
      summary: String,
      experience: [{
        company: String,
        position: String,
        description: String,
        achievements: [String]
      }],
      skills: [String]
    },
    score: {
      before: Number,
      after: Number
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Resume Status and Metadata
  status: {
    type: String,
    enum: ['processing', 'analyzed', 'optimized', 'error'],
    default: 'processing'
  },
  isPrimary: {
    type: Boolean,
    default: false
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  tags: [String],
  notes: String,

  // Processing Information
  processingInfo: {
    startedAt: Date,
    completedAt: Date,
    processingTime: Number, // in milliseconds
    aiModel: String,
    version: String
  },

  // Error Information
  error: {
    message: String,
    code: String,
    details: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
resumeSchema.index({ userId: 1 });
resumeSchema.index({ userId: 1, isPrimary: 1 });
resumeSchema.index({ userId: 1, status: 1 });
resumeSchema.index({ 'analysis.score.overall': -1 });
resumeSchema.index({ 'analysis.seniority.level': 1 });
resumeSchema.index({ 'analysis.industry.detected': 1 });
resumeSchema.index({ tags: 1 });
resumeSchema.index({ createdAt: -1 });

// Virtual for resume age
resumeSchema.virtual('age').get(function() {
  return Math.floor((Date.now() - this.createdAt) / (1000 * 60 * 60 * 24));
});

// Virtual for experience summary
resumeSchema.virtual('totalExperience').get(function() {
  if (!this.parsedData.experience) return 0;
  return this.parsedData.experience.reduce((total, exp) => {
    const start = new Date(exp.startDate);
    const end = exp.current ? new Date() : new Date(exp.endDate);
    return total + ((end - start) / (1000 * 60 * 60 * 24 * 365.25));
  }, 0);
});

// Virtual for skills count
resumeSchema.virtual('skillsCount').get(function() {
  if (!this.parsedData.skills) return 0;
  return (this.parsedData.skills.technical?.length || 0) + 
         (this.parsedData.skills.soft?.length || 0);
});

// Pre-save middleware to ensure only one primary resume per user
resumeSchema.pre('save', async function(next) {
  if (this.isPrimary) {
    await this.constructor.updateMany(
      { userId: this.userId, _id: { $ne: this._id } },
      { isPrimary: false }
    );
  }
  next();
});

// Instance method to get optimized version for specific job
resumeSchema.methods.getOptimizedForJob = function(jobTitle, company) {
  const optimization = this.optimizations.find(opt => 
    opt.jobTitle.toLowerCase().includes(jobTitle.toLowerCase()) ||
    opt.company.toLowerCase().includes(company.toLowerCase())
  );
  return optimization || null;
};

// Instance method to update analysis score
resumeSchema.methods.updateScore = function(newScore) {
  this.analysis.score.overall = newScore;
  return this.save();
};

// Static method to find primary resume for user
resumeSchema.statics.findPrimaryByUser = function(userId) {
  return this.findOne({ userId, isPrimary: true });
};

// Static method to find resumes by score range
resumeSchema.statics.findByScoreRange = function(minScore, maxScore) {
  return this.find({
    'analysis.score.overall': { $gte: minScore, $lte: maxScore }
  });
};

// Static method to get resume statistics
resumeSchema.statics.getStats = function(userId) {
  return this.aggregate([
    { $match: { userId: mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        averageScore: { $avg: '$analysis.score.overall' },
        primaryCount: { $sum: { $cond: ['$isPrimary', 1, 0] } },
        optimizedCount: { $sum: { $cond: [{ $gt: ['$optimizations', []] }, 1, 0] } }
      }
    }
  ]);
};

module.exports = mongoose.model('Resume', resumeSchema);
