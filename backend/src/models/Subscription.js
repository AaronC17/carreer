const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  // User reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  // Plan Information
  plan: {
    name: {
      type: String,
      enum: ['free', 'basic', 'pro', 'enterprise'],
      default: 'free'
    },
    displayName: String,
    description: String,
    price: {
      amount: {
        type: Number,
        default: 0
      },
      currency: {
        type: String,
        default: 'USD'
      },
      interval: {
        type: String,
        enum: ['monthly', 'yearly', 'lifetime'],
        default: 'monthly'
      }
    },
    features: [{
      name: String,
      description: String,
      included: Boolean,
      limit: Number,
      unlimited: Boolean
    }],
    limits: {
      resumes: Number,
      coverLetters: Number,
      interviews: Number,
      jobMatches: Number,
      aiCredits: Number,
      storageGB: Number,
      teamMembers: Number,
      prioritySupport: Boolean,
      customBranding: Boolean,
      apiAccess: Boolean
    }
  },

  // Billing Information
  billing: {
    stripeCustomerId: String,
    stripeSubscriptionId: String,
    stripePriceId: String,
    status: {
      type: String,
      enum: ['active', 'canceled', 'past_due', 'unpaid', 'trialing', 'paused'],
      default: 'active'
    },
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false
    },
    canceledAt: Date,
    trialStart: Date,
    trialEnd: Date,
    isTrialActive: {
      type: Boolean,
      default: false
    },
    paymentMethod: {
      type: String,
      enum: ['card', 'bank_transfer', 'paypal', 'apple_pay', 'google_pay'],
      default: 'card'
    },
    lastPaymentDate: Date,
    nextBillingDate: Date,
    billingAddress: {
      line1: String,
      line2: String,
      city: String,
      state: String,
      postalCode: String,
      country: String
    }
  },

  // Usage Tracking
  usage: {
    resumes: {
      used: {
        type: Number,
        default: 0
      },
      limit: Number,
      resetDate: Date
    },
    coverLetters: {
      used: {
        type: Number,
        default: 0
      },
      limit: Number,
      resetDate: Date
    },
    interviews: {
      used: {
        type: Number,
        default: 0
      },
      limit: Number,
      resetDate: Date
    },
    jobMatches: {
      used: {
        type: Number,
        default: 0
      },
      limit: Number,
      resetDate: Date
    },
    aiCredits: {
      used: {
        type: Number,
        default: 0
      },
      limit: Number,
      resetDate: Date
    },
    storage: {
      used: {
        type: Number,
        default: 0
      },
      limit: Number,
      unit: {
        type: String,
        default: 'GB'
      }
    }
  },

  // Promotional Information
  promotion: {
    code: String,
    discount: {
      type: Number,
      min: 0,
      max: 100
    },
    validUntil: Date,
    usageCount: {
      type: Number,
      default: 0
    },
    maxUsage: Number
  },

  // Subscription History
  history: [{
    action: {
      type: String,
      enum: ['created', 'upgraded', 'downgraded', 'canceled', 'reactivated', 'trial_started', 'trial_ended', 'payment_failed', 'payment_succeeded']
    },
    fromPlan: String,
    toPlan: String,
    amount: Number,
    currency: String,
    date: {
      type: Date,
      default: Date.now
    },
    reason: String,
    metadata: mongoose.Schema.Types.Mixed
  }],

  // Team Information (for enterprise plans)
  team: {
    isTeamPlan: {
      type: Boolean,
      default: false
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    members: [{
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      role: {
        type: String,
        enum: ['owner', 'admin', 'member'],
        default: 'member'
      },
      joinedAt: {
        type: Date,
        default: Date.now
      },
      permissions: [String]
    }],
    maxMembers: Number
  },

  // Settings and Preferences
  settings: {
    autoRenew: {
      type: Boolean,
      default: true
    },
    emailNotifications: {
      billing: {
        type: Boolean,
        default: true
      },
      usage: {
        type: Boolean,
        default: true
      },
      updates: {
        type: Boolean,
        default: true
      }
    },
    invoiceDelivery: {
      type: String,
      enum: ['email', 'postal', 'both'],
      default: 'email'
    },
    taxExempt: {
      type: Boolean,
      default: false
    },
    taxId: String
  },

  // Analytics and Metrics
  metrics: {
    totalPaid: {
      type: Number,
      default: 0
    },
    totalInvoiced: {
      type: Number,
      default: 0
    },
    averageUsage: {
      resumes: Number,
      coverLetters: Number,
      interviews: Number,
      jobMatches: Number,
      aiCredits: Number
    },
    churnRisk: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'low'
    },
    lastActivity: Date,
    engagementScore: {
      type: Number,
      min: 0,
      max: 100
    }
  },

  // Status and Metadata
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'cancelled'],
    default: 'active'
  },
  notes: String,
  tags: [String]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
subscriptionSchema.index({ userId: 1 }, { unique: true });
subscriptionSchema.index({ 'billing.stripeCustomerId': 1 });
subscriptionSchema.index({ 'billing.stripeSubscriptionId': 1 });
subscriptionSchema.index({ 'plan.name': 1 });
subscriptionSchema.index({ 'billing.status': 1 });
subscriptionSchema.index({ 'billing.currentPeriodEnd': 1 });
subscriptionSchema.index({ status: 1 });
subscriptionSchema.index({ createdAt: -1 });

// Compound indexes
subscriptionSchema.index({ 'plan.name': 1, 'billing.status': 1 });
subscriptionSchema.index({ userId: 1, 'billing.status': 1 });
subscriptionSchema.index({ 'team.ownerId': 1, 'team.isTeamPlan': 1 });

// Virtual for is active
subscriptionSchema.virtual('isActive').get(function() {
  return this.status === 'active' && 
         this.billing.status === 'active' && 
         (!this.billing.currentPeriodEnd || this.billing.currentPeriodEnd > new Date());
});

// Virtual for is trial
subscriptionSchema.virtual('isTrial').get(function() {
  return this.billing.isTrialActive && 
         this.billing.trialEnd && 
         this.billing.trialEnd > new Date();
});

// Virtual for days until renewal
subscriptionSchema.virtual('daysUntilRenewal').get(function() {
  if (!this.billing.currentPeriodEnd) return null;
  return Math.ceil((this.billing.currentPeriodEnd - new Date()) / (1000 * 60 * 60 * 24));
});

// Virtual for usage percentage
subscriptionSchema.virtual('usagePercentage').get(function() {
  const percentages = {};
  
  if (this.usage.resumes.limit) {
    percentages.resumes = Math.round((this.usage.resumes.used / this.usage.resumes.limit) * 100);
  }
  
  if (this.usage.coverLetters.limit) {
    percentages.coverLetters = Math.round((this.usage.coverLetters.used / this.usage.coverLetters.limit) * 100);
  }
  
  if (this.usage.interviews.limit) {
    percentages.interviews = Math.round((this.usage.interviews.used / this.usage.interviews.limit) * 100);
  }
  
  if (this.usage.jobMatches.limit) {
    percentages.jobMatches = Math.round((this.usage.jobMatches.used / this.usage.jobMatches.limit) * 100);
  }
  
  if (this.usage.aiCredits.limit) {
    percentages.aiCredits = Math.round((this.usage.aiCredits.used / this.usage.aiCredits.limit) * 100);
  }
  
  if (this.usage.storage.limit) {
    percentages.storage = Math.round((this.usage.storage.used / this.usage.storage.limit) * 100);
  }
  
  return percentages;
});

// Virtual for can use feature (removed to avoid conflict with method)

// Virtual for remaining usage
subscriptionSchema.virtual('remainingUsage').get(function() {
  const remaining = {};
  
  Object.keys(this.usage).forEach(feature => {
    const limit = this.plan.limits[feature];
    const used = this.usage[feature]?.used || 0;
    
    if (limit === -1) {
      remaining[feature] = 'unlimited';
    } else if (limit) {
      remaining[feature] = Math.max(0, limit - used);
    } else {
      remaining[feature] = 0;
    }
  });
  
  return remaining;
});

// Pre-save middleware
subscriptionSchema.pre('save', function(next) {
  // Update trial status
  if (this.billing.trialEnd) {
    this.billing.isTrialActive = this.billing.trialEnd > new Date();
  }
  
  // Update next billing date
  if (this.billing.currentPeriodEnd && this.billing.status === 'active') {
    this.billing.nextBillingDate = this.billing.currentPeriodEnd;
  }
  
  next();
});

// Instance method to upgrade plan
subscriptionSchema.methods.upgradePlan = function(newPlan, options = {}) {
  const oldPlan = this.plan.name;
  
  this.plan = {
    ...this.plan,
    ...newPlan
  };
  
  if (options.stripePriceId) {
    this.billing.stripePriceId = options.stripePriceId;
  }
  
  this.history.push({
    action: 'upgraded',
    fromPlan: oldPlan,
    toPlan: newPlan.name,
    amount: newPlan.price?.amount,
    currency: newPlan.price?.currency,
    reason: options.reason,
    metadata: options.metadata
  });
  
  return this.save();
};

// Instance method to downgrade plan
subscriptionSchema.methods.downgradePlan = function(newPlan, options = {}) {
  const oldPlan = this.plan.name;
  
  this.plan = {
    ...this.plan,
    ...newPlan
  };
  
  this.history.push({
    action: 'downgraded',
    fromPlan: oldPlan,
    toPlan: newPlan.name,
    amount: newPlan.price?.amount,
    currency: newPlan.price?.currency,
    reason: options.reason,
    metadata: options.metadata
  });
  
  return this.save();
};

// Instance method to cancel subscription
subscriptionSchema.methods.cancelSubscription = function(options = {}) {
  this.billing.cancelAtPeriodEnd = true;
  this.billing.canceledAt = new Date();
  this.status = 'cancelled';
  
  this.history.push({
    action: 'canceled',
    fromPlan: this.plan.name,
    toPlan: 'none',
    reason: options.reason,
    metadata: options.metadata
  });
  
  return this.save();
};

// Instance method to reactivate subscription
subscriptionSchema.methods.reactivateSubscription = function(options = {}) {
  this.billing.cancelAtPeriodEnd = false;
  this.billing.canceledAt = null;
  this.status = 'active';
  
  this.history.push({
    action: 'reactivated',
    fromPlan: 'none',
    toPlan: this.plan.name,
    reason: options.reason,
    metadata: options.metadata
  });
  
  return this.save();
};

// Instance method to increment usage
subscriptionSchema.methods.incrementUsage = function(feature, amount = 1) {
  if (this.usage[feature]) {
    this.usage[feature].used += amount;
  }
  return this.save();
};

// Instance method to check if feature is available
subscriptionSchema.methods.canUseFeature = function(feature) {
  const featureLimit = this.plan.limits[feature];
  const currentUsage = this.usage[feature]?.used || 0;
  
  if (featureLimit === null || featureLimit === undefined) return false;
  if (featureLimit === -1) return true; // Unlimited
  return currentUsage < featureLimit;
};

// Instance method to get remaining usage for feature
subscriptionSchema.methods.getRemainingUsage = function(feature) {
  const limit = this.plan.limits[feature];
  const used = this.usage[feature]?.used || 0;
  
  if (limit === -1) return 'unlimited';
  return Math.max(0, limit - used);
};

// Instance method to add team member
subscriptionSchema.methods.addTeamMember = function(userId, role = 'member', permissions = []) {
  if (!this.team.isTeamPlan) {
    throw new Error('This is not a team plan');
  }
  
  if (this.team.members.length >= this.team.maxMembers) {
    throw new Error('Team member limit reached');
  }
  
  const existingMember = this.team.members.find(member => member.userId.toString() === userId.toString());
  if (existingMember) {
    throw new Error('User is already a team member');
  }
  
  this.team.members.push({
    userId,
    role,
    permissions,
    joinedAt: new Date()
  });
  
  return this.save();
};

// Instance method to remove team member
subscriptionSchema.methods.removeTeamMember = function(userId) {
  this.team.members = this.team.members.filter(member => 
    member.userId.toString() !== userId.toString()
  );
  
  return this.save();
};

// Static method to find active subscriptions
subscriptionSchema.statics.findActive = function() {
  return this.find({
    status: 'active',
    'billing.status': 'active',
    $or: [
      { 'billing.currentPeriodEnd': { $gt: new Date() } },
      { 'billing.currentPeriodEnd': null }
    ]
  });
};

// Static method to find expiring subscriptions
subscriptionSchema.statics.findExpiring = function(days = 7) {
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + days);
  
  return this.find({
    status: 'active',
    'billing.status': 'active',
    'billing.currentPeriodEnd': {
      $gte: new Date(),
      $lte: expiryDate
    }
  });
};

// Static method to get subscription statistics
subscriptionSchema.statics.getStats = function() {
  return this.aggregate([
    {
      $group: {
        _id: '$plan.name',
        count: { $sum: 1 },
        totalRevenue: { $sum: '$metrics.totalPaid' },
        averageUsage: {
          resumes: { $avg: '$usage.resumes.used' },
          coverLetters: { $avg: '$usage.coverLetters.used' },
          interviews: { $avg: '$usage.interviews.used' }
        }
      }
    }
  ]);
};

// Static method to find users with high usage
subscriptionSchema.statics.findHighUsage = function(threshold = 80) {
  return this.find({
    $or: [
      { 'usage.resumes.used': { $gte: { $multiply: ['$plan.limits.resumes', threshold / 100] } } },
      { 'usage.coverLetters.used': { $gte: { $multiply: ['$plan.limits.coverLetters', threshold / 100] } } },
      { 'usage.interviews.used': { $gte: { $multiply: ['$plan.limits.interviews', threshold / 100] } } }
    ]
  });
};

module.exports = mongoose.model('Subscription', subscriptionSchema);
