const mongoose = require('mongoose');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/carrer_db', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const User = require('./src/models/User');
const Resume = require('./src/models/Resume');
const Match = require('./src/models/Match');

async function checkUsersAndResumes() {
  try {
    console.log('🔍 Checking users and resumes in database...');
    
    // Check all users
    const users = await User.find({});
    console.log(`👥 Total users: ${users.length}`);
    
    if (users.length > 0) {
      console.log('\n📋 Users found:');
      users.forEach((user, index) => {
        console.log(`${index + 1}. ${user.email} (${user._id})`);
        console.log(`   Profile: ${user.profile?.firstName || 'N/A'} ${user.profile?.lastName || 'N/A'}`);
        console.log(`   Country: ${user.profile?.location?.country || 'N/A'}`);
        console.log(`   Created: ${user.createdAt}`);
        console.log('');
      });
    }
    
    // Check all resumes
    const resumes = await Resume.find({});
    console.log(`📄 Total resumes: ${resumes.length}`);
    
    if (resumes.length > 0) {
      console.log('\n📋 Resumes found:');
      resumes.forEach((resume, index) => {
        console.log(`${index + 1}. ${resume.fileName} (User: ${resume.userId})`);
        console.log(`   Analysis status: ${resume.analysis?.status || 'N/A'}`);
        console.log(`   Score: ${resume.analysis?.score || 'N/A'}`);
        console.log(`   Skills: ${resume.analysis?.skills?.map(s => s.name).join(', ') || 'N/A'}`);
        console.log(`   Created: ${resume.createdAt}`);
        console.log('');
      });
    }
    
    // Check all matches
    const matches = await Match.find({});
    console.log(`🎯 Total matches: ${matches.length}`);
    
    if (matches.length > 0) {
      console.log('\n📋 Matches found:');
      matches.slice(0, 5).forEach((match, index) => {
        console.log(`${index + 1}. ${match.job.title} at ${match.job.company.name}`);
        console.log(`   User: ${match.userId}`);
        console.log(`   Score: ${match.matchScore?.overall || 'N/A'}%`);
        console.log(`   Status: ${match.status}`);
        console.log('');
      });
    }
    
    // Check for users with analyzed resumes
    const usersWithAnalyzedResumes = await User.aggregate([
      {
        $lookup: {
          from: 'resumes',
          localField: '_id',
          foreignField: 'userId',
          as: 'resumes'
        }
      },
      {
        $match: {
          'resumes.analysis.status': 'completed'
        }
      }
    ]);
    
    console.log(`✅ Users with analyzed resumes: ${usersWithAnalyzedResumes.length}`);
    
    if (usersWithAnalyzedResumes.length > 0) {
      console.log('\n📋 Users with analyzed resumes:');
      usersWithAnalyzedResumes.forEach((user, index) => {
        console.log(`${index + 1}. ${user.email}`);
        console.log(`   Resumes: ${user.resumes.length}`);
        console.log(`   Analyzed resumes: ${user.resumes.filter(r => r.analysis?.status === 'completed').length}`);
        console.log('');
      });
    }
    
  } catch (error) {
    console.error('❌ Error checking users and resumes:', error);
  } finally {
    mongoose.connection.close();
  }
}

checkUsersAndResumes();
