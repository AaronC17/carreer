const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Basic Information
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  password: {
    type: String,
    required: function() { return this.authProvider === 'local'; },
    minlength: 6
  },

  // Authentication
  authProvider: {
    type: String,
    enum: ['local', 'google', 'linkedin'],
    default: 'local'
  },
  authProviderId: {
    type: String,
    sparse: true
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  refreshToken: String,

  // Profile Information
  profile: {
    avatar: String,
    phone: String,
    location: {
      country: String,
      city: String,
      timezone: String
    },
    bio: {
      type: String,
      maxlength: 500
    },
    website: String,
    linkedin: String,
    github: String,
    portfolio: String
  },

  // Career Information
  career: {
    currentRole: String,
    yearsOfExperience: Number,
    industry: String,
    seniority: {
      type: String,
      enum: ['intern', 'junior', 'mid', 'senior', 'lead', 'manager', 'director', 'executive'],
      default: 'junior'
    },
    desiredRole: String,
    desiredSalary: {
      min: Number,
      max: Number,
      currency: {
        type: String,
        default: 'USD'
      }
    },
    remotePreference: {
      type: String,
      enum: ['onsite', 'hybrid', 'remote'],
      default: 'hybrid'
    },
    relocationWillingness: {
      type: Boolean,
      default: false
    }
  },

  // Skills and Preferences
  skills: [{
    name: {
      type: String,
      required: true
    },
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert'],
      default: 'intermediate'
    },
    yearsOfExperience: Number,
    category: {
      type: String,
      enum: ['programming', 'framework', 'database', 'cloud', 'tool', 'soft_skill', 'language'],
      default: 'programming'
    }
  }],

  languages: [{
    name: {
      type: String,
      required: true
    },
    level: {
      type: String,
      enum: ['basic', 'conversational', 'fluent', 'native'],
      default: 'conversational'
    }
  }],

  // Subscription and Billing
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'basic', 'pro', 'enterprise'],
      default: 'free'
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'cancelled', 'past_due'],
      default: 'active'
    },
    stripeCustomerId: String,
    stripeSubscriptionId: String,
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false
    }
  },

  // Preferences and Settings
  preferences: {
    emailNotifications: {
      jobMatches: { type: Boolean, default: true },
      interviewReminders: { type: Boolean, default: true },
      weeklyDigest: { type: Boolean, default: true },
      marketing: { type: Boolean, default: false }
    },
    privacy: {
      profileVisibility: {
        type: String,
        enum: ['public', 'private', 'connections'],
        default: 'public'
      },
      showEmail: { type: Boolean, default: false },
      showPhone: { type: Boolean, default: false }
    },
    aiSettings: {
      autoOptimizeResumes: { type: Boolean, default: true },
      generateCoverLetters: { type: Boolean, default: true },
      interviewFeedback: { type: Boolean, default: true }
    }
  },

  // Statistics and Analytics
  stats: {
    resumesUploaded: { type: Number, default: 0 },
    jobsApplied: { type: Number, default: 0 },
    interviewsCompleted: { type: Number, default: 0 },
    matchesGenerated: { type: Number, default: 0 },
    lastActive: Date,
    totalSessionTime: { type: Number, default: 0 }
  },

  // System Fields
  role: {
    type: String,
    enum: ['user', 'admin', 'moderator'],
    default: 'user'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: Date,
  loginCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ authProvider: 1, authProviderId: 1 });
userSchema.index({ 'subscription.plan': 1 });
userSchema.index({ 'career.seniority': 1 });
userSchema.index({ 'career.industry': 1 });
userSchema.index({ 'stats.lastActive': -1 });

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return this.name;
});

// Virtual for subscription status
userSchema.virtual('hasActiveSubscription').get(function() {
  return this.subscription.status === 'active';
});

// Virtual for profile completion percentage
userSchema.virtual('profileCompletion').get(function() {
  const fields = [
    this.name, this.email, this.profile.avatar, this.profile.phone,
    this.career.currentRole, this.career.yearsOfExperience, this.career.industry,
    this.skills.length > 0, this.languages.length > 0
  ];
  const completedFields = fields.filter(field => field && (typeof field !== 'boolean' ? true : field)).length;
  return Math.round((completedFields / fields.length) * 100);
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Instance method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Instance method to get public profile
userSchema.methods.getPublicProfile = function() {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.refreshToken;
  delete userObject.emailVerificationToken;
  delete userObject.passwordResetToken;
  return userObject;
};

// Static method to find by email
userSchema.statics.findByEmail = function(email) {
  return this.findOne({ email: email.toLowerCase() });
};

// Static method to find active users
userSchema.statics.findActive = function() {
  return this.find({ isActive: true });
};

module.exports = mongoose.model('User', userSchema);
