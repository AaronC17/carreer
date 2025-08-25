const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const User = require('./src/models/User');
const Resume = require('./src/models/Resume');
const Match = require('./src/models/Match');

async function debugMatches() {
  try {
    console.log('🔍 Debugging matches system...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-career-coach');
    console.log('✅ Connected to MongoDB');
    
    // Get all users
    const users = await User.find({});
    console.log(`👥 Found ${users.length} users`);
    
    for (const user of users) {
      console.log(`\n🔍 Checking user: ${user.name} (${user.email})`);
      
      // Get user's resumes
      const resumes = await Resume.find({ userId: user._id });
      console.log(`📄 User has ${resumes.length} resumes`);
      
      // Check analyzed resumes
      const analyzedResumes = resumes.filter(r => r.analysis && r.analysis.status === 'completed');
      console.log(`✅ ${analyzedResumes.length} resumes analyzed`);
      
      if (analyzedResumes.length > 0) {
        const latestResume = analyzedResumes.sort((a, b) => new Date(b.lastAnalyzed) - new Date(a.lastAnalyzed))[0];
        console.log(`📋 Latest analyzed resume: ${latestResume.originalName}`);
        console.log(`🎯 Analysis score: ${latestResume.analysis.score}`);
        console.log(`🛠️ Skills found: ${latestResume.analysis.skills?.length || 0}`);
      }
      
      // Get user's matches
      const matches = await Match.find({ userId: user._id });
      console.log(`🎯 User has ${matches.length} matches`);
      
      if (matches.length > 0) {
        const recentMatches = matches.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 3);
        console.log('📊 Recent matches:');
        recentMatches.forEach((match, index) => {
          console.log(`  ${index + 1}. ${match.job.title} at ${match.job.company.name} (Score: ${match.matchScore?.overall || 'N/A'})`);
        });
      } else {
        console.log('❌ No matches found - this might be the issue!');
      }
    }
    
    // Check if there are any matches in the entire database
    const allMatches = await Match.find({});
    console.log(`\n📊 Total matches in database: ${allMatches.length}`);
    
    if (allMatches.length === 0) {
      console.log('❌ No matches found in entire database!');
      console.log('🔍 This suggests the match generation is not working properly.');
    }
    
  } catch (error) {
    console.error('❌ Debug error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

debugMatches();


