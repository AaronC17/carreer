const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import User model
const User = require('./backend/src/models/User');

async function createTestUsers() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-career-coach');
    console.log('🔌 Connected to MongoDB...');

    // Test users to create
    const testUsers = [
      {
        email: 'test@example.com',
        password: '123123',
        name: 'Test User',
        role: 'user'
      },
      {
        email: 'test1@example.com',
        password: '123123',
        name: 'Test User 1',
        role: 'user'
      },
      {
        email: 'test2@example.com',
        password: '123123',
        name: 'Test User 2',
        role: 'user'
      },
      {
        email: 'admin@example.com',
        password: '123123',
        name: 'Admin User',
        role: 'admin'
      },
      {
        email: 'pepe@gmail.com',
        password: '123123',
        name: 'Pepe User',
        role: 'user'
      },
      {
        email: 'contrerasaaron4470@gmail.com',
        password: '123123',
        name: 'Aaron Contreras',
        role: 'user'
      }
    ];

    for (const userData of testUsers) {
      // Check if user already exists
      const existingUser = await User.findOne({ email: userData.email });
      
      if (existingUser) {
        console.log(`⚠️  User ${userData.email} already exists, skipping...`);
        continue;
      }

      // Hash password
      const saltRounds = 12;
      const passwordHash = await bcrypt.hash(userData.password, saltRounds);

      // Create user
      const user = new User({
        email: userData.email,
        password: passwordHash,
        name: userData.name,
        isActive: true,
        emailVerified: true,
        role: userData.role
      });

      await user.save();
      console.log(`✅ Created user: ${userData.email} (${userData.name})`);
    }

    console.log('\n🎉 All test users created successfully!');
    console.log('\n📋 Available test accounts:');
    testUsers.forEach(user => {
      console.log(`   Email: ${user.email} | Password: ${user.password} | Name: ${user.name}`);
    });

  } catch (error) {
    console.error('❌ Error creating test users:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

createTestUsers();


