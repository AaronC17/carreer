const mongoose = require('mongoose');
require('dotenv').config();

// Import User model
const User = require('./backend/src/models/User');

async function checkUsers() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-career-coach');
    console.log('🔌 Connected to MongoDB...');

    // Get all users
    const users = await User.find({}, { email: 1, name: 1, isActive: 1, emailVerified: 1, role: 1, createdAt: 1 });
    
    console.log('\n📋 Users in database:');
    console.log('Total users:', users.length);
    
    if (users.length === 0) {
      console.log('❌ No users found in database');
    } else {
      users.forEach((user, index) => {
        console.log(`\n${index + 1}. User Details:`);
        console.log(`   Email: ${user.email}`);
        console.log(`   Name: ${user.name}`);
        console.log(`   Role: ${user.role}`);
        console.log(`   Active: ${user.isActive}`);
        console.log(`   Email Verified: ${user.emailVerified}`);
        console.log(`   Created: ${user.createdAt}`);
      });
    }

    // Check specific user
    const testUser = await User.findOne({ email: 'test1@example.com' });
    if (testUser) {
      console.log('\n✅ User test1@example.com found:');
      console.log(`   Name: ${testUser.name}`);
      console.log(`   Active: ${testUser.isActive}`);
      console.log(`   Email Verified: ${testUser.emailVerified}`);
    } else {
      console.log('\n❌ User test1@example.com NOT found');
    }

  } catch (error) {
    console.error('❌ Error checking users:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

checkUsers();


