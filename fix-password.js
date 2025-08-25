const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import User model
const User = require('./backend/src/models/User');

async function fixPassword() {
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
      name: user.name
    });

    console.log('🔑 Old password hash:', user.password);

    // Create new password hash
    const newPassword = '123123';
    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);
    
    console.log('🔑 New password hash:', newPasswordHash);

    // Update the user's password
    const result = await User.findOneAndUpdate(
      { email: 'test1@example.com' },
      { password: newPasswordHash },
      { new: true }
    );

    if (result) {
      console.log('✅ Password updated successfully!');
      
      // Verify the new password works
      const isValidPassword = await bcrypt.compare(newPassword, result.password);
      console.log('🔑 New password verification test:', isValidPassword);
      
      if (isValidPassword) {
        console.log('✅ Password verification successful!');
      } else {
        console.log('❌ Password verification failed!');
      }
    } else {
      console.log('❌ Failed to update password');
    }

  } catch (error) {
    console.error('❌ Error fixing password:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

fixPassword();


