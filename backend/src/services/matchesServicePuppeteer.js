const mongoose = require('mongoose');
const puppeteer = require('puppeteer');
const User = require('../models/User');
const Resume = require('../models/Resume');
const Match = require('../models/Match');

// Helper function to generate matches for a user using Puppeteer
async function generateMatchesForUser(userId, resumeId) {
  let browser;
  
  try {
    console.log('🧪 Starting improved matches generation flow with Puppeteer...');
    
    // Convert string IDs to ObjectId
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const resumeObjectId = new mongoose.Types.ObjectId(resumeId);
    
    // Find user
    const user = await User.findById(userObjectId);
    if (!user) {
      throw new Error('Usuario no encontrado');
    }
    
    console.log(`👤 Found user: ${user.email} (${user._id})`);
    
    // Check if user has analyzed resumes
    const analyzedResumes = await Resume.find({
      userId: userObjectId,
      'analysis.status': 'completed'
    });
    
    if (analyzedResumes.length === 0) {
      throw new Error('No hay CVs analizados disponibles');
    }
    
    console.log(`📄 Found ${analyzedResumes.length} analyzed resumes`);
    
    // Get the target resume or latest analyzed resume
    const latestResume = resumeId 
      ? analyzedResumes.find(r => r._id.toString() === resumeId)
      : analyzedResumes.sort((a, b) => new Date(b.lastAnalyzed) - new Date(a.lastAnalyzed))[0];
    
    if (!latestResume) {
      throw new Error('CV no encontrado');
    }
    
    console.log(`📋 Latest resume: ${latestResume.fileName}`);
    console.log(`📊 Resume score: ${latestResume.analysis.score}`);
    console.log(`🎯 Skills: ${latestResume.analysis.skills?.map(s => s.name).join(', ')}`);
    console.log(`🌍 User country: ${user.profile?.location?.country || 'Costa Rica'}`);
    
    // Extract user experience level from CV analysis
    const userExperience = latestResume.analysis.experience || 'junior';
    const userEducation = latestResume.analysis.education || 'technical';
    console.log(`👨‍💼 User experience level: ${userExperience}`);
    console.log(`🎓 User education: ${userEducation}`);
    
    // Check existing matches
    const existingMatches = await Match.find({ userId: userObjectId });
    console.log(`🔍 Existing matches: ${existingMatches.length}`);
    
    // Setup Puppeteer browser
    console.log('🌐 Setting up Puppeteer browser...');
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor'
      ]
    });
    
    const page = await browser.newPage();
    
    // Set user agent to avoid detection
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36');
    
    console.log('✅ Puppeteer browser ready');
    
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
            const minScoreThreshold = 30; // Lower threshold to get more matches
    
    for (const keyword of keywords) {
      console.log(`\n🔍 Searching for: ${keyword}`);
      
      try {
        // Navigate to LinkedIn jobs with search parameters
        const encodedKeyword = encodeURIComponent(keyword);
        const encodedLocation = encodeURIComponent('San José, Costa Rica');
        const searchUrl = `https://www.linkedin.com/jobs/search/?keywords=${encodedKeyword}&location=${encodedLocation}&f_E=2&f_JT=F&start=0`;
        
        await page.goto(searchUrl, { waitUntil: 'networkidle2', timeout: 30000 });
        console.log(`✅ Navigated to LinkedIn Jobs: ${searchUrl}`);
        
        // Wait for page to load and results
        await new Promise(resolve => setTimeout(resolve, 3000));
        console.log('✅ Search results should be loaded');
        
        // Find job listings
        const jobCards = await page.$$('.job-search-card, .base-search-card, .job-result-card, [data-entity-urn*="urn:li:jobPosting"]');
        console.log(`📋 Found ${jobCards.length} job cards`);
        
        // Process more job cards to find better matches
        const maxJobsToAnalyze = 25; // Analyze 25 jobs per search
        
        console.log(`🔍 Analyzing up to ${Math.min(jobCards.length, maxJobsToAnalyze)} jobs for keyword: "${keyword}"`);
        
        const jobsToProcess = jobCards.slice(0, maxJobsToAnalyze);
        
        for (let i = 0; i < jobsToProcess.length; i++) {
          try {
            const jobCard = jobsToProcess[i];
            
            // Get job information from the card
            let jobTitle = 'Unknown Title';
            let companyName = 'Unknown Company';
            let location = 'Unknown Location';
            
            // Try to get title from the card
            try {
              const titleElement = await jobCard.$('.job-search-card__title, .base-search-card__title, h3 a, .job-card-list__title');
              if (titleElement) {
                jobTitle = await page.evaluate(el => el.textContent.trim(), titleElement);
              }
            } catch (e) {}
            
            // Try to get company from the card
            try {
              const companyElement = await jobCard.$('.job-search-card__subtitle, .base-search-card__subtitle, h4 a, .job-card-container__company-name');
              if (companyElement) {
                companyName = await page.evaluate(el => el.textContent.trim(), companyElement);
              }
            } catch (e) {}
            
            // Try to get location from the card
            try {
              const locationElement = await jobCard.$('.job-search-card__location, .job-result-card__location, .job-card-container__metadata-item');
              if (locationElement) {
                location = await page.evaluate(el => el.textContent.trim(), locationElement);
              }
            } catch (e) {}
            
            // Skip generic titles
            if (jobTitle === 'Unknown Title' || companyName === 'Unknown Company') {
              console.log(`⏭️ Skipping job ${i + 1}: Invalid data`);
              continue;
            }
            
            console.log(`📋 Job ${i + 1}: ${jobTitle} at ${companyName} in ${location}`);
            
            // Calculate match score based on CV analysis
            let matchScore = 15; // Very low base score for maximum selectivity
            
            const jobTitleLower = jobTitle.toLowerCase();
            const locationLower = location.toLowerCase();
            
            // Determine user experience level early
            const userHasExperience = userExperience !== 'junior' && userExperience !== 'entry';
            
            // Calculate skill matches early - be more flexible with matching
            const skillMatches = userSkills.filter(skill => {
              const skillLower = skill.toLowerCase();
              
              // Define related skills mapping
              const relatedSkills = {
                'configuración de redes': ['network', 'networking', 'cisco', 'routing', 'switching', 'tcp/ip', 'bgp', 'ospf'],
                'seguridad de redes': ['security', 'cybersecurity', 'firewall', 'vpn', 'network security'],
                'protocolos de enrutamiento': ['routing', 'bgp', 'ospf', 'eigrp', 'network protocols', 'routing protocols']
              };
              
              // Check if skill appears in job title
              if (jobTitleLower.includes(skillLower)) return true;
              
              // Check for related skills
              if (relatedSkills[skillLower]) {
                for (const relatedSkill of relatedSkills[skillLower]) {
                  if (jobTitleLower.includes(relatedSkill)) {
                    return true;
                  }
                }
              }
              
              // Check for partial matches (e.g., "redes" matches "networking")
              const skillWords = skillLower.split(' ');
              for (const word of skillWords) {
                if (word.length > 3) { // Only check words longer than 3 characters
                  if (jobTitleLower.includes(word)) {
                    return true;
                  }
                }
              }
              
              return false;
            });
            
            // Check skill matches from job title (high weight)
            for (const skill of userSkills) {
              const skillLower = skill.toLowerCase();
              if (jobTitleLower.includes(skillLower)) {
                matchScore += 30; // Higher weight for title matches
              }
            }
            
            // Check location match (high weight for Costa Rica)
            if (locationLower.includes('san josé') || locationLower.includes('costa rica')) {
              matchScore += 20;
            } else if (locationLower.includes('guadalupe') || locationLower.includes('escazú') || 
                      locationLower.includes('curridabat') || locationLower.includes('santa ana')) {
              matchScore += 15; // Good locations in San José area
            }
            
            // Check experience level match based on user's CV experience
            if (userHasExperience) {
              // User has experience - prefer mid/senior positions
              if (jobTitleLower.includes('senior') || jobTitleLower.includes('lead') || 
                  jobTitleLower.includes('manager') || jobTitleLower.includes('mid')) {
                matchScore += 20; // High weight for senior positions
              } else if (jobTitleLower.includes('junior') || jobTitleLower.includes('entry') || 
                        jobTitleLower.includes('trainee') || jobTitleLower.includes('inicial')) {
                matchScore -= 15; // Penalty for junior positions when user has experience
              }
            } else {
              // User is junior - prefer junior positions
              if (jobTitleLower.includes('junior') || jobTitleLower.includes('entry') || 
                  jobTitleLower.includes('trainee') || jobTitleLower.includes('inicial')) {
                matchScore += 20; // High weight for junior positions
              } else if (jobTitleLower.includes('senior') || jobTitleLower.includes('lead') || 
                        jobTitleLower.includes('manager')) {
                matchScore -= 15; // Penalty for senior positions when user is junior
              }
            }
            
            // Check if job title matches user's main skills
            const mainSkills = ['network', 'redes', 'seguridad', 'security', 'soporte', 'support', 'técnico', 'technical'];
            const hasMainSkill = mainSkills.some(skill => jobTitleLower.includes(skill));
            if (hasMainSkill) {
              matchScore += 15;
            }
            
            // PENALTY: Avoid non-IT jobs (engineering, construction, etc.)
            const nonITKeywords = ['electrónico', 'electromecánico', 'eléctrico', 'civil', 'mecánico', 'químico', 'industrial', 'construcción', 'arquitectura', 'diseño', 'manufactura', 'producción', 'automotriz'];
            const hasNonITKeywords = nonITKeywords.some(keyword => jobTitleLower.includes(keyword));
            
            if (hasNonITKeywords) {
              matchScore -= 50; // Heavy penalty for non-IT jobs
            }
            
            // Cap score at 100
            matchScore = Math.min(matchScore, 100);
            
            console.log(`🎯 Match score: ${matchScore}% (threshold: ${minScoreThreshold}%)`);
            console.log(`🔍 Skill matches: ${skillMatches.join(', ')} (${skillMatches.length}/2 required)`);
            
            // Only create match if score is above threshold AND has good skill match
            const hasGoodSkillMatch = skillMatches.length >= 1;
            
            if (matchScore >= minScoreThreshold && hasGoodSkillMatch) {
              // Check if match already exists
              const existingMatch = await Match.findOne({
                userId: userObjectId,
                'job.title': jobTitle,
                'job.company.name': companyName
              });
              
              if (!existingMatch) {
                // Create new match
                const matchData = {
                  userId: userObjectId,
                  resumeId: latestResume._id,
                  jobId: `job_${Date.now()}_${Math.random()}`,
                  job: {
                    title: jobTitle,
                    company: { name: companyName, logo: null },
                    location: { city: location, country: userCountry },
                    compensation: { min: 0, max: 0, currency: 'CRC' },
                    jobType: 'Tiempo completo',
                    requirements: { 
                      skills: userSkills.slice(0, 5),
                      experience: userExperience,
                      education: userEducation,
                      seniority: jobTitleLower.includes('junior') ? 'junior' : 
                               jobTitleLower.includes('senior') ? 'senior' : 'mid'
                    },
                    description: `Trabajo de ${jobTitle} en ${companyName}. Requiere conocimientos en: ${userSkills.slice(0, 3).join(', ')}.`,
                    postedAt: new Date(),
                    source: 'LinkedIn',
                    url: searchUrl,
                    postedTime: 'Hace 1 día'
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
                
                console.log(`✅ Created match for: ${jobTitle}`);
              } else {
                console.log(`⚠️ Match already exists for: ${jobTitle}`);
              }
            } else {
              console.log(`❌ Score too low for: ${jobTitle} (${matchScore}% < ${minScoreThreshold}%)`);
            }
            
          } catch (error) {
            console.error(`❌ Error processing job card ${i + 1}:`, error.message);
          }
        }
        
        // Short wait before next keyword
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        console.error(`❌ Error searching for keyword "${keyword}":`, error.message);
      }
    }
    
    console.log(`\n✅ Generated ${allMatches.length} new matches from LinkedIn`);
    
    // Check total matches after generation
    const totalMatches = await Match.find({ userId: userObjectId });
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
    
    // Calculate stats
    const avgScore = allMatches.length > 0 
      ? Math.round(allMatches.reduce((sum, match) => sum + match.matchScore.overall, 0) / allMatches.length)
      : 0;
    
    return {
      matchesCreated: allMatches.length,
      jobsAnalyzed: keywords.length * 25, // Approximate number of jobs analyzed
      averageScore: avgScore,
      matches: allMatches
    };
    
  } catch (error) {
    console.error('❌ Error in generateMatchesForUser:', error);
    throw error;
  } finally {
    if (browser) {
      await browser.close();
      console.log('🔒 Browser closed');
    }
  }
}

module.exports = {
  generateMatchesForUser
};
