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

// Import the job scraper
const jobScraper = require('./src/services/jobScraper');

async function testMatchesWithScraper() {
  try {
    console.log('🧪 Testing matches generation with job scraper...');
    
    // Find a specific user with analyzed resumes
    const user = await User.findOne({
      email: 'contrerasaaron121212@gmail.com'
    });
    
    if (!user) {
      console.log('❌ User not found');
      return;
    }
    
    console.log(`👤 Found user: ${user.email} (${user._id})`);
    
    // Check if user has analyzed resumes
    const analyzedResumes = await Resume.find({
      userId: user._id,
      'analysis.status': 'completed'
    });
    
    if (analyzedResumes.length === 0) {
      console.log('❌ No analyzed resumes found for user');
      return;
    }
    
    console.log(`📄 Found ${analyzedResumes.length} analyzed resumes`);
    
    // Get the latest analyzed resume
    const latestResume = analyzedResumes.sort((a, b) => 
      new Date(b.lastAnalyzed) - new Date(a.lastAnalyzed)
    )[0];
    
    console.log(`📋 Latest resume: ${latestResume.fileName}`);
    console.log(`📊 Resume score: ${latestResume.analysis.score}`);
    console.log(`🎯 Skills: ${latestResume.analysis.skills?.map(s => s.name).join(', ')}`);
    console.log(`🌍 User country: ${user.profile?.location?.country || 'Costa Rica'}`);
    
    // Check existing matches
    const existingMatches = await Match.find({ userId: user._id });
    console.log(`🔍 Existing matches: ${existingMatches.length}`);
    
    if (existingMatches.length > 0) {
      console.log('\n📋 Existing matches:');
      existingMatches.forEach((match, index) => {
        console.log(`${index + 1}. ${match.job.title} at ${match.job.company.name}`);
        console.log(`   Location: ${match.job.location.city}, ${match.job.location.country}`);
        console.log(`   Score: ${match.matchScore.overall}%`);
        console.log(`   Status: ${match.status}`);
        console.log('');
      });
    }
    
    // Generate keywords based on user skills
    const userSkills = latestResume.analysis.skills?.map(s => s.name) || [];
    const userCountry = user.profile?.location?.country || 'Costa Rica';
    
    let keywords = [];
    
    // Add skills-based keywords
    if (userSkills.length > 0) {
      const skillKeywords = userSkills.map(skill => {
        const skillLower = skill.toLowerCase();
        if (skillLower.includes('redes') || skillLower.includes('network')) {
          return 'network engineer';
        } else if (skillLower.includes('programación') || skillLower.includes('programming')) {
          return 'software developer';
        } else if (skillLower.includes('diseño') || skillLower.includes('design')) {
          return 'designer';
        } else {
          return `${skill} developer`;
        }
      });
      keywords.push(...skillKeywords);
    }
    
    // Add country-specific keywords
    if (userCountry === 'Costa Rica') {
      keywords.push('desarrollador junior', 'programador junior', 'ingeniero junior', 'network engineer');
    } else {
      keywords.push('junior developer', 'entry level developer', 'software developer');
    }
    
    // Remove duplicates and limit to top 5 keywords
    keywords = [...new Set(keywords)].slice(0, 5);
    
    console.log(`🔍 Using keywords: ${keywords.join(', ')}`);
    console.log(`📍 Location: San José`);
    console.log(`🏢 Country: ${userCountry}`);
    
    // Generate matches for each keyword
    const allMatches = [];
    
    for (const keyword of keywords) {
      console.log(`\n🔍 Searching for: ${keyword}`);
      
      try {
        // Use the job scraper to get jobs
        const scrapedJobs = await jobScraper.scrapeJobs(
          [keyword],
          'San José',
          5, // Get 5 jobs per keyword
          'fulltime',
          'junior',
          userCountry
        );
        
        console.log(`📋 Found ${scrapedJobs.length} jobs for keyword: ${keyword}`);
        
        // Process each job
        for (let i = 0; i < scrapedJobs.length; i++) {
          try {
            const job = scrapedJobs[i];
            
            console.log(`📋 Job ${i + 1}: ${job.title} at ${job.company} in ${job.location}`);
            
            // Calculate match score based on skills
            let matchScore = 50; // Base score
            
            const jobTitleLower = (job.title || '').toLowerCase();
            const locationLower = (job.location || '').toLowerCase();
            
            // Check skill matches
            for (const skill of userSkills) {
              const skillLower = skill.toLowerCase();
              if (jobTitleLower.includes(skillLower)) {
                matchScore += 20;
              }
            }
            
            // Check location match
            if (locationLower.includes('san josé') || locationLower.includes('costa rica')) {
              matchScore += 15;
            }
            
            // Check experience level
            if (jobTitleLower.includes('junior') || jobTitleLower.includes('entry')) {
              matchScore += 10;
            }
            
            // Cap score at 100
            matchScore = Math.min(matchScore, 100);
            
            console.log(`🎯 Match score: ${matchScore}%`);
            
            // Only create match if score is above 40%
            if (matchScore >= 40) {
              // Check if match already exists
              const existingMatch = await Match.findOne({
                userId: user._id,
                'job.title': job.title,
                'job.company.name': job.company
              });
              
              if (!existingMatch) {
                // Create new match
                const matchData = {
                  userId: user._id,
                  resumeId: latestResume._id,
                  jobId: `job_${Date.now()}_${Math.random()}`,
                  job: {
                    title: job.title || 'Trabajo sin título',
                    company: { name: job.company || 'Empresa no especificada', logo: null },
                    location: { city: job.location || 'Ubicación no especificada', country: userCountry },
                    compensation: job.salary || { min: 0, max: 0, currency: 'CRC' },
                    jobType: job.jobType || 'Tiempo completo',
                    requirements: job.requirements || { skills: [], experience: '', education: '', seniority: 'junior' },
                    description: job.description || '',
                    postedAt: new Date(),
                    source: job.source || 'LinkedIn',
                    url: job.url || '',
                    postedTime: job.postedTime || 'Hace 1 día'
                  },
                  matchScore: {
                    overall: matchScore,
                    skills: Math.round(matchScore * 0.6),
                    experience: Math.round(matchScore * 0.2),
                    education: 70,
                    location: Math.round(matchScore * 0.2)
                  },
                  status: 'pending',
                  createdAt: new Date(),
                  lastUpdated: new Date()
                };
                
                const newMatch = new Match(matchData);
                const savedMatch = await newMatch.save();
                allMatches.push(savedMatch);
                
                console.log(`✅ Created match for: ${job.title}`);
              } else {
                console.log(`⚠️ Match already exists for: ${job.title}`);
              }
            } else {
              console.log(`❌ Score too low for: ${job.title}`);
            }
            
          } catch (error) {
            console.error(`❌ Error processing job ${i + 1}:`, error.message);
          }
        }
        
        // Wait before next keyword
        await new Promise(resolve => setTimeout(resolve, 2000));
        
      } catch (error) {
        console.error(`❌ Error searching for keyword "${keyword}":`, error.message);
      }
    }
    
    console.log(`\n✅ Generated ${allMatches.length} new matches from job scraper`);
    
    // Check total matches after generation
    const totalMatches = await Match.find({ userId: user._id });
    console.log(`🎯 Total matches after generation: ${totalMatches.length}`);
    
    if (allMatches.length > 0) {
      console.log('\n📋 New matches created:');
      allMatches.forEach((match, index) => {
        console.log(`${index + 1}. ${match.job.title} at ${match.job.company.name}`);
        console.log(`   Location: ${match.job.location.city}, ${match.job.location.country}`);
        console.log(`   Score: ${match.matchScore.overall}%`);
        console.log(`   Status: ${match.status}`);
        console.log('');
      });
    }
    
  } catch (error) {
    console.error('❌ Error testing matches generation:', error);
  } finally {
    mongoose.connection.close();
  }
}

testMatchesWithScraper();
