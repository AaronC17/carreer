const mongoose = require('mongoose');
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
require('chromedriver'); // This automatically manages the correct ChromeDriver version
require('dotenv').config();

// Connect to MongoDB only if not already connected
if (mongoose.connection.readyState === 0) {
  mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/carrer_db', {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });
}

const User = require('./src/models/User');
const Resume = require('./src/models/Resume');
const Match = require('./src/models/Match');

// Convert the test function to be reusable
async function generateMatchesForUser(userId, resumeId) {
  let driver;
  
  try {
    console.log('🔍 [TEST-MATCHES-FLOW] generateMatchesForUser called');
    console.log('🔍 [TEST-MATCHES-FLOW] Parameters:', { userId, resumeId });
    console.log('🔍 [TEST-MATCHES-FLOW] ResumeId type:', typeof resumeId);
    console.log('🔍 [TEST-MATCHES-FLOW] ResumeId value:', resumeId);
    console.log('🔍 [TEST-MATCHES-FLOW] MongoDB connection state:', mongoose.connection.readyState);
    console.log('🧪 Testing matches generation flow with browser automation...');
    
    // Convert string IDs to ObjectId if needed
    const userObjectId = typeof userId === 'string' ? new mongoose.Types.ObjectId(userId) : userId;
    const resumeObjectId = resumeId ? (typeof resumeId === 'string' ? new mongoose.Types.ObjectId(resumeId) : resumeId) : null;
    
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
    console.log('🔍 [TEST-MATCHES-FLOW] Available resumes:');
    analyzedResumes.forEach((resume, index) => {
      console.log(`  ${index + 1}. ID: ${resume._id}, Name: ${resume.fileName}, Skills: ${resume.analysis.skills?.map(s => s.name).join(', ')}`);
    });
    
    console.log('🔍 [TEST-MATCHES-FLOW] Looking for resume with ID:', resumeId);
    console.log('🔍 [TEST-MATCHES-FLOW] Available resume IDs:', analyzedResumes.map(r => r._id.toString()));
    console.log('🔍 [TEST-MATCHES-FLOW] ResumeId to find:', resumeId);
    console.log('🔍 [TEST-MATCHES-FLOW] ResumeId type:', typeof resumeId);
    
    let latestResume;
    if (resumeId) {
      latestResume = analyzedResumes.find(r => r._id.toString() === resumeId.toString());
      console.log('🔍 [TEST-MATCHES-FLOW] Found specific resume:', latestResume ? 'YES' : 'NO');
      if (latestResume) {
        console.log('🔍 [TEST-MATCHES-FLOW] Found resume details:', {
          id: latestResume._id.toString(),
          fileName: latestResume.fileName,
          skills: latestResume.analysis.skills?.map(s => s.name)
        });
      }
    } else {
      latestResume = analyzedResumes.sort((a, b) => new Date(b.lastAnalyzed) - new Date(a.lastAnalyzed))[0];
      console.log('🔍 [TEST-MATCHES-FLOW] Using latest resume (no specific ID provided)');
    }
    
    if (!latestResume) {
      console.log('❌ [TEST-MATCHES-FLOW] Resume not found. Available IDs:', analyzedResumes.map(r => r._id.toString()));
      console.log('❌ [TEST-MATCHES-FLOW] Looking for ID:', resumeId);
      throw new Error('CV no encontrado');
    }
    
    console.log(`📋 Selected resume: ${latestResume.fileName}`);
    console.log(`📋 Resume ID: ${latestResume._id}`);
    console.log(`📋 Resume ID (string): ${latestResume._id.toString()}`);
    console.log(`📊 Resume score: ${latestResume.analysis.score}`);
    console.log(`🎯 Skills: ${latestResume.analysis.skills?.map(s => s.name).join(', ')}`);
    
    // Validate that we're using the correct resume
    if (resumeId && latestResume._id.toString() !== resumeId.toString()) {
      console.error('❌ [TEST-MATCHES-FLOW] CRITICAL ERROR: Selected resume does not match requested resumeId!');
      console.error('❌ [TEST-MATCHES-FLOW] Requested:', resumeId);
      console.error('❌ [TEST-MATCHES-FLOW] Selected:', latestResume._id.toString());
      throw new Error('CV seleccionado no coincide con el CV solicitado');
    }
    console.log(`🌍 User country: ${user.profile?.location?.country || 'Costa Rica'}`);
    
    // Extract user experience level from CV analysis
    const userExperience = latestResume.analysis.experience || 'junior';
    const userEducation = latestResume.analysis.education || 'technical';
    console.log(`👨‍💼 User experience level: ${userExperience}`);
    console.log(`🎓 User education: ${userEducation}`);
    
    // Check existing matches
    const existingMatches = await Match.find({ userId: userObjectId });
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
    
    // Setup Chrome driver
    console.log('🌐 Setting up Chrome driver...');
    const options = new chrome.Options();
    options.addArguments('--no-sandbox');
    options.addArguments('--disable-dev-shm-usage');
    options.addArguments('--disable-gpu');
    options.addArguments('--window-size=1920,1080');
    options.addArguments('--disable-blink-features=AutomationControlled');
    options.addArguments('--disable-extensions');
    options.addArguments('--disable-plugins');
    options.addArguments('--disable-web-security');
    options.addArguments('--allow-running-insecure-content');
    options.addArguments('--ignore-certificate-errors');
    options.addArguments('--ignore-ssl-errors');
    options.addArguments('--remote-debugging-port=9222');
    options.addArguments('--disable-features=VizDisplayCompositor');
    options.addArguments('--disable-ipc-flooding-protection');
    
    // Set Chrome binary path explicitly
    options.setChromeBinaryPath('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe');
    
    driver = await new Builder()
      .forBrowser('chrome')
      .setChromeOptions(options)
      .build();
    
    console.log('✅ Chrome driver ready');
    
    // Generate keywords based on user skills
    const userSkills = latestResume.analysis.skills?.map(s => s.name) || [];
    const userCountry = user.profile?.location?.country || 'Costa Rica';
    
    console.log('🔍 [TEST-MATCHES-FLOW] Generating keywords for skills:', userSkills);
    
    let keywords = [];
    
    // Add skills-based keywords
    if (userSkills.length > 0) {
      const skillKeywords = userSkills.map(skill => {
        const skillLower = skill.toLowerCase();
        let keyword;
        
        // Network/IT Infrastructure skills
        if (skillLower.includes('redes') || skillLower.includes('network')) {
          keyword = 'network engineer';
        } else if (skillLower.includes('cisco') || skillLower.includes('routing') || skillLower.includes('switching')) {
          keyword = 'network engineer';
        } else if (skillLower.includes('seguridad') || skillLower.includes('security') || skillLower.includes('cybersecurity')) {
          keyword = 'cybersecurity analyst';
        } else if (skillLower.includes('soporte') || skillLower.includes('support') || skillLower.includes('helpdesk')) {
          keyword = 'technical support';
        } else if (skillLower.includes('sistemas') || skillLower.includes('systems') || skillLower.includes('admin')) {
          keyword = 'systems administrator';
        } else if (skillLower.includes('servidor') || skillLower.includes('server')) {
          keyword = 'server administrator';
        } else if (skillLower.includes('linux') || skillLower.includes('unix')) {
          keyword = 'linux administrator';
        } else if (skillLower.includes('windows')) {
          keyword = 'windows administrator';
        } else if (skillLower.includes('firewall') || skillLower.includes('vpn')) {
          keyword = 'network security engineer';
        }
        // Programming/Development skills
        else if (skillLower.includes('programación') || skillLower.includes('programming') || skillLower.includes('desarrollo')) {
          keyword = 'software developer';
        } else if (skillLower.includes('javascript') || skillLower.includes('js')) {
          keyword = 'javascript developer';
        } else if (skillLower.includes('python')) {
          keyword = 'python developer';
        } else if (skillLower.includes('java')) {
          keyword = 'java developer';
        } else if (skillLower.includes('react') || skillLower.includes('angular') || skillLower.includes('vue')) {
          keyword = 'frontend developer';
        } else if (skillLower.includes('node') || skillLower.includes('express')) {
          keyword = 'backend developer';
        } else if (skillLower.includes('fullstack') || skillLower.includes('full stack')) {
          keyword = 'full stack developer';
        } else if (skillLower.includes('web') || skillLower.includes('html') || skillLower.includes('css')) {
          keyword = 'web developer';
        } else if (skillLower.includes('mobile') || skillLower.includes('android') || skillLower.includes('ios')) {
          keyword = 'mobile developer';
        } else if (skillLower.includes('sql') || skillLower.includes('database') || skillLower.includes('mysql')) {
          keyword = 'database developer';
        }
        // Design skills
        else if (skillLower.includes('diseño') || skillLower.includes('design')) {
          keyword = 'designer';
        } else if (skillLower.includes('ui') || skillLower.includes('ux')) {
          keyword = 'ui/ux designer';
        } else if (skillLower.includes('graphic') || skillLower.includes('gráfico')) {
          keyword = 'graphic designer';
        }
        // Data/Analytics skills
        else if (skillLower.includes('data') || skillLower.includes('analytics') || skillLower.includes('analytics')) {
          keyword = 'data analyst';
        } else if (skillLower.includes('machine learning') || skillLower.includes('ai') || skillLower.includes('artificial intelligence')) {
          keyword = 'machine learning engineer';
        }
        // DevOps/Cloud skills
        else if (skillLower.includes('devops') || skillLower.includes('ci/cd')) {
          keyword = 'devops engineer';
        } else if (skillLower.includes('aws') || skillLower.includes('azure') || skillLower.includes('cloud')) {
          keyword = 'cloud engineer';
        } else if (skillLower.includes('docker') || skillLower.includes('kubernetes')) {
          keyword = 'devops engineer';
        }
        // Default fallback
        else {
          keyword = `${skill} specialist`;
        }
        
        console.log(`  🔍 Skill: "${skill}" -> Keyword: "${keyword}"`);
        return keyword;
      });
      keywords.push(...skillKeywords);
    }
    
    // Add country-specific keywords
    if (userCountry === 'Costa Rica') {
      // Add Spanish keywords for Costa Rica
      const spanishKeywords = [
        'desarrollador junior',
        'programador junior', 
        'ingeniero junior',
        'técnico en redes',
        'soporte técnico',
        'administrador de sistemas',
        'analista de sistemas',
        'desarrollador web',
        'programador web',
        'ingeniero de redes',
        'técnico en informática',
        'soporte de TI',
        'helpdesk',
        'administrador de servidores'
      ];
      keywords.push(...spanishKeywords);
      console.log('🔍 [TEST-MATCHES-FLOW] Added Spanish keywords for Costa Rica:', spanishKeywords);
    } else {
      // Add English keywords for other countries
      const englishKeywords = [
        'junior developer',
        'entry level developer',
        'software developer',
        'network engineer',
        'technical support',
        'systems administrator',
        'IT support',
        'helpdesk technician',
        'web developer',
        'server administrator'
      ];
      keywords.push(...englishKeywords);
      console.log('🔍 [TEST-MATCHES-FLOW] Added English keywords for other countries:', englishKeywords);
    }
    
    // Remove duplicates and limit to top 5 keywords
    console.log('🔍 [TEST-MATCHES-FLOW] All keywords before deduplication:', keywords);
    keywords = [...new Set(keywords)].slice(0, 5);
    
    console.log('🔍 [TEST-MATCHES-FLOW] Final keywords generated:');
    keywords.forEach((keyword, index) => {
      console.log(`  ${index + 1}. "${keyword}"`);
    });
    console.log(`🔍 [TEST-MATCHES-FLOW] Total keywords: ${keywords.length}`);
    console.log(`📍 Location: San José`);
    console.log(`🏢 Country: ${userCountry}`);
    
    // Generate matches for each keyword
    const allMatches = [];
    // No limit per keyword - save all good matches based on CV quality
    
    for (const keyword of keywords) {
      console.log(`\n🔍 Searching for: ${keyword}`);
      
      try {
        // Navigate to LinkedIn jobs with search parameters
        const encodedKeyword = encodeURIComponent(keyword);
        const encodedLocation = encodeURIComponent('San José, Costa Rica');
        const searchUrl = `https://www.linkedin.com/jobs/search/?keywords=${encodedKeyword}&location=${encodedLocation}&f_E=2&f_JT=F&start=0`;
        await driver.get(searchUrl);
        console.log(`✅ Navigated to LinkedIn Jobs: ${searchUrl}`);
        
        // Wait for page to load and results
        await driver.sleep(3000);
        console.log('✅ Search results should be loaded');
        
        // Find job listings - try multiple selectors
        let jobCards = [];
        try {
          jobCards = await driver.findElements(By.css('.job-search-card'));
        } catch (error) {
          try {
            jobCards = await driver.findElements(By.css('.jobs-search-results__list-item'));
          } catch (error2) {
            try {
              jobCards = await driver.findElements(By.css('.job-result-card'));
            } catch (error3) {
              jobCards = await driver.findElements(By.css('[data-entity-urn*="urn:li:jobPosting"]'));
            }
          }
        }
        console.log(`📋 Found ${jobCards.length} job cards`);
        
        // Process more job cards to find better matches
        const maxJobsToAnalyze = 25; // Analyze 25 jobs per search
        const minScoreThreshold = 50; // Lower threshold to get more matches
        
        console.log(`🔍 Analyzing up to ${Math.min(jobCards.length, maxJobsToAnalyze)} jobs for keyword: "${keyword}"`);
        
        const jobsToProcess = jobCards.slice(0, maxJobsToAnalyze);
                 // No counter needed - save all good matches
        
                 for (let i = 0; i < jobsToProcess.length; i++) {
          try {
            const jobCard = jobsToProcess[i];
            
            // Get job information from the card before clicking
            let jobTitle = 'Unknown Title';
            let companyName = 'Unknown Company';
            let location = 'Unknown Location';
            
            // Try to get title from the card
            try {
              const titleElement = await jobCard.findElement(By.css('.job-search-card__title'));
              jobTitle = await titleElement.getText();
            } catch (error) {
              try {
                const titleElement = await jobCard.findElement(By.css('.job-result-card__title'));
                jobTitle = await titleElement.getText();
              } catch (error2) {
                try {
                  const titleElement = await jobCard.findElement(By.css('h3 a'));
                  jobTitle = await titleElement.getText();
                } catch (error3) {
                  try {
                    const titleElement = await jobCard.findElement(By.css('h3'));
                    jobTitle = await titleElement.getText();
                  } catch (error4) {
                    try {
                      const titleElement = await jobCard.findElement(By.css('.base-search-card__title'));
                      jobTitle = await titleElement.getText();
                    } catch (error5) {
                      // Keep default
                    }
                  }
                }
              }
            }
            
            // Try to get company from the card
            try {
              const companyElement = await jobCard.findElement(By.css('.job-search-card__subtitle'));
              companyName = await companyElement.getText();
            } catch (error) {
              try {
                const companyElement = await jobCard.findElement(By.css('.job-result-card__subtitle'));
                companyName = await companyElement.getText();
              } catch (error2) {
                try {
                  const companyElement = await jobCard.findElement(By.css('.job-search-card__company-name'));
                  companyName = await companyElement.getText();
                } catch (error3) {
                  try {
                    const companyElement = await jobCard.findElement(By.css('.base-search-card__subtitle'));
                    companyName = await companyElement.getText();
                  } catch (error4) {
                    try {
                      const companyElement = await jobCard.findElement(By.css('h4'));
                      companyName = await companyElement.getText();
                    } catch (error5) {
                      try {
                        const companyElement = await jobCard.findElement(By.css('.job-search-card-subtitle'));
                        companyName = await companyElement.getText();
                      } catch (error6) {
                        // Keep default
                      }
                    }
                  }
                }
              }
            }
            
            // Try to get location from the card
            try {
              const locationElement = await jobCard.findElement(By.css('.job-search-card__location'));
              location = await locationElement.getText();
            } catch (error) {
              try {
                const locationElement = await jobCard.findElement(By.css('.job-result-card__location'));
                location = await locationElement.getText();
              } catch (error2) {
                try {
                  const locationElement = await jobCard.findElement(By.css('.job-search-card__metadata'));
                  location = await locationElement.getText();
                } catch (error3) {
                  try {
                    const locationElement = await jobCard.findElement(By.css('.job-search-card-location'));
                    location = await locationElement.getText();
                  } catch (error4) {
                    try {
                      const locationElement = await jobCard.findElement(By.css('.artdeco-entity-lockup__caption'));
                      location = await locationElement.getText();
                    } catch (error5) {
                      try {
                        const locationElement = await jobCard.findElement(By.css('.job-search-card-metadata'));
                        location = await locationElement.getText();
                      } catch (error6) {
                        // Keep default
                      }
                    }
                  }
                }
              }
            }
            
            // Try to get posted time from the card
            let postedTime = 'Hace 1 día'; // Default value
            console.log(`🔍 [JOB ${i + 1}] Starting posted time extraction...`);
            try {
              const timeElement = await jobCard.findElement(By.css('.job-search-card__listdate'));
              postedTime = await timeElement.getText();
            } catch (error) {
              try {
                const timeElement = await jobCard.findElement(By.css('.job-result-card__listdate'));
                postedTime = await timeElement.getText();
              } catch (error2) {
                try {
                  const timeElement = await jobCard.findElement(By.css('.job-search-card__metadata time'));
                  postedTime = await timeElement.getText();
                } catch (error3) {
                  try {
                    const timeElement = await jobCard.findElement(By.css('.job-search-card__metadata'));
                    const metadataText = await timeElement.getText();
                    // Try to extract time from metadata text
                    const timeMatch = metadataText.match(/(hace\s+\d+\s+(?:días?|horas?|minutos?|semanas?|meses?)|posted\s+\d+\s+(?:days?|hours?|minutes?|weeks?|months?)\s+ago)/i);
                    if (timeMatch) {
                      postedTime = timeMatch[0];
                    }
                  } catch (error4) {
                    try {
                      const timeElement = await jobCard.findElement(By.css('.job-search-card-metadata'));
                      const metadataText = await timeElement.getText();
                      const timeMatch = metadataText.match(/(hace\s+\d+\s+(?:días?|horas?|minutos?|semanas?|meses?)|posted\s+\d+\s+(?:days?|hours?|minutes?|weeks?|months?)\s+ago)/i);
                      if (timeMatch) {
                        postedTime = timeMatch[0];
                      }
                    } catch (error5) {
                      try {
                        const timeElement = await jobCard.findElement(By.css('.job-search-card__metadata span'));
                        postedTime = await timeElement.getText();
                      } catch (error6) {
                        try {
                          const timeElement = await jobCard.findElement(By.css('.job-result-card__metadata span'));
                          postedTime = await timeElement.getText();
                        } catch (error7) {
                          try {
                            const timeElement = await jobCard.findElement(By.css('.job-search-card__metadata'));
                            const metadataText = await timeElement.getText();
                            // More comprehensive regex for time extraction
                            const timeMatch = metadataText.match(/(hace\s+\d+\s+(?:días?|horas?|minutos?|semanas?|meses?)|posted\s+\d+\s+(?:days?|hours?|minutes?|weeks?|months?)\s+ago|\d+\s+(?:días?|horas?|minutos?|semanas?|meses?)\s+hace|\d+\s+(?:days?|hours?|minutes?|weeks?|months?)\s+ago|hoy|today|ayer|yesterday|esta semana|this week|publicado\s+(?:hace\s+)?\d+\s+(?:días?|horas?|minutos?|semanas?|meses?)|posted\s+(?:hace\s+)?\d+\s+(?:days?|hours?|minutes?|weeks?|months?))/i);
                            if (timeMatch) {
                              postedTime = timeMatch[0];
                              console.log(`🔍 [JOB ${i + 1}] Found posted time from metadata: "${postedTime}"`);
                            }
                          } catch (error8) {
                            // Keep default
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
            
            console.log(`🔍 [JOB ${i + 1}] Final posted time: "${postedTime}"`);
            
            // Try to get the job URL from the card link - avoid clicking for speed
            let currentUrl = '';
            try {
              const linkElement = await jobCard.findElement(By.css('a'));
              currentUrl = await linkElement.getAttribute('href');
              
              // Validate URL - avoid data: or invalid URLs
              if (!currentUrl || currentUrl.startsWith('data:') || currentUrl.includes('undefined') || currentUrl.length < 20) {
                currentUrl = searchUrl;
                console.log(`⚠️ Invalid URL found for job ${i + 1}, using search URL`);
              }
            } catch (error) {
              currentUrl = searchUrl;
              console.log(`⚠️ Could not get URL for job card ${i + 1}, using search URL`);
            }
            
            // Extract comprehensive job data including description
            let jobDescription = '';
            let skills = [];
            let experience = '';
            let education = '';
            
            // First, try to get basic info from title and company
            const titleAndCompany = `${jobTitle} ${companyName}`.toLowerCase();
            const commonSkills = [
              'javascript', 'python', 'java', 'react', 'nodejs', 'sql', 'mysql', 'postgresql',
              'mongodb', 'html', 'css', 'git', 'docker', 'kubernetes', 'aws', 'azure',
              'network', 'networking', 'cisco', 'linux', 'windows', 'server', 'firewall',
              'security', 'cybersecurity', 'tcp/ip', 'bgp', 'ospf', 'vpn', 'routing',
              'switching', 'troubleshooting', 'support', 'helpdesk', 'technical support',
              'soporte', 'técnico', 'redes', 'seguridad', 'desarrollo', 'programación',
              'frontend', 'backend', 'fullstack', 'web', 'mobile', 'api', 'rest', 'json'
            ];
            
            skills = commonSkills.filter(skill => 
              titleAndCompany.includes(skill.toLowerCase())
            );
            
            // Basic education and experience inference from job title
            if (titleAndCompany.includes('junior') || titleAndCompany.includes('trainee') || titleAndCompany.includes('inicial')) {
              education = 'Técnico / Technical degree';
              experience = '0-2 años de experiencia';
            } else if (titleAndCompany.includes('senior') || titleAndCompany.includes('lead') || titleAndCompany.includes('manager')) {
              education = 'Licenciatura / Bachelor\'s degree';
              experience = '3+ años de experiencia';
            } else if (titleAndCompany.includes('mid') || titleAndCompany.includes('intermediate')) {
              education = 'Licenciatura / Bachelor\'s degree';
              experience = '2-3 años de experiencia';
            }
            
            // Create a basic description from available info
            if (jobTitle !== 'Unknown Title' && companyName !== 'Unknown Company') {
              jobDescription = `Puesto: ${jobTitle}\nEmpresa: ${companyName}\nUbicación: ${location}\n\nDescripción básica extraída del título y empresa.`;
            }
            
            // Now try to get full job details by clicking (for jobs with valid titles)
            if (currentUrl && !currentUrl.includes('search') && jobTitle !== 'Unknown Title' && companyName !== 'Unknown Company') {
              try {
                // Wait for any modals to disappear
                await driver.sleep(1000);
                
                // Try to close any modal that might be blocking
                try {
                  const modalCloseButton = await driver.findElement(By.css('[aria-label="Dismiss"]'));
                  await modalCloseButton.click();
                  console.log(`🔒 Closed modal for job ${i + 1}`);
                  await driver.sleep(1000);
                } catch (modalError) {
                  // No modal to close
                }
                
                // Try to close any overlay that might be blocking
                try {
                  const overlay = await driver.findElement(By.css('.modal__overlay--visible'));
                  if (overlay) {
                    await driver.executeScript("arguments[0].style.display = 'none';", overlay);
                    console.log(`🔒 Hidden overlay for job ${i + 1}`);
                    await driver.sleep(500);
                  }
                } catch (overlayError) {
                  // No overlay to close
                }
                
                // Click on the job card to get details using JavaScript to avoid click intercepted
                await driver.executeScript("arguments[0].click();", jobCard);
                 console.log(`🖱️ Clicked on job card ${i + 1} for details`);
                 await driver.sleep(2000);
                
                // Try to find and click "Show more" button
                try {
                  const showMoreButton = await driver.findElement(By.css('[aria-label="Show more"]'));
                                     await showMoreButton.click();
                   console.log(`📄 Clicked "Show more" for job ${i + 1}`);
                   await driver.sleep(1000);
                 } catch (showMoreError) {
                   try {
                     const showMoreButton = await driver.findElement(By.css('button[data-tracking-control-name="public_jobs_show-more"]'));
                     await showMoreButton.click();
                     console.log(`📄 Clicked "Show more" for job ${i + 1}`);
                     await driver.sleep(1000);
                   } catch (showMoreError2) {
                     try {
                       const showMoreButton = await driver.findElement(By.css('.show-more-less-html__button'));
                       await showMoreButton.click();
                       console.log(`📄 Clicked "Show more" for job ${i + 1}`);
                       await driver.sleep(1000);
                     } catch (showMoreError3) {
                       console.log(`⚠️ Could not find "Show more" button for job ${i + 1}`);
                     }
                   }
                 }
                
                // Try to get job description
                try {
                  const descriptionElement = await driver.findElement(By.css('.show-more-less-html__markup'));
                  jobDescription = await descriptionElement.getText();
                } catch (descError) {
                  try {
                    const descriptionElement = await driver.findElement(By.css('.jobs-description-content__text'));
                    jobDescription = await descriptionElement.getText();
                  } catch (descError2) {
                    try {
                      const descriptionElement = await driver.findElement(By.css('.job-view-layout .description'));
                      jobDescription = await descriptionElement.getText();
                    } catch (descError3) {
                      console.log(`⚠️ Could not get job description for job ${i + 1}`);
                    }
                  }
                }
                
                // Extract additional skills, experience, and education from description
                if (jobDescription && jobDescription.length > 0) {
                  const descriptionLower = jobDescription.toLowerCase();
                  
                  // Extract additional skills from description
                  const additionalSkills = commonSkills.filter(skill => 
                    descriptionLower.includes(skill.toLowerCase()) && !skills.includes(skill)
                  );
                  skills = [...skills, ...additionalSkills];
                  
                  // Extract experience requirements - more comprehensive patterns
                  const experiencePatterns = [
                    // Patterns that capture years
                    /(\d+)\s*(?:años?|years?)\s*(?:de\s*)?(?:experiencia|experience)/gi,
                    /(?:experiencia|experience)\s*(?:de\s*)?(\d+)\s*(?:años?|years?)/gi,
                    /(\d+)\s*\+\s*(?:años?|years?)\s*(?:de\s*)?(?:experiencia|experience)/gi,
                    /(?:mínimo|minimum)\s*(\d+)\s*(?:años?|years?)/gi,
                    /(?:al menos|at least)\s*(\d+)\s*(?:años?|years?)/gi,
                    /(?:entre|between)\s*(\d+)\s*(?:y|and)\s*(\d+)\s*(?:años?|years?)/gi,
                    // Patterns for experience levels
                    /(?:junior|entry level|sin experiencia|no experience|trainee|inicial)/gi,
                    /(?:senior|lead|manager|supervisor|experto|expert)/gi,
                    /(?:mid level|intermediate|intermedio|medio)/gi
                  ];
                  
                  let experienceFound = false;
                  
                  for (const pattern of experiencePatterns) {
                    const match = jobDescription.match(pattern);
                    if (match && match.length > 0) {
                      if (pattern.source.includes('junior') || pattern.source.includes('entry level') || pattern.source.includes('sin experiencia') || pattern.source.includes('trainee') || pattern.source.includes('inicial')) {
                        experience = '0-2 años de experiencia';
                        experienceFound = true;
                        break;
                      } else if (pattern.source.includes('senior') || pattern.source.includes('lead') || pattern.source.includes('manager') || pattern.source.includes('experto') || pattern.source.includes('expert')) {
                        experience = '3+ años de experiencia';
                        experienceFound = true;
                        break;
                      } else if (pattern.source.includes('mid level') || pattern.source.includes('intermediate') || pattern.source.includes('intermedio') || pattern.source.includes('medio')) {
                        experience = '2-3 años de experiencia';
                        experienceFound = true;
                        break;
                      } else if (match[0] && match[1]) {
                        // Extract the number of years
                        const years = parseInt(match[1]);
                        if (years <= 1) {
                          experience = '0-2 años de experiencia';
                        } else if (years <= 3) {
                          experience = '2-3 años de experiencia';
                        } else {
                          experience = '3+ años de experiencia';
                        }
                        experienceFound = true;
                        break;
                      } else if (match[0]) {
                        experience = match[0];
                        experienceFound = true;
                        break;
                      }
                    }
                  }
                  
                  // If no specific experience found, try to extract any mention of years
                  if (!experienceFound) {
                    const yearPatterns = [
                      /(\d+)\s*(?:años?|years?)/gi,
                      /(?:años?|years?)\s*(\d+)/gi
                    ];
                    
                    for (const pattern of yearPatterns) {
                      const match = jobDescription.match(pattern);
                      if (match && match[1]) {
                        const years = parseInt(match[1]);
                        if (years <= 1) {
                          experience = '0-2 años de experiencia';
                        } else if (years <= 3) {
                          experience = '2-3 años de experiencia';
                        } else {
                          experience = '3+ años de experiencia';
                        }
                        experienceFound = true;
                        break;
                      }
                    }
                  }
                  
                  // If no experience found, try to infer from job title
                  if (!experience || experience === '') {
                    const titleLower = jobTitle.toLowerCase();
                    if (titleLower.includes('junior') || titleLower.includes('entry') || titleLower.includes('trainee') || titleLower.includes('inicial')) {
                      experience = '0-2 años de experiencia';
                    } else if (titleLower.includes('senior') || titleLower.includes('lead') || titleLower.includes('manager')) {
                      experience = '3+ años de experiencia';
                    } else if (titleLower.includes('mid') || titleLower.includes('intermediate')) {
                      experience = '2-3 años de experiencia';
                    } else {
                      experience = '1-3 años de experiencia'; // Default reasonable experience
                    }
                  }
                  
                  // Extract education requirements from description - more comprehensive
                  const educationPatterns = [
                    { pattern: /(?:licenciatura|bachelor|universidad|university)/gi, value: 'Licenciatura / Bachelor\'s degree' },
                    { pattern: /(?:técnico|technical|diploma)/gi, value: 'Técnico / Technical degree' },
                    { pattern: /(?:maestría|master|postgrado|graduate)/gi, value: 'Maestría / Master\'s degree' },
                    { pattern: /(?:doctorado|phd|doctorate)/gi, value: 'Doctorado / PhD' },
                    { pattern: /(?:bachillerato|high school|secundaria)/gi, value: 'Bachillerato / High School' }
                  ];
                  
                  for (const eduPattern of educationPatterns) {
                    if (descriptionLower.match(eduPattern.pattern)) {
                      education = eduPattern.value;
                      break;
                    }
                  }
                  
                  // If no education found, try to infer from job title
                  if (!education || education === '') {
                    const titleLower = jobTitle.toLowerCase();
                    if (titleLower.includes('junior') || titleLower.includes('entry') || titleLower.includes('trainee')) {
                      education = 'Técnico / Technical degree';
                    } else if (titleLower.includes('senior') || titleLower.includes('lead') || titleLower.includes('manager')) {
                      education = 'Licenciatura / Bachelor\'s degree';
                    } else {
                      education = 'Licenciatura / Bachelor\'s degree'; // Default reasonable education
                    }
                  }
                  
                                     console.log(`📋 Extracted ${skills.length} skills, experience: "${experience}", education: "${education}"`);
                   console.log(`📄 Description length: ${jobDescription.length} characters`);
                   console.log(`🔍 Experience extraction details: experienceFound=${experienceFound}, experience="${experience}"`);
                }
                
                                 // Go back to search results
                 await driver.navigate().back();
                 await driver.sleep(1000);
                
              } catch (detailsError) {
                console.log(`⚠️ Error getting job details for job ${i + 1}:`, detailsError.message);
                                 // Try to go back to search results
                 try {
                   await driver.navigate().back();
                   await driver.sleep(1000);
                 } catch (backError) {
                   console.log('⚠️ Error going back to search results');
                 }
              }
            } else {
              console.log(`⚡ Quick extraction: ${skills.length} skills identified from title/company (no details extraction)`);
            }
            
            console.log(`📋 Job ${i + 1}: ${jobTitle} at ${companyName} in ${location}`);
            
                         // Calculate match score based on CV analysis
             let matchScore = 15; // Very low base score for maximum selectivity
             
             const jobTitleLower = jobTitle.toLowerCase();
             const locationLower = location.toLowerCase();
             const jobDescriptionLower = jobDescription.toLowerCase();
             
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
               
               // Check if skill appears in extracted skills
               if (skills && skills.some(jobSkill => jobSkill.toLowerCase().includes(skillLower))) return true;
               
               // Check if skill appears in job description
               if (jobDescriptionLower && jobDescriptionLower.includes(skillLower)) return true;
               
               // Check for related skills
               if (relatedSkills[skillLower]) {
                 for (const relatedSkill of relatedSkills[skillLower]) {
                   if (jobTitleLower.includes(relatedSkill) || 
                       (skills && skills.some(jobSkill => jobSkill.toLowerCase().includes(relatedSkill))) ||
                       (jobDescriptionLower && jobDescriptionLower.includes(relatedSkill))) {
                     return true;
                   }
                 }
               }
               
               // Check for partial matches (e.g., "redes" matches "networking")
               const skillWords = skillLower.split(' ');
               for (const word of skillWords) {
                 if (word.length > 3) { // Only check words longer than 3 characters
                   if (jobTitleLower.includes(word) || 
                       (skills && skills.some(jobSkill => jobSkill.toLowerCase().includes(word))) ||
                       (jobDescriptionLower && jobDescriptionLower.includes(word))) {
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
            
            // Check skill matches from extracted skills (medium weight)
            if (skills && skills.length > 0) {
              for (const skill of userSkills) {
                const skillLower = skill.toLowerCase();
                if (skills.some(jobSkill => jobSkill.toLowerCase().includes(skillLower))) {
                  matchScore += 25; // Higher weight for skill matches
                }
              }
            }
            
            // Check skill matches in job description (CRITICAL - must have some match)
            let hasDescriptionMatch = false;
            let hasTechKeywords = false;
            
            if (jobDescription && jobDescription.length > 0) {
              for (const skill of userSkills) {
                const skillLower = skill.toLowerCase();
                if (jobDescriptionLower.includes(skillLower)) {
                  matchScore += 20; // Higher weight for description matches
                  hasDescriptionMatch = true;
                }
              }
              
              // Check for IT/tech related keywords in description
              const techKeywords = ['computadora', 'software', 'hardware', 'sistema', 'red', 'network', 'internet', 'web', 'programa', 'aplicación', 'servidor', 'base de datos', 'ti', 'tecnología', 'informática', 'desarrollo', 'programación', 'soporte técnico', 'helpdesk', 'it support', 'technical support'];
              hasTechKeywords = techKeywords.some(keyword => jobDescriptionLower.includes(keyword));
              
              if (hasTechKeywords) {
                matchScore += 15;
                hasDescriptionMatch = true;
              }
            }
            
                         // PENALTY: If no description match found, heavily penalize
             if (!hasDescriptionMatch && jobDescription && jobDescription.length > 100) {
               matchScore -= 40; // Heavy penalty for no relevant skills in description
             }
             
             // Check if job experience requirements match user's experience level
             if (jobDescription && jobDescription.length > 0) {
               const descriptionLower = jobDescription.toLowerCase();
               
               // Check for experience requirements in job description
               const experienceKeywords = {
                 junior: ['sin experiencia', 'sin experiencia previa', 'entry level', 'junior', 'trainee', 'inicial', '0 años', 'primer trabajo'],
                 mid: ['1-3 años', '2-3 años', '1-2 años', 'intermedio', 'mid level', 'algunos años'],
                 senior: ['3+ años', '5+ años', 'senior', 'experiencia avanzada', 'lead', 'manager', 'supervisor']
               };
               
               let jobRequiresExperience = 'junior'; // Default
               
               // Determine what experience level the job requires
               if (experienceKeywords.senior.some(keyword => descriptionLower.includes(keyword))) {
                 jobRequiresExperience = 'senior';
               } else if (experienceKeywords.mid.some(keyword => descriptionLower.includes(keyword))) {
                 jobRequiresExperience = 'mid';
               } else if (experienceKeywords.junior.some(keyword => descriptionLower.includes(keyword))) {
                 jobRequiresExperience = 'junior';
               }
               
               // Score based on experience match
               if (userHasExperience && jobRequiresExperience === 'senior') {
                 matchScore += 15; // Perfect match for experienced user
               } else if (userHasExperience && jobRequiresExperience === 'mid') {
                 matchScore += 10; // Good match for experienced user
               } else if (!userHasExperience && jobRequiresExperience === 'junior') {
                 matchScore += 15; // Perfect match for junior user
               } else if (!userHasExperience && jobRequiresExperience === 'mid') {
                 matchScore += 5; // Acceptable match for junior user
               } else if (userHasExperience && jobRequiresExperience === 'junior') {
                 matchScore -= 10; // Overqualified penalty
               } else if (!userHasExperience && jobRequiresExperience === 'senior') {
                 matchScore -= 20; // Underqualified penalty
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
            const nonITKeywords = ['electrónico', 'electromecánico', 'eléctrico', 'civil', 'mecánico', 'químico', 'industrial', 'construcción', 'arquitectura', 'diseño', 'manufactura', 'producción', 'automotriz', 'automotriz', 'automotriz'];
            const hasNonITKeywords = nonITKeywords.some(keyword => 
              jobTitleLower.includes(keyword) || jobDescriptionLower.includes(keyword)
            );
            
            if (hasNonITKeywords) {
              matchScore -= 50; // Heavy penalty for non-IT jobs
            }
            
            // Bonus for having complete job information
            if (jobDescription && jobDescription.length > 200) {
              matchScore += 5;
            }
            if (skills && skills.length > 0) {
              matchScore += 5;
            }
            
            // Cap score at 100
            matchScore = Math.min(matchScore, 100);
            
                         console.log(`🎯 Match score: ${matchScore}% (threshold: ${minScoreThreshold}%)`);
             console.log(`🔍 Skill matches: ${skillMatches.join(', ')} (${skillMatches.length}/2 required)`);
            
                         // Only create match if score is above threshold AND has IT relevance
             const hasITRelevance = hasDescriptionMatch || hasTechKeywords || hasMainSkill;
             
             // Additional validation: Must have at least 2 skill matches for high-quality matches
             const hasGoodSkillMatch = skillMatches.length >= 2;
            
                         if (matchScore >= minScoreThreshold && hasITRelevance && hasGoodSkillMatch) {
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
                      skills: skills,
                      experience: experience,
                      education: education,
                      seniority: jobTitleLower.includes('junior') ? 'junior' : 
                               jobTitleLower.includes('senior') ? 'senior' : 'mid'
                    },
                    description: jobDescription,
                    postedAt: new Date(),
                    source: 'LinkedIn',
                    url: currentUrl,
                    postedTime: postedTime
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
         await driver.sleep(500);
        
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
    if (driver) {
      await driver.quit();
      console.log('🔒 Browser closed');
    }
  }
}

// Keep the original test function for backward compatibility
async function testMatchesFlow() {
  try {
    console.log('🧪 Testing matches generation flow with browser automation...');
    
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
    
    // Extract user experience level from CV analysis
    const userExperience = latestResume.analysis.experience || 'junior';
    const userEducation = latestResume.analysis.education || 'technical';
    console.log(`👨‍💼 User experience level: ${userExperience}`);
    console.log(`🎓 User education: ${userEducation}`);
    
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
    
    // Call the reusable function
    const result = await generateMatchesForUser(user._id, latestResume._id);
    
    console.log('\n📊 Final Results:');
    console.log(`✅ Matches created: ${result.matchesCreated}`);
    console.log(`📋 Jobs analyzed: ${result.jobsAnalyzed}`);
    console.log(`🎯 Average score: ${result.averageScore}%`);
    
  } catch (error) {
    console.error('❌ Error testing matches generation:', error);
  } finally {
    mongoose.connection.close();
  }
}

// Export both functions
module.exports = {
  generateMatchesForUser,
  testMatchesFlow
};

// Run the test if this file is executed directly
if (require.main === module) {
  testMatchesFlow();
}
