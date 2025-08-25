const mongoose = require('mongoose');
require('dotenv').config();

// Import User model
const User = require('./backend/src/models/User');

async function fixUser() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-career-coach');
    console.log('🔌 Connected to MongoDB...');

    // Update test1@example.com user
    const result = await User.findOneAndUpdate(
      { email: 'test1@example.com' },
      { 
        emailVerified: true,
        name: 'Test User 1' // Also fix the name
      },
      { new: true }
    );

    if (result) {
      console.log('✅ User test1@example.com updated successfully:');
      console.log(`   Email: ${result.email}`);
      console.log(`   Name: ${result.name}`);
      console.log(`   Email Verified: ${result.emailVerified}`);
      console.log(`   Active: ${result.isActive}`);
    } else {
      console.log('❌ User test1@example.com not found');
    }

    // Also update other test users that might have emailVerified: false
    const updateResult = await User.updateMany(
      { 
        email: { 
          $in: ['test@example.com', 'test1@example.com', 'test2@example.com', 'admin@example.com', 'pepe@gmail.com', 'contrerasaaron4470@gmail.com'] 
        },
        emailVerified: false 
      },
      { emailVerified: true }
    );

    console.log(`\n✅ Updated ${updateResult.modifiedCount} users to have emailVerified: true`);

  } catch (error) {
    console.error('❌ Error fixing user:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

fixUser();


