const mongoose = require('mongoose');

const interviewSchema = new mongoose.Schema({
  // User and Job references
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job'
  },
  resumeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resume'
  },

  // Interview Configuration
  type: {
    mode: {
      type: String,
      enum: ['text', 'voice', 'video'],
      default: 'text'
    },
    style: {
      type: String,
      enum: ['behavioral', 'technical', 'mixed', 'casual', 'formal'],
      default: 'mixed'
    },
    duration: {
      type: Number, // in minutes
      default: 30
    },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert'],
      default: 'intermediate'
    }
  },

  // Interview Session
  session: {
    status: {
      type: String,
      enum: ['preparing', 'active', 'paused', 'completed', 'abandoned'],
      default: 'preparing'
    },
    startedAt: Date,
    completedAt: Date,
    duration: Number, // actual duration in minutes
    currentQuestionIndex: {
      type: Number,
      default: 0
    },
    totalQuestions: {
      type: Number,
      default: 10
    }
  },

  // Questions and Answers
  questions: [{
    question: {
      type: String,
      required: true
    },
    category: {
      type: String,
      enum: ['behavioral', 'technical', 'situational', 'culture', 'motivation'],
      required: true
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard', 'expert']
    },
    keywords: [String],
    expectedPoints: [String],
    tips: [String],
    followUpQuestions: [String]
  }],

  answers: [{
    questionIndex: {
      type: Number,
      required: true
    },
    answer: {
      type: String,
      required: true
    },
    audioUrl: String, // for voice interviews
    duration: Number, // in seconds
    timestamp: {
      type: Date,
      default: Date.now
    },
    aiFeedback: {
      score: {
        type: Number,
        min: 0,
        max: 100
      },
      feedback: {
        positive: [String],
        negative: [String],
        suggestions: [String]
      },
      analysis: {
        clarity: { type: Number, min: 0, max: 10 },
        relevance: { type: Number, min: 0, max: 10 },
        confidence: { type: Number, min: 0, max: 10 },
        structure: { type: Number, min: 0, max: 10 },
        examples: { type: Number, min: 0, max: 10 }
      },
      keywords: {
        used: [String],
        missed: [String],
        suggested: [String]
      },
      starMethod: {
        situation: { type: Number, min: 0, max: 10 },
        task: { type: Number, min: 0, max: 10 },
        action: { type: Number, min: 0, max: 10 },
        result: { type: Number, min: 0, max: 10 }
      }
    }
  }],

  // Overall Assessment
  assessment: {
    overallScore: {
      type: Number,
      min: 0,
      max: 100
    },
    breakdown: {
      communication: { type: Number, min: 0, max: 100 },
      technical: { type: Number, min: 0, max: 100 },
      problemSolving: { type: Number, min: 0, max: 100 },
      confidence: { type: Number, min: 0, max: 100 },
      culturalFit: { type: Number, min: 0, max: 100 }
    },
    strengths: [{
      category: String,
      description: String,
      examples: [String]
    }],
    weaknesses: [{
      category: String,
      description: String,
      suggestions: [String],
      priority: {
        type: String,
        enum: ['high', 'medium', 'low']
      }
    }],
    recommendations: [{
      category: String,
      action: String,
      timeline: String,
      resources: [{
        type: String,
        title: String,
        url: String,
        description: String
      }]
    }]
  },

  // Performance Analytics
  analytics: {
    responseTime: {
      average: Number, // in seconds
      fastest: Number,
      slowest: Number
    },
    answerLength: {
      average: Number, // in words
      shortest: Number,
      longest: Number
    },
    confidenceTrend: [{
      questionIndex: Number,
      confidence: Number,
      timestamp: Date
    }],
    improvementAreas: [{
      category: String,
      frequency: Number,
      impact: Number
    }]
  },

  // AI Model Information
  aiModel: {
    version: String,
    model: String,
    parameters: mongoose.Schema.Types.Mixed,
    processingTime: Number // in milliseconds
  },

  // User Feedback
  userFeedback: {
    difficulty: {
      type: String,
      enum: ['too_easy', 'appropriate', 'too_hard']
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
    wouldRecommend: Boolean
  },

  // Metadata
  metadata: {
    browser: String,
    device: String,
    location: String,
    networkQuality: String,
    interruptions: Number
  },

  // Status and Flags
  status: {
    type: String,
    enum: ['draft', 'active', 'completed', 'archived'],
    default: 'draft'
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  tags: [String],
  notes: String
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
interviewSchema.index({ userId: 1 });
interviewSchema.index({ userId: 1, status: 1 });
interviewSchema.index({ userId: 1, 'session.status': 1 });
interviewSchema.index({ 'assessment.overallScore': -1 });
interviewSchema.index({ createdAt: -1 });
interviewSchema.index({ 'session.completedAt': -1 });
interviewSchema.index({ tags: 1 });

// Compound indexes
interviewSchema.index({ userId: 1, 'assessment.overallScore': -1 });
interviewSchema.index({ userId: 1, 'session.completedAt': -1 });

// Virtual for interview duration
interviewSchema.virtual('duration').get(function() {
  if (this.session.startedAt && this.session.completedAt) {
    return Math.round((this.session.completedAt - this.session.startedAt) / (1000 * 60));
  }
  return 0;
});

// Virtual for completion percentage
interviewSchema.virtual('completionPercentage').get(function() {
  if (this.session.totalQuestions === 0) return 0;
  return Math.round((this.answers.length / this.session.totalQuestions) * 100);
});

// Virtual for average answer score
interviewSchema.virtual('averageAnswerScore').get(function() {
  if (this.answers.length === 0) return 0;
  const totalScore = this.answers.reduce((sum, answer) => sum + (answer.aiFeedback.score || 0), 0);
  return Math.round(totalScore / this.answers.length);
});

// Virtual for is recent
interviewSchema.virtual('isRecent').get(function() {
  const daysSince = Math.floor((Date.now() - this.createdAt) / (1000 * 60 * 60 * 24));
  return daysSince <= 7;
});

// Pre-save middleware
interviewSchema.pre('save', function(next) {
  if (this.session.status === 'completed' && !this.session.completedAt) {
    this.session.completedAt = new Date();
  }
  next();
});

// Instance method to start interview
interviewSchema.methods.startInterview = function() {
  this.session.status = 'active';
  this.session.startedAt = new Date();
  this.session.currentQuestionIndex = 0;
  return this.save();
};

// Instance method to add answer
interviewSchema.methods.addAnswer = function(questionIndex, answer, audioUrl = null) {
  const answerObj = {
    questionIndex,
    answer,
    audioUrl,
    timestamp: new Date()
  };
  
  this.answers.push(answerObj);
  this.session.currentQuestionIndex = questionIndex + 1;
  
  if (this.session.currentQuestionIndex >= this.session.totalQuestions) {
    this.session.status = 'completed';
    this.session.completedAt = new Date();
  }
  
  return this.save();
};

// Instance method to complete interview
interviewSchema.methods.completeInterview = function() {
  this.session.status = 'completed';
  this.session.completedAt = new Date();
  this.status = 'completed';
  return this.save();
};

// Instance method to pause interview
interviewSchema.methods.pauseInterview = function() {
  this.session.status = 'paused';
  return this.save();
};

// Instance method to resume interview
interviewSchema.methods.resumeInterview = function() {
  this.session.status = 'active';
  return this.save();
};

// Instance method to get current question
interviewSchema.methods.getCurrentQuestion = function() {
  if (this.session.currentQuestionIndex < this.questions.length) {
    return this.questions[this.session.currentQuestionIndex];
  }
  return null;
};

// Instance method to get progress
interviewSchema.methods.getProgress = function() {
  return {
    current: this.session.currentQuestionIndex,
    total: this.session.totalQuestions,
    percentage: Math.round((this.session.currentQuestionIndex / this.session.totalQuestions) * 100),
    completed: this.session.currentQuestionIndex >= this.session.totalQuestions
  };
};

// Static method to find interviews for user
interviewSchema.statics.findForUser = function(userId, filters = {}) {
  const query = { userId };
  
  if (filters.status) {
    query.status = filters.status;
  }
  
  if (filters.type) {
    query['type.mode'] = filters.type;
  }
  
  const sort = {};
  if (filters.sortBy === 'score') {
    sort['assessment.overallScore'] = -1;
  } else if (filters.sortBy === 'recent') {
    sort.createdAt = -1;
  } else {
    sort.createdAt = -1;
  }
  
  return this.find(query)
    .populate('jobId', 'title company')
    .populate('resumeId', 'fileName')
    .sort(sort)
    .limit(filters.limit || 20)
    .skip(filters.skip || 0);
};

// Static method to get interview statistics for user
interviewSchema.statics.getUserStats = function(userId) {
  return this.aggregate([
    { $match: { userId: mongoose.Types.ObjectId(userId), status: 'completed' } },
    {
      $group: {
        _id: null,
        totalInterviews: { $sum: 1 },
        averageScore: { $avg: '$assessment.overallScore' },
        bestScore: { $max: '$assessment.overallScore' },
        totalDuration: { $sum: '$session.duration' },
        averageDuration: { $avg: '$session.duration' },
        byType: {
          $push: '$type.mode'
        },
        byDifficulty: {
          $push: '$type.difficulty'
        }
      }
    }
  ]);
};

// Static method to get top performing interviews
interviewSchema.statics.getTopPerformances = function(userId, limit = 5) {
  return this.find({
    userId,
    status: 'completed',
    'assessment.overallScore': { $exists: true }
  })
  .populate('jobId', 'title company')
  .sort({ 'assessment.overallScore': -1 })
  .limit(limit);
};

// Static method to get improvement suggestions
interviewSchema.statics.getImprovementSuggestions = function(userId) {
  return this.aggregate([
    { $match: { userId: mongoose.Types.ObjectId(userId), status: 'completed' } },
    { $unwind: '$assessment.weaknesses' },
    {
      $group: {
        _id: '$assessment.weaknesses.category',
        count: { $sum: 1 },
        suggestions: { $push: '$assessment.weaknesses.suggestions' },
        averagePriority: {
          $avg: {
            $cond: [
              { $eq: ['$assessment.weaknesses.priority', 'high'] },
              3,
              { $cond: [{ $eq: ['$assessment.weaknesses.priority', 'medium'] }, 2, 1] }
            ]
          }
        }
      }
    },
    { $sort: { count: -1, averagePriority: -1 } }
  ]);
};

module.exports = mongoose.model('Interview', interviewSchema);
