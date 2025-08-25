const mongoose = require('mongoose');

const coverLetterSchema = new mongoose.Schema({
  // User and Job references
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true
  },
  resumeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resume'
  },

  // Cover Letter Content
  content: {
    title: String,
    greeting: String,
    introduction: String,
    body: [{
      paragraph: String,
      focus: {
        type: String,
        enum: ['experience', 'skills', 'achievements', 'motivation', 'culture_fit']
      },
      keywords: [String]
    }],
    conclusion: String,
    closing: String,
    signature: String,
    fullText: {
      type: String,
      required: true
    }
  },

  // Style and Tone
  style: {
    tone: {
      type: String,
      enum: ['professional', 'enthusiastic', 'confident', 'humble', 'casual', 'formal'],
      default: 'professional'
    },
    length: {
      type: String,
      enum: ['short', 'medium', 'long'],
      default: 'medium'
    },
    focus: {
      type: String,
      enum: ['experience', 'skills', 'achievements', 'motivation', 'culture_fit', 'balanced'],
      default: 'balanced'
    },
    customization: {
      type: String,
      enum: ['generic', 'moderate', 'high'],
      default: 'moderate'
    }
  },

  // AI Analysis
  analysis: {
    // Content Analysis
    wordCount: Number,
    readingTime: Number, // in minutes
    readability: {
      score: Number,
      level: {
        type: String,
        enum: ['easy', 'moderate', 'difficult']
      }
    },

    // Keyword Analysis
    keywords: {
      jobKeywords: [String],
      usedKeywords: [String],
      missedKeywords: [String],
      keywordDensity: [{
        keyword: String,
        count: Number,
        percentage: Number
      }]
    },

    // ATS Optimization
    atsOptimization: {
      score: {
        type: Number,
        min: 0,
        max: 100
      },
      issues: [String],
      suggestions: [String],
      keywordMatch: {
        type: Number,
        min: 0,
        max: 100
      }
    },

    // Sentiment Analysis
    sentiment: {
      overall: {
        type: String,
        enum: ['positive', 'neutral', 'negative']
      },
      score: Number,
      confidence: Number,
      aspects: {
        enthusiasm: Number,
        confidence: Number,
        professionalism: Number,
        humility: Number
      }
    },

    // Structure Analysis
    structure: {
      hasIntroduction: Boolean,
      hasBody: Boolean,
      hasConclusion: Boolean,
      paragraphCount: Number,
      averageParagraphLength: Number,
      flowScore: Number
    }
  },

  // Personalization
  personalization: {
    companyName: String,
    jobTitle: String,
    recruiterName: String,
    specificRequirements: [String],
    companyValues: [String],
    industryFocus: String,
    location: String,
    salaryMention: {
      included: Boolean,
      amount: Number,
      currency: String
    }
  },

  // Versions and Iterations
  versions: [{
    version: Number,
    content: {
      fullText: String,
      changes: [String]
    },
    analysis: {
      score: Number,
      feedback: [String]
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    createdBy: {
      type: String,
      enum: ['ai', 'user', 'hybrid'],
      default: 'ai'
    }
  }],

  // User Feedback and Ratings
  userFeedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    helpfulness: {
      type: Number,
      min: 1,
      max: 5
    },
    accuracy: {
      type: Number,
      min: 1,
      max: 5
    },
    comments: String,
    used: {
      type: Boolean,
      default: false
    },
    appliedWith: {
      type: Boolean,
      default: false
    },
    applicationResult: {
      type: String,
      enum: ['pending', 'interview', 'offer', 'rejected', 'no_response']
    }
  },

  // AI Model Information
  aiModel: {
    version: String,
    model: String,
    parameters: mongoose.Schema.Types.Mixed,
    processingTime: Number, // in milliseconds
    tokens: {
      input: Number,
      output: Number,
      total: Number
    }
  },

  // Generation Settings
  generationSettings: {
    maxLength: Number,
    temperature: Number,
    topP: Number,
    frequencyPenalty: Number,
    presencePenalty: Number,
    customInstructions: String,
    examples: [{
      jobTitle: String,
      company: String,
      content: String
    }]
  },

  // Status and Metadata
  status: {
    type: String,
    enum: ['draft', 'reviewed', 'finalized', 'used', 'archived'],
    default: 'draft'
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  tags: [String],
  notes: String,
  template: {
    type: String,
    enum: ['standard', 'creative', 'minimal', 'detailed'],
    default: 'standard'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
coverLetterSchema.index({ userId: 1 });
coverLetterSchema.index({ jobId: 1 });
coverLetterSchema.index({ userId: 1, jobId: 1 });
coverLetterSchema.index({ 'analysis.atsOptimization.score': -1 });
coverLetterSchema.index({ 'userFeedback.rating': -1 });
coverLetterSchema.index({ status: 1 });
coverLetterSchema.index({ createdAt: -1 });
coverLetterSchema.index({ tags: 1 });

// Compound indexes
coverLetterSchema.index({ userId: 1, status: 1, createdAt: -1 });
coverLetterSchema.index({ userId: 1, 'userFeedback.used': 1 });

// Virtual for current version
coverLetterSchema.virtual('currentVersion').get(function() {
  if (!this.versions || this.versions.length === 0) return null;
  return this.versions[this.versions.length - 1];
});

// Virtual for improvement score
coverLetterSchema.virtual('improvementScore').get(function() {
  if (!this.versions || this.versions.length < 2) return 0;
  const firstVersion = this.versions[0];
  const lastVersion = this.versions[this.versions.length - 1];
  return lastVersion.analysis.score - firstVersion.analysis.score;
});

// Virtual for days since creation
coverLetterSchema.virtual('daysSinceCreation').get(function() {
  return Math.floor((Date.now() - this.createdAt) / (1000 * 60 * 60 * 24));
});

// Virtual for is recent
coverLetterSchema.virtual('isRecent').get(function() {
  return this.daysSinceCreation <= 7;
});

// Pre-save middleware
coverLetterSchema.pre('save', function(next) {
  // Update word count if content changes
  if (this.content.fullText) {
    this.analysis.wordCount = this.content.fullText.split(/\s+/).length;
    this.analysis.readingTime = Math.ceil(this.analysis.wordCount / 200); // Average reading speed
  }
  next();
});

// Instance method to create new version
coverLetterSchema.methods.createVersion = function(newContent, createdBy = 'ai') {
  const newVersion = {
    version: this.versions.length + 1,
    content: {
      fullText: newContent,
      changes: []
    },
    createdAt: new Date(),
    createdBy
  };
  
  this.versions.push(newVersion);
  this.content.fullText = newContent;
  return this.save();
};

// Instance method to improve content
coverLetterSchema.methods.improveContent = function(improvements) {
  let improvedText = this.content.fullText;
  
  if (improvements.keywords) {
    // Add missing keywords
    improvements.keywords.forEach(keyword => {
      if (!improvedText.toLowerCase().includes(keyword.toLowerCase())) {
        // Find a good place to insert the keyword
        const sentences = improvedText.split('. ');
        const insertIndex = Math.floor(sentences.length / 2);
        sentences.splice(insertIndex, 0, `I have experience with ${keyword}.`);
        improvedText = sentences.join('. ');
      }
    });
  }
  
  if (improvements.tone) {
    // Adjust tone based on feedback
    // This would require more sophisticated text processing
  }
  
  return this.createVersion(improvedText, 'hybrid');
};

// Instance method to mark as used
coverLetterSchema.methods.markAsUsed = function() {
  this.userFeedback.used = true;
  this.status = 'used';
  return this.save();
};

// Instance method to update application result
coverLetterSchema.methods.updateApplicationResult = function(result) {
  this.userFeedback.applicationResult = result;
  return this.save();
};

// Instance method to get ATS score
coverLetterSchema.methods.getATSScore = function() {
  return this.analysis.atsOptimization.score || 0;
};

// Instance method to get keyword match percentage
coverLetterSchema.methods.getKeywordMatch = function() {
  if (!this.analysis.keywords.jobKeywords || this.analysis.keywords.jobKeywords.length === 0) {
    return 0;
  }
  
  const usedKeywords = this.analysis.keywords.usedKeywords.length;
  const totalKeywords = this.analysis.keywords.jobKeywords.length;
  return Math.round((usedKeywords / totalKeywords) * 100);
};

// Static method to find cover letters for user
coverLetterSchema.statics.findForUser = function(userId, filters = {}) {
  const query = { userId };
  
  if (filters.status) {
    query.status = filters.status;
  }
  
  if (filters.used) {
    query['userFeedback.used'] = filters.used;
  }
  
  if (filters.minScore) {
    query['analysis.atsOptimization.score'] = { $gte: filters.minScore };
  }
  
  const sort = {};
  if (filters.sortBy === 'score') {
    sort['analysis.atsOptimization.score'] = -1;
  } else if (filters.sortBy === 'recent') {
    sort.createdAt = -1;
  } else {
    sort.createdAt = -1;
  }
  
  return this.find(query)
    .populate('jobId', 'title company location')
    .populate('resumeId', 'fileName')
    .sort(sort)
    .limit(filters.limit || 20)
    .skip(filters.skip || 0);
};

// Static method to get cover letter statistics for user
coverLetterSchema.statics.getUserStats = function(userId) {
  return this.aggregate([
    { $match: { userId: mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        totalCoverLetters: { $sum: 1 },
        averageScore: { $avg: '$analysis.atsOptimization.score' },
        bestScore: { $max: '$analysis.atsOptimization.score' },
        usedCount: { $sum: { $cond: ['$userFeedback.used', 1, 0] } },
        averageRating: { $avg: '$userFeedback.rating' },
        byStatus: {
          $push: '$status'
        },
        byStyle: {
          $push: '$style.tone'
        }
      }
    }
  ]);
};

// Static method to get top performing cover letters
coverLetterSchema.statics.getTopPerformances = function(userId, limit = 5) {
  return this.find({
    userId,
    'analysis.atsOptimization.score': { $exists: true }
  })
  .populate('jobId', 'title company')
  .sort({ 'analysis.atsOptimization.score': -1 })
  .limit(limit);
};

// Static method to get improvement suggestions
coverLetterSchema.statics.getImprovementSuggestions = function(userId) {
  return this.aggregate([
    { $match: { userId: mongoose.Types.ObjectId(userId) } },
    { $unwind: '$analysis.atsOptimization.issues' },
    {
      $group: {
        _id: '$analysis.atsOptimization.issues',
        count: { $sum: 1 },
        averageScore: { $avg: '$analysis.atsOptimization.score' }
      }
    },
    { $sort: { count: -1 } }
  ]);
};

module.exports = mongoose.model('CoverLetter', coverLetterSchema);
