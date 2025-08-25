const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import User model
const User = require('./backend/src/models/User');

async function testPassword() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-career-coach');
    console.log('🔌 Connected to MongoDB...');

    // Find the user
    const user = await User.findOne({ email: 'test1@example.com' });
    
    if (!user) {
      console.log('❌ User test1@example.com not found');
      return;
    }

    console.log('✅ User found:', {
      id: user._id,
      email: user.email,
      name: user.name,
      isActive: user.isActive,
      emailVerified: user.emailVerified,
      role: user.role
    });

    console.log('🔑 Stored password hash:', user.password);

    // Test password verification
    const testPassword = '123123';
    console.log('🔑 Testing password:', testPassword);

    const isValidPassword = await bcrypt.compare(testPassword, user.password);
    console.log('🔑 Password verification result:', isValidPassword);

    if (isValidPassword) {
      console.log('✅ Password is correct!');
    } else {
      console.log('❌ Password is incorrect!');
      
      // Let's also test with a new hash to see if the issue is with the stored hash
      console.log('🔄 Testing with a fresh hash...');
      const freshHash = await bcrypt.hash(testPassword, 12);
      console.log('🔄 Fresh hash:', freshHash);
      
      const freshTest = await bcrypt.compare(testPassword, freshHash);
      console.log('🔄 Fresh hash test result:', freshTest);
    }

  } catch (error) {
    console.error('❌ Error testing password:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

testPassword();


