const puppeteer = require('puppeteer');
const cheerio = require('cheerio');
const axios = require('axios');

class JobScraper {
  constructor() {
    this.browser = null;
    this.userAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/121.0',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:109.0) Gecko/20100101 Firefox/121.0'
    ];
    this.currentUserAgentIndex = 0;
    this.requestCount = 0;
    this.lastRequestTime = 0;
    this.retryAttempts = 3;
  }

  // Get next user agent in rotation
  getNextUserAgent() {
    const userAgent = this.userAgents[this.currentUserAgentIndex];
    this.currentUserAgentIndex = (this.currentUserAgentIndex + 1) % this.userAgents.length;
    return userAgent;
  }

  // Intelligent delay to avoid rate limiting
  async intelligentDelay() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    const minDelay = 2000; // 2 seconds minimum
    const maxDelay = 8000; // 8 seconds maximum
    
    // Increase delay based on request count
    let delay = Math.min(minDelay + (this.requestCount * 500), maxDelay);
    
    // Add random variation
    delay += Math.random() * 2000;
    
    if (timeSinceLastRequest < delay) {
      const waitTime = delay - timeSinceLastRequest;
      console.log(`⏳ Waiting ${Math.round(waitTime)}ms to avoid rate limiting...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    this.lastRequestTime = Date.now();
    this.requestCount++;
  }

  // AI-driven location matching helper
  isLocationNearby(jobLocation, userLocation) {
    try {
      // Convert to lowercase for comparison
      const jobLoc = jobLocation.toLowerCase();
      const userLoc = userLocation.toLowerCase();
      
      // Direct match
      if (jobLoc.includes(userLoc) || userLoc.includes(jobLoc)) {
        return true;
      }
      
      // Common Spanish cities and regions mapping
      const locationGroups = {
        'madrid': ['madrid', 'alcalá de henares', 'móstoles', 'fuenlabrada', 'leganés', 'getafe', 'alcorcón'],
        'barcelona': ['barcelona', 'hospitalet de llobregat', 'badalona', 'terrassa', 'sabadell', 'mataró'],
        'valencia': ['valencia', 'torrent', 'gandia', 'paterna', 'mislata', 'burjassot'],
        'sevilla': ['sevilla', 'dos hermanas', 'alcalá de guadaíra', 'mairena del aljarafe', 'coria del río'],
        'bilbao': ['bilbao', 'barakaldo', 'getxo', 'portugalete', 'santurtzi'],
        'málaga': ['málaga', 'vélez-málaga', 'torremolinos', 'benalmádena', 'fuengirola'],
        'zaragoza': ['zaragoza', 'huesca', 'teruel'],
        'alicante': ['alicante', 'elche', 'torrevieja', 'benidorm', 'san vicente del raspeig'],
        'murcia': ['murcia', 'cartagena', 'lorca', 'mazarrón'],
        'granada': ['granada', 'motril', 'almuñécar', 'baza'],
        'córdoba': ['córdoba', 'lucena', 'priego de córdoba'],
        'valladolid': ['valladolid', 'palencia', 'burgos', 'soria'],
        'asturias': ['oviedo', 'gijón', 'avilés', 'mieres'],
        'galicia': ['vigo', 'a coruña', 'santiago de compostela', 'lugo', 'pontevedra'],
        'canarias': ['las palmas', 'santa cruz de tenerife', 'telde', 'arona'],
        'baleares': ['palma de mallorca', 'ibiza', 'menorca', 'mahón']
      };
      
      // Check if job location matches any city in the user's location group
      for (const [region, cities] of Object.entries(locationGroups)) {
        if (userLoc.includes(region) || cities.some(city => userLoc.includes(city))) {
          if (cities.some(city => jobLoc.includes(city)) || jobLoc.includes(region)) {
            return true;
          }
        }
      }
      
      // Check for remote/hybrid indicators
      const remoteKeywords = ['remoto', 'remote', 'teletrabajo', 'home office', 'híbrido', 'hybrid'];
      if (remoteKeywords.some(keyword => jobLoc.includes(keyword))) {
        return true; // Remote jobs are considered "local" for everyone
      }
      
      return false;
    } catch (error) {
      console.error('Error in location matching:', error);
      return false;
    }
  }

  async initBrowser() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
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
          '--disable-features=VizDisplayCompositor',
          '--disable-background-timer-throttling',
          '--disable-backgrounding-occluded-windows',
          '--disable-renderer-backgrounding',
          '--disable-field-trial-config',
          '--disable-ipc-flooding-protection',
          '--disable-hang-monitor',
          '--disable-prompt-on-repost',
          '--disable-client-side-phishing-detection',
          '--disable-component-extensions-with-background-pages',
          '--disable-default-apps',
          '--disable-extensions',
          '--disable-sync',
          '--disable-translate',
          '--hide-scrollbars',
          '--mute-audio',
          '--no-default-browser-check',
          '--safebrowsing-disable-auto-update',
          '--disable-blink-features=AutomationControlled'
        ]
      });
    }
    return this.browser;
  }

  async closeBrowser() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  // Enhanced page setup with anti-detection
  async setupPage(page) {
    const userAgent = this.getNextUserAgent();
    
    // Set user agent
    await page.setUserAgent(userAgent);
    
    // Set viewport
    await page.setViewport({ 
      width: 1920 + Math.floor(Math.random() * 100), 
      height: 1080 + Math.floor(Math.random() * 100) 
    });
    
    // Set extra headers
    await page.setExtraHTTPHeaders({
      'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
      'Accept-Encoding': 'gzip, deflate, br',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
      'Upgrade-Insecure-Requests': '1'
    });
    
    // Remove webdriver property
    await page.evaluateOnNewDocument(() => {
      delete navigator.__proto__.webdriver;
      Object.defineProperty(navigator, 'webdriver', {
        get: () => undefined,
      });
    });
    
    // Add random mouse movements to appear more human
    await page.evaluateOnNewDocument(() => {
      const originalQuery = window.document.querySelector;
      window.document.querySelector = function(...args) {
        // Add small random delay to simulate human behavior
        return new Promise(resolve => {
          setTimeout(() => {
            resolve(originalQuery.apply(this, args));
          }, Math.random() * 100);
        });
      };
    });
  }

  // Enhanced auto-scroll with human-like behavior
  async autoScroll(page) {
    await page.evaluate(async () => {
      await new Promise((resolve) => {
        let totalHeight = 0;
        const distance = 100;
        const timer = setInterval(() => {
          const scrollHeight = document.body.scrollHeight;
          window.scrollBy(0, distance);
          totalHeight += distance;
          
          // Add random pauses
          if (Math.random() < 0.3) {
            clearInterval(timer);
            setTimeout(() => {
              const newTimer = setInterval(() => {
                window.scrollBy(0, distance);
                totalHeight += distance;
                if (totalHeight >= scrollHeight) {
                  clearInterval(newTimer);
                  resolve();
                }
              }, 100 + Math.random() * 200);
            }, 500 + Math.random() * 1000);
          }
          
          if (totalHeight >= scrollHeight) {
            clearInterval(timer);
            resolve();
          }
        }, 100 + Math.random() * 200);
      });
    });
  }

  // Retry mechanism with exponential backoff
  async retryOperation(operation, maxRetries = 3) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        console.log(`⚠️ Attempt ${attempt} failed: ${error.message}`);
        
        if (attempt === maxRetries) {
          throw error;
        }
        
        // Exponential backoff
        const delay = Math.pow(2, attempt) * 1000 + Math.random() * 1000;
        console.log(`⏳ Retrying in ${Math.round(delay)}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  // Enhanced LinkedIn scraping with advanced anti-blocking
  async scrapeLinkedInJobs(keywords = ['ingeniero redes', 'tecnico seguridad'], location = 'España', limit = 20) {
    try {
      console.log('🔍 Scraping LinkedIn jobs with enhanced anti-blocking...');
      const browser = await this.initBrowser();
      const page = await browser.newPage();
      
      await this.setupPage(page);
      
      const jobs = [];
      
      for (const keyword of keywords) {
        await this.intelligentDelay();
        
        try {
          // Use more specific search with location and recent posts
          const searchUrl = `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(keyword)}&location=${encodeURIComponent(location)}&f_TPR=r86400&f_E=1&f_JT=F&start=0`;
          
          console.log(`📄 Searching LinkedIn for: ${keyword} in ${location}`);
          
          // Navigate with shorter timeout and simpler approach
          await page.goto(searchUrl, { 
            waitUntil: 'domcontentloaded', 
            timeout: 20000 // Reduced timeout
          });
          
          // Wait for content to load with shorter delay
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          // Try to find job cards with a simpler approach
          let jobCardsFound = false;
          try {
            // Wait for any job-related content
            await page.waitForSelector('body', { timeout: 10000 });
            jobCardsFound = true;
          } catch (e) {
            console.log(`⚠️ No content found for keyword: ${keyword}`);
            continue;
          }
          
          if (!jobCardsFound) {
            console.log(`⚠️ No job cards found for keyword: ${keyword}`);
            continue;
          }
          
          // Extract job data with simpler selectors
          const jobData = await page.evaluate((location) => {
            const jobs = [];
            
            // Try multiple selectors for job cards
            const selectors = [
              '.job-search-card',
              '.job-card-container', 
              '[data-job-id]',
              '.job-card',
              'li[data-testid*="job"]',
              '.job-search-card__title'
            ];
            
            let jobCards = [];
            for (const selector of selectors) {
              const cards = document.querySelectorAll(selector);
              if (cards.length > 0) {
                jobCards = Array.from(cards);
                break;
              }
            }
            
            // If no job cards found, try to extract from any list items
            if (jobCards.length === 0) {
              const allListItems = document.querySelectorAll('li');
              jobCards = Array.from(allListItems).filter(li => 
                li.textContent && li.textContent.length > 50
              );
            }
            
            // Location matching function (available in page context)
            const isLocationNearby = (jobLocation, userLocation) => {
              const jobLoc = jobLocation.toLowerCase();
              const userLoc = userLocation.toLowerCase();
              
              // Direct match
              if (jobLoc.includes(userLoc) || userLoc.includes(jobLoc)) {
                return true;
              }
              
              // Remote/hybrid indicators
              const remoteKeywords = ['remoto', 'remote', 'teletrabajo', 'home office', 'híbrido', 'hybrid'];
              if (remoteKeywords.some(keyword => jobLoc.includes(keyword))) {
                return true;
              }
              
              return false;
            };
            
            jobCards.forEach((card, index) => {
              if (index >= 10) return; // Reduced limit per keyword
              
              try {
                // Try multiple selectors for each element
                const titleSelectors = [
                  '.job-search-card__title',
                  '.job-card-list__title', 
                  'h3',
                  '.job-title',
                  '[data-test-job-card-list__title]',
                  'a[href*="/jobs/view/"]'
                ];
                
                const companySelectors = [
                  '.job-search-card__subtitle',
                  '.job-card-container__company-name',
                  '.company-name',
                  '[data-test-job-card-list__company-name]'
                ];
                
                const locationSelectors = [
                  '.job-search-card__location',
                  '.job-card-container__metadata-item',
                  '.location',
                  '[data-test-job-card-list__location]'
                ];
                
                let titleElement = null;
                let companyElement = null;
                let locationElement = null;
                let linkElement = null;
                
                // Find title
                for (const selector of titleSelectors) {
                  titleElement = card.querySelector(selector);
                  if (titleElement) break;
                }
                
                // Find company
                for (const selector of companySelectors) {
                  companyElement = card.querySelector(selector);
                  if (companyElement) break;
                }
                
                // Find location
                for (const selector of locationSelectors) {
                  locationElement = card.querySelector(selector);
                  if (locationElement) break;
                }
                
                // Find link
                linkElement = card.querySelector('a[href*="/jobs/view/"], a[href*="linkedin.com/jobs"]');
                
                if (titleElement) {
                  const jobTitle = titleElement.textContent.trim();
                  const jobCompany = companyElement ? companyElement.textContent.trim() : 'Empresa no especificada';
                  const jobLocation = locationElement ? locationElement.textContent.trim() : location;
                  const isLocal = isLocationNearby(jobLocation, location);
                  
                  jobs.push({
                    title: jobTitle,
                    company: jobCompany,
                    location: jobLocation,
                    postedTime: 'Hace 1 día',
                    url: linkElement ? (linkElement.href.startsWith('http') ? linkElement.href : `https://www.linkedin.com${linkElement.getAttribute('href')}`) : '',
                    source: 'LinkedIn',
                    keyword: keyword,
                    salary: null,
                    isLocal: isLocal,
                    priority: isLocal ? 1 : 2
                  });
                }
              } catch (error) {
                // Silently continue if one card fails
              }
            });
            
            return jobs;
          }, location);
          
          jobs.push(...jobData);
          console.log(`✅ Found ${jobData.length} jobs for keyword: ${keyword}`);
          
          // Shorter delay between searches
          await new Promise(resolve => setTimeout(resolve, 3000));
          
        } catch (error) {
          console.error(`❌ LinkedIn scraping error for keyword ${keyword}:`, error.message);
        }
      }
      
      await page.close();
      
      console.log(`✅ Scraped ${jobs.length} jobs from LinkedIn`);
      return jobs.slice(0, limit);
      
    } catch (error) {
      console.error('❌ LinkedIn scraping error:', error);
      return [];
    }
  }

  // Enhanced Indeed scraping with advanced anti-blocking
  async scrapeIndeedJobs(keywords = ['ingeniero redes', 'tecnico seguridad'], location = 'España', limit = 20) {
    try {
      console.log('🔍 Scraping Indeed jobs with enhanced anti-blocking...');
      const browser = await this.initBrowser();
      const page = await browser.newPage();
      
      await this.setupPage(page);
      
      const jobs = [];
      
      for (const keyword of keywords) {
        await this.intelligentDelay();
        
        try {
          const searchUrl = `https://es.indeed.com/jobs?q=${encodeURIComponent(keyword)}&l=${encodeURIComponent(location)}&sort=date&jt=fulltime&fromage=1`;
          
          console.log(`📄 Searching Indeed for: ${keyword} in ${location}`);
          
          // Navigate with retry mechanism
          await this.retryOperation(async () => {
            await page.goto(searchUrl, { 
              waitUntil: 'domcontentloaded', 
              timeout: 45000 
            });
            
                       // Wait for content to load with random delay
           await new Promise(resolve => setTimeout(resolve, 3000 + Math.random() * 2000));
          });
          
          // Try multiple selectors for job cards
          const selectors = [
            '[data-jk]',
            '.job_seen_beacon',
            '.jobsearch-ResultsList li',
            '.job_seen_beacon',
            '[data-testid="job-card"]',
            '.job_seen_beacon'
          ];
          
          let jobCardsFound = false;
          for (const selector of selectors) {
            try {
              await page.waitForSelector(selector, { timeout: 15000 });
              jobCardsFound = true;
              console.log(`✅ Found Indeed job cards with selector: ${selector}`);
              break;
            } catch (e) {
              continue;
            }
          }
          
          if (!jobCardsFound) {
            console.log(`⚠️ No Indeed job cards found for keyword: ${keyword}`);
            continue;
          }
          
          // Enhanced auto-scroll
          await this.autoScroll(page);
          
          // Extract job data with more detailed information
          const jobData = await page.evaluate((location) => {
            const jobCards = document.querySelectorAll('[data-jk], .job_seen_beacon, .jobsearch-ResultsList li');
            const jobs = [];
            
            // Location matching function (available in page context)
            const isLocationNearby = (jobLocation, userLocation) => {
              const jobLoc = jobLocation.toLowerCase();
              const userLoc = userLocation.toLowerCase();
              
              // Direct match
              if (jobLoc.includes(userLoc) || userLoc.includes(jobLoc)) {
                return true;
              }
              
              // Remote/hybrid indicators
              const remoteKeywords = ['remoto', 'remote', 'teletrabajo', 'home office', 'híbrido', 'hybrid'];
              if (remoteKeywords.some(keyword => jobLoc.includes(keyword))) {
                return true;
              }
              
              return false;
            };
            
            jobCards.forEach((card, index) => {
              if (index >= 20) return; // Increased limit per keyword
              
              try {
                const titleElement = card.querySelector('h2 a, .jobTitle a, [data-testid="job-card-title"] a, .jobTitle');
                const companyElement = card.querySelector('[data-testid="company-name"], .companyName, .company');
                const locationElement = card.querySelector('[data-testid="job-location"], .companyLocation, .location');
                const timeElement = card.querySelector('[data-testid="job-age"], .date, .age');
                const salaryElement = card.querySelector('[data-testid="attribute_snippet_compensation"], .salary-snippet, .salary');
                
                if (titleElement && companyElement) {
                  const jobLocation = locationElement ? locationElement.textContent.trim() : location;
                  const isLocal = isLocationNearby(jobLocation, location);
                  
                  jobs.push({
                    title: titleElement.textContent.trim(),
                    company: companyElement.textContent.trim(),
                    location: jobLocation,
                    postedTime: timeElement ? timeElement.textContent.trim() : 'Hace 1 día',
                    url: titleElement.href ? (titleElement.href.startsWith('http') ? titleElement.href : `https://es.indeed.com${titleElement.href}`) : '',
                    source: 'Indeed',
                    keyword: keyword,
                    salary: salaryElement ? salaryElement.textContent.trim() : null,
                    isLocal: isLocal,
                    priority: isLocal ? 1 : 2 // Higher priority for local jobs
                  });
                }
              } catch (error) {
                // Silently continue if one card fails
              }
            });
            
            return jobs;
          }, location);
          
                     jobs.push(...jobData);
           console.log(`✅ Found ${jobData.length} Indeed jobs for keyword: ${keyword}`);
           
           // Longer delay between searches to avoid rate limiting
           await new Promise(resolve => setTimeout(resolve, 8000 + Math.random() * 4000));
          
        } catch (error) {
          console.error(`❌ Indeed scraping error for keyword ${keyword}:`, error.message);
        }
      }
      
      await page.close();
      
      console.log(`✅ Scraped ${jobs.length} jobs from Indeed`);
      return jobs.slice(0, limit);
      
    } catch (error) {
      console.error('❌ Indeed scraping error:', error);
      return [];
    }
  }

  // Analyze job requirements with AI
  async analyzeJobRequirements(jobTitle, jobDescription) {
    try {
      const aiAnalysisService = require('./aiAnalysis');
      
      // Use AI to analyze job requirements
      const prompt = `Analiza esta oferta de trabajo y extrae información estructurada:

Título: ${jobTitle}
Descripción: ${jobDescription}

Extrae y devuelve en formato JSON:
{
  "skills": ["lista de habilidades técnicas requeridas"],
  "experience": "nivel de experiencia requerido (ej: 0-2 años, 3-5 años)",
  "education": "requisitos educativos",
  "seniority": "junior/mid/senior",
  "industry": "sector/industria",
  "salary": "rango salarial si se menciona",
  "requirements": ["lista de requisitos específicos"],
  "responsibilities": ["responsabilidades principales"],
  "benefits": ["beneficios mencionados"],
  "location": "tipo de trabajo (presencial/híbrido/remoto)"
}

Solo devuelve el JSON, sin texto adicional.`;

      const analysis = await aiAnalysisService.analyzeWithAI(prompt, jobDescription);
      
      if (analysis && typeof analysis === 'object') {
        return {
          skills: analysis.skills || [],
          experience: analysis.experience || '',
          education: analysis.education || '',
          seniority: analysis.seniority || 'junior',
          industry: analysis.industry || '',
          salary: analysis.salary || null,
          requirements: analysis.requirements || [],
          responsibilities: analysis.responsibilities || [],
          benefits: analysis.benefits || [],
          location: analysis.location || 'presencial'
        };
      }
      
      // Fallback to simple keyword extraction
      return this.simpleKeywordExtraction(jobTitle, jobDescription);
      
    } catch (error) {
      console.error('❌ Error analyzing job requirements with AI:', error);
      // Fallback to simple keyword extraction
      return this.simpleKeywordExtraction(jobTitle, jobDescription);
    }
  }

  // Simple keyword extraction as fallback
  simpleKeywordExtraction(jobTitle, jobDescription) {
    const analysis = {
      skills: [],
      experience: '',
      education: '',
      seniority: 'junior',
      industry: '',
      salary: null,
      requirements: [],
      responsibilities: [],
      benefits: [],
      location: 'presencial'
    };
    
    const skillKeywords = [
      'redes', 'cisco', 'ospf', 'vlan', 'seguridad', 'firewall', 'snort',
      'python', 'javascript', 'react', 'node.js', 'mongodb', 'postgresql',
      'aws', 'docker', 'kubernetes', 'linux', 'windows', 'sql', 'nosql',
      'api', 'rest', 'graphql', 'git', 'devops', 'ci/cd', 'terraform',
      'java', 'spring', 'angular', 'vue', 'typescript', 'php', 'laravel',
      'machine learning', 'ai', 'data science', 'analytics', 'bi'
    ];
    
    const experienceKeywords = [
      '0-2 años', '1-3 años', '2-4 años', '3-5 años', '5+ años',
      'junior', 'senior', 'lead', 'manager', 'director', 'entry level'
    ];
    
    const educationKeywords = [
      'ingeniería', 'grado', 'máster', 'doctorado', 'certificación',
      'universidad', 'instituto', 'academia', 'titulación'
    ];
    
    const text = `${jobTitle} ${jobDescription}`.toLowerCase();
    
    // Extract skills
    skillKeywords.forEach(skill => {
      if (text.includes(skill)) {
        analysis.skills.push(skill);
      }
    });
    
    // Extract experience level
    experienceKeywords.forEach(exp => {
      if (text.includes(exp)) {
        analysis.experience = exp;
        if (exp.includes('junior') || exp.includes('0-2') || exp.includes('entry level')) {
          analysis.seniority = 'junior';
        } else if (exp.includes('senior') || exp.includes('5+')) {
          analysis.seniority = 'senior';
        } else {
          analysis.seniority = 'mid';
        }
      }
    });
    
    // Extract education
    educationKeywords.forEach(edu => {
      if (text.includes(edu)) {
        analysis.education = edu;
      }
    });
    
    // Detect location type
    if (text.includes('remoto') || text.includes('remote')) {
      analysis.location = 'remoto';
    } else if (text.includes('híbrido') || text.includes('hybrid')) {
      analysis.location = 'híbrido';
    }
    
    return analysis;
  }

  // Enhanced main scraping function with advanced anti-blocking
  async scrapeJobs(keywords = ['ingeniero redes', 'tecnico seguridad'], location = 'España', limit = 30, jobType = 'fulltime', experienceLevel = 'junior') {
    try {
      console.log('🚀 Starting enhanced job scraping with anti-blocking...');
      
      // Reset counters for this scraping session
      this.requestCount = 0;
      this.lastRequestTime = 0;
      
      // Add timeout wrapper to prevent hanging (increased to 60 seconds)
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Job scraping timeout after 60 seconds')), 60000);
      });
      
      const scrapingPromise = (async () => {
        // Scrape from multiple sources with sequential execution to avoid overwhelming servers
        console.log('📊 Scraping LinkedIn jobs...');
        const linkedInJobs = await this.scrapeLinkedInJobs(keywords, location, Math.floor(limit / 2));
        
        // Intelligent delay between sources
        await this.intelligentDelay();
        
        console.log('📊 Scraping Indeed jobs...');
        const indeedJobs = await this.scrapeIndeedJobs(keywords, location, Math.floor(limit / 2));
        
        // Combine and deduplicate jobs
        const allJobs = [...linkedInJobs, ...indeedJobs];
        const uniqueJobs = this.deduplicateJobs(allJobs);
        
        console.log(`✅ Total unique jobs scraped: ${uniqueJobs.length}`);
        
        // Enhanced sorting with multiple criteria
        const sortedJobs = uniqueJobs.sort((a, b) => {
          // First by priority (local jobs first)
          if (a.priority !== b.priority) {
            return a.priority - b.priority;
          }
          // Then by source (LinkedIn first as it's usually more reliable)
          if (a.source !== b.source) {
            return a.source === 'LinkedIn' ? -1 : 1;
          }
          // Then by keyword relevance (jobs matching more keywords get higher priority)
          const aKeywordCount = keywords.filter(k => 
            a.title.toLowerCase().includes(k.toLowerCase()) || 
            a.company.toLowerCase().includes(k.toLowerCase())
          ).length;
          const bKeywordCount = keywords.filter(k => 
            b.title.toLowerCase().includes(k.toLowerCase()) || 
            b.company.toLowerCase().includes(k.toLowerCase())
          ).length;
          if (aKeywordCount !== bKeywordCount) {
            return bKeywordCount - aKeywordCount;
          }
          return 0;
        });
        
        // Get detailed information for top jobs (limited to avoid timeouts)
        const detailedJobs = [];
        const jobsToProcess = sortedJobs.slice(0, Math.min(limit, 10)); // Process max 10 jobs for details
        
        for (const job of jobsToProcess) {
          try {
            console.log(`🔍 Getting details for: ${job.title} at ${job.company}`);
            const details = await this.getJobDetails(job.url, job.source);
            
            if (details) {
              // Analyze job requirements with AI
              const analysis = await this.analyzeJobRequirements(job.title, details.description);
              
              const detailedJob = {
                ...job,
                description: details.description,
                requirements: details.requirements,
                fullDescription: details.fullDescription,
                analysis: analysis,
                // Enhanced structure for better matching
                requirements: {
                  skills: analysis.skills || [],
                  experience: analysis.experience || '',
                  education: analysis.education || '',
                  seniority: analysis.seniority || 'junior',
                  industry: analysis.industry || '',
                  salary: analysis.salary || job.salary,
                  requirements: analysis.requirements || [],
                  responsibilities: analysis.responsibilities || [],
                  benefits: analysis.benefits || [],
                  location: analysis.location || 'presencial'
                },
                compensation: {
                  min: this.extractSalaryRange(analysis.salary || job.salary).min,
                  max: this.extractSalaryRange(analysis.salary || job.salary).max,
                  currency: 'EUR'
                },
                jobType: analysis.location === 'remoto' ? 'Remoto' : 
                         analysis.location === 'híbrido' ? 'Híbrido' : 'Presencial'
              };
              
              detailedJobs.push(detailedJob);
            } else {
              // Add job without detailed analysis
              detailedJobs.push({
                ...job,
                description: 'Descripción no disponible',
                requirements: {
                  skills: [],
                  experience: '',
                  education: '',
                  seniority: 'junior',
                  industry: '',
                  salary: job.salary,
                  requirements: [],
                  responsibilities: [],
                  benefits: [],
                  location: 'presencial'
                },
                compensation: {
                  min: this.extractSalaryRange(job.salary).min,
                  max: this.extractSalaryRange(job.salary).max,
                  currency: 'EUR'
                },
                jobType: 'Presencial'
              });
            }
            
            // Small delay between requests
            await new Promise(resolve => setTimeout(resolve, 1000));
            
          } catch (error) {
            console.error(`❌ Error getting details for ${job.title}:`, error);
            // Add job without details
            detailedJobs.push({
              ...job,
              description: 'Error al obtener descripción',
              requirements: {
                skills: [],
                experience: '',
                education: '',
                seniority: 'junior',
                industry: '',
                salary: job.salary,
                requirements: [],
                responsibilities: [],
                benefits: [],
                location: 'presencial'
              },
              compensation: {
                min: this.extractSalaryRange(job.salary).min,
                max: this.extractSalaryRange(job.salary).max,
                currency: 'EUR'
              },
              jobType: 'Presencial'
            });
          }
        }
        
        // Add remaining jobs without detailed analysis
        const remainingJobs = sortedJobs.slice(jobsToProcess.length, limit);
        for (const job of remainingJobs) {
          detailedJobs.push({
            ...job,
            description: 'Descripción no disponible',
            requirements: {
              skills: [],
              experience: '',
              education: '',
              seniority: 'junior',
              industry: '',
              salary: job.salary,
              requirements: [],
              responsibilities: [],
              benefits: [],
              location: 'presencial'
            },
            compensation: {
              min: this.extractSalaryRange(job.salary).min,
              max: this.extractSalaryRange(job.salary).max,
              currency: 'EUR'
            },
            jobType: 'Presencial'
          });
        }
        
        console.log(`✅ Processed ${detailedJobs.length} jobs with details`);
        return detailedJobs;
      })();
      
      return await Promise.race([scrapingPromise, timeoutPromise]);
      
    } catch (error) {
      console.error('❌ Job scraping error:', error);
      return [];
    }
  }

  // Helper function to extract salary range
  extractSalaryRange(salaryText) {
    if (!salaryText) return { min: 0, max: 0 };
    
    const text = salaryText.toLowerCase();
    const numbers = text.match(/\d+/g);
    
    if (numbers && numbers.length >= 2) {
      const min = parseInt(numbers[0]);
      const max = parseInt(numbers[1]);
      return { min, max };
    } else if (numbers && numbers.length === 1) {
      const value = parseInt(numbers[0]);
      return { min: value * 0.8, max: value * 1.2 };
    }
    
    return { min: 0, max: 0 };
  }

  // Detect if page has captcha or blocking
  async detectBlocking(page) {
    try {
      const blockingIndicators = await page.evaluate(() => {
        const indicators = {
          captcha: false,
          blocking: false,
          rateLimit: false,
          suspicious: false
        };
        
        // Check for captcha
        const captchaSelectors = [
          'iframe[src*="captcha"]',
          '.captcha',
          '#captcha',
          '[class*="captcha"]',
          '[id*="captcha"]'
        ];
        
        captchaSelectors.forEach(selector => {
          if (document.querySelector(selector)) {
            indicators.captcha = true;
          }
        });
        
        // Check for blocking messages
        const blockingTexts = [
          'access denied',
          'blocked',
          'suspicious activity',
          'too many requests',
          'rate limit',
          'please wait',
          'verify you are human',
          'checking your browser'
        ];
        
        const pageText = document.body.textContent.toLowerCase();
        blockingTexts.forEach(text => {
          if (pageText.includes(text)) {
            indicators.blocking = true;
          }
        });
        
        // Check for rate limiting
        if (pageText.includes('rate limit') || pageText.includes('too many requests')) {
          indicators.rateLimit = true;
        }
        
        // Check for suspicious activity detection
        if (pageText.includes('suspicious') || pageText.includes('unusual activity')) {
          indicators.suspicious = true;
        }
        
        return indicators;
      });
      
      return blockingIndicators;
    } catch (error) {
      console.error('Error detecting blocking:', error);
      return { captcha: false, blocking: false, rateLimit: false, suspicious: false };
    }
  }

  // Handle blocking by waiting and retrying
  async handleBlocking(page, blockingIndicators) {
         if (blockingIndicators.captcha || blockingIndicators.blocking) {
       console.log('⚠️ Detected blocking/captcha, waiting 30 seconds...');
       await new Promise(resolve => setTimeout(resolve, 30000));
       return true; // Indicates blocking was handled
     }
     
     if (blockingIndicators.rateLimit) {
       console.log('⚠️ Rate limit detected, waiting 60 seconds...');
       await new Promise(resolve => setTimeout(resolve, 60000));
       return true;
     }
     
     if (blockingIndicators.suspicious) {
       console.log('⚠️ Suspicious activity detected, waiting 45 seconds...');
       await new Promise(resolve => setTimeout(resolve, 45000));
       return true;
     }
    
    return false; // No blocking detected
  }

  // Enhanced page navigation with blocking detection
  async navigateWithBlockingDetection(page, url, options = {}) {
    const maxRetries = 3;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🌐 Navigation attempt ${attempt}/${maxRetries} to: ${url}`);
        
        await page.goto(url, { 
          waitUntil: 'domcontentloaded', 
          timeout: 45000,
          ...options
        });
        
                 // Wait for content to load
         await new Promise(resolve => setTimeout(resolve, 3000 + Math.random() * 2000));
        
        // Check for blocking
        const blockingIndicators = await this.detectBlocking(page);
        
        if (blockingIndicators.captcha || blockingIndicators.blocking || 
            blockingIndicators.rateLimit || blockingIndicators.suspicious) {
          
          console.log(`⚠️ Blocking detected on attempt ${attempt}:`, blockingIndicators);
          
          if (attempt < maxRetries) {
            await this.handleBlocking(page, blockingIndicators);
            continue; // Retry
          } else {
            console.log('❌ Max retries reached, giving up on this URL');
            return false;
          }
        }
        
        console.log(`✅ Successfully navigated to: ${url}`);
        return true;
        
      } catch (error) {
        console.error(`❌ Navigation error on attempt ${attempt}:`, error.message);
        
                 if (attempt < maxRetries) {
           const delay = Math.pow(2, attempt) * 5000 + Math.random() * 5000;
           console.log(`⏳ Waiting ${Math.round(delay)}ms before retry...`);
           await new Promise(resolve => setTimeout(resolve, delay));
         } else {
          console.log('❌ Max retries reached, giving up on this URL');
          return false;
        }
      }
    }
    
    return false;
  }

  // Enhanced job deduplication with fuzzy matching
  deduplicateJobs(jobs) {
    const uniqueJobs = [];
    const seenTitles = new Set();
    const seenCompanies = new Set();
    
    for (const job of jobs) {
      // Normalize title and company for comparison
      const normalizedTitle = job.title.toLowerCase()
        .replace(/[^\w\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      
      const normalizedCompany = job.company.toLowerCase()
        .replace(/[^\w\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      
      // Create a unique key combining title and company
      const uniqueKey = `${normalizedTitle}|${normalizedCompany}`;
      
      if (!seenTitles.has(uniqueKey)) {
        seenTitles.add(uniqueKey);
        uniqueJobs.push(job);
      }
    }
    
    console.log(`🔄 Deduplicated ${jobs.length} jobs to ${uniqueJobs.length} unique jobs`);
    return uniqueJobs;
  }

  // Get detailed job information with enhanced error handling
  async getJobDetails(jobUrl, source) {
    try {
      if (!jobUrl) return null;
      
      const browser = await this.initBrowser();
      const page = await browser.newPage();
      
      await this.setupPage(page);
      
      // Navigate with blocking detection
      const navigationSuccess = await this.navigateWithBlockingDetection(page, jobUrl);
      
      if (!navigationSuccess) {
        await page.close();
        return null;
      }
      
      // Extract job details based on source
      const details = await page.evaluate((source) => {
        let description = '';
        let requirements = '';
        let fullDescription = '';
        
        if (source === 'LinkedIn') {
          // LinkedIn selectors
          const descriptionSelectors = [
            '.job-description',
            '.description__text',
            '.show-more-less-html__markup',
            '[data-test-job-description]',
            '.job-description__content'
          ];
          
          for (const selector of descriptionSelectors) {
            const element = document.querySelector(selector);
            if (element) {
              description = element.textContent.trim();
              fullDescription = element.innerHTML;
              break;
            }
          }
          
          // Extract requirements section
          const requirementsSelectors = [
            '.job-criteria-item',
            '.description__job-criteria-item',
            '.job-criteria-text'
          ];
          
          for (const selector of requirementsSelectors) {
            const elements = document.querySelectorAll(selector);
            if (elements.length > 0) {
              requirements = Array.from(elements)
                .map(el => el.textContent.trim())
                .join('\n');
              break;
            }
          }
          
        } else if (source === 'Indeed') {
          // Indeed selectors
          const descriptionSelectors = [
            '#jobDescriptionText',
            '.job-description',
            '[data-testid="job-description"]',
            '.jobsearch-jobDescriptionText'
          ];
          
          for (const selector of descriptionSelectors) {
            const element = document.querySelector(selector);
            if (element) {
              description = element.textContent.trim();
              fullDescription = element.innerHTML;
              break;
            }
          }
          
          // Extract requirements from Indeed
          const requirementsSelectors = [
            '.jobsearch-jobDescriptionText ul',
            '.job-description ul',
            '[data-testid="job-description"] ul'
          ];
          
          for (const selector of requirementsSelectors) {
            const elements = document.querySelectorAll(selector);
            if (elements.length > 0) {
              requirements = Array.from(elements)
                .map(el => el.textContent.trim())
                .join('\n');
              break;
            }
          }
        }
        
        return {
          description: description || 'Descripción no disponible',
          requirements: requirements || 'Requisitos no especificados',
          fullDescription: fullDescription || description || 'Descripción completa no disponible'
        };
      }, source);
      
      await page.close();
      
      return details;
      
    } catch (error) {
      console.error(`❌ Error getting job details for ${jobUrl}:`, error);
      return null;
    }
  }
}

module.exports = new JobScraper();
