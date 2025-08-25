const mongoose = require('mongoose');
const User = require('../models/User');
const Resume = require('../models/Resume');
const Match = require('../models/Match');
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

// Helper function to generate matches for a user using the improved LinkedIn scraping flow
async function generateMatchesForUser(userId, resumeId) {
  let driver;
  
  try {
    console.log('🧪 Starting improved matches generation flow with browser automation...');
    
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
    options.addArguments('--ignore-certificate-errors-spki-list');
    options.addArguments('--remote-debugging-port=9222');
    options.addArguments('--disable-blink-features');
    options.addArguments('--disable-features=VizDisplayCompositor');
    options.addArguments('--disable-ipc-flooding-protection');
    // Run in headless mode for production
    options.addArguments('--headless');
    
    // Set Chrome binary path explicitly for Windows
    try {
      options.setChromeBinaryPath('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe');
    } catch (error) {
      console.log('⚠️ Could not set Chrome binary path, using default');
    }
    
    // Add experimental options to ignore version checks
    options.addArguments('--disable-blink-features=AutomationControlled');
    options.addArguments('--disable-web-security');
    options.addArguments('--allow-running-insecure-content');
    options.addArguments('--ignore-certificate-errors');
    options.addArguments('--ignore-ssl-errors');
    options.addArguments('--ignore-certificate-errors-spki-list');
    options.addArguments('--remote-debugging-port=9222');
    options.addArguments('--disable-blink-features');
    options.addArguments('--disable-features=VizDisplayCompositor');
    options.addArguments('--disable-ipc-flooding-protection');
    
    // Add version ignore flags
    options.addArguments('--disable-blink-features=AutomationControlled');
    options.addArguments('--disable-web-security');
    options.addArguments('--allow-running-insecure-content');
    options.addArguments('--ignore-certificate-errors');
    options.addArguments('--ignore-ssl-errors');
    options.addArguments('--ignore-certificate-errors-spki-list');
    options.addArguments('--remote-debugging-port=9222');
    options.addArguments('--disable-blink-features');
    options.addArguments('--disable-features=VizDisplayCompositor');
    options.addArguments('--disable-ipc-flooding-protection');
    
    // Add version ignore flags
    options.addArguments('--disable-blink-features=AutomationControlled');
    options.addArguments('--disable-web-security');
    options.addArguments('--allow-running-insecure-content');
    options.addArguments('--ignore-certificate-errors');
    options.addArguments('--ignore-ssl-errors');
    options.addArguments('--ignore-certificate-errors-spki-list');
    options.addArguments('--remote-debugging-port=9222');
    options.addArguments('--disable-blink-features');
    options.addArguments('--disable-features=VizDisplayCompositor');
    options.addArguments('--disable-ipc-flooding-protection');
    
    // Add version ignore flags
    options.addArguments('--disable-blink-features=AutomationControlled');
    options.addArguments('--disable-web-security');
    options.addArguments('--allow-running-insecure-content');
    options.addArguments('--ignore-certificate-errors');
    options.addArguments('--ignore-ssl-errors');
    options.addArguments('--ignore-certificate-errors-spki-list');
    options.addArguments('--remote-debugging-port=9222');
    options.addArguments('--disable-blink-features');
    options.addArguments('--disable-features=VizDisplayCompositor');
    options.addArguments('--disable-ipc-flooding-protection');
    
    driver = await new Builder()
      .forBrowser('chrome')
      .setChromeOptions(options)
      .build();
    
    console.log('✅ Chrome driver ready');
    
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
        const minScoreThreshold = 70; // Lower threshold to get more matches
        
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
                await driver.sleep(500);
                
                // Try to close any modal that might be blocking
                try {
                  const modalCloseButton = await driver.findElement(By.css('[aria-label="Dismiss"]'));
                  await modalCloseButton.click();
                  console.log(`🔒 Closed modal for job ${i + 1}`);
                  await driver.sleep(500);
                } catch (modalError) {
                  // No modal to close
                }
                
                // Click on the job card to get details
                await jobCard.click();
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
                  
                  // Extract experience requirements
                  const experienceRegex = /(\d+)\s*(?:años?|years?)\s*(?:de\s*)?(?:experiencia|experience)/gi;
                  const experienceMatch = jobDescription.match(experienceRegex);
                  if (experienceMatch && experienceMatch.length > 0) {
                    experience = experienceMatch[0];
                  }
                  
                  // Extract education requirements from description
                  if (descriptionLower.includes('licenciatura') || descriptionLower.includes('bachelor')) {
                    education = 'Licenciatura / Bachelor\'s degree';
                  } else if (descriptionLower.includes('técnico') || descriptionLower.includes('technical')) {
                    education = 'Técnico / Technical degree';
                  } else if (descriptionLower.includes('maestría') || descriptionLower.includes('master')) {
                    education = 'Maestría / Master\'s degree';
                  }
                  
                  console.log(`📋 Extracted ${skills.length} skills, experience: "${experience}", education: "${education}"`);
                  console.log(`📄 Description length: ${jobDescription.length} characters`);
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
              const hasTechKeywords = techKeywords.some(keyword => jobDescriptionLower.includes(keyword));
              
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
    console.error('❌ Error testing matches generation:', error);
    throw error;
  } finally {
    if (driver) {
      await driver.quit();
      console.log('🔒 Browser closed');
    }
  }
}

module.exports = {
  generateMatchesForUser
};
