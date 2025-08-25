const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome.js');
const chromedriver = require('chromedriver');

class SeleniumJobScraper {
  constructor() {
    this.driver = null;
  }

  async initDriver() {
    if (!this.driver) {
      const options = new chrome.Options();
      options.addArguments('--no-sandbox');
      options.addArguments('--disable-dev-shm-usage');
      options.addArguments('--disable-gpu');
      options.addArguments('--window-size=1920,1080');
      options.addArguments('--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36');
      options.addArguments('--disable-blink-features=AutomationControlled');
      options.addArguments('--disable-extensions');
      options.addArguments('--disable-plugins');
      options.addArguments('--disable-images');
      options.addArguments('--disable-javascript');
      
      this.driver = await new Builder()
        .forBrowser('chrome')
        .setChromeOptions(options)
        .setChromeService(new chrome.ServiceBuilder(chromedriver.path))
        .build();
    }
    return this.driver;
  }

  async closeDriver() {
    if (this.driver) {
      await this.driver.quit();
      this.driver = null;
    }
  }

  async intelligentDelay(min = 1000, max = 3000) {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    console.log(`⏳ Esperando ${delay}ms...`);
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  async humanLikeScroll() {
    if (!this.driver) return;
    
    await this.driver.executeScript(`
      window.scrollTo({
        top: window.scrollY + Math.floor(Math.random() * 500) + 300,
        behavior: 'smooth'
      });
    `);
  }

  async scrapeJobs(keywords = ['desarrollador junior'], location = 'Madrid', limit = 10) {
    try {
      console.log('🚀 Iniciando scraping con Selenium WebDriver...');
      const driver = await this.initDriver();
      console.log('✅ Selenium WebDriver inicializado');
      
      console.log('📊 Scraping LinkedIn...');
      const linkedInJobs = await this.scrapeLinkedInJobs(keywords, location, limit);
      
      console.log('📊 Scraping Indeed...');
      const indeedJobs = await this.scrapeIndeedJobs(keywords, location, limit);
      
      const allJobs = [...linkedInJobs, ...indeedJobs];
      console.log(`✅ Total trabajos encontrados: ${allJobs.length}`);
      
      return allJobs;
      
    } catch (error) {
      console.error('❌ Error en scraping con Selenium:', error);
      return [];
    } finally {
      await this.closeDriver();
    }
  }

  async scrapeLinkedInJobs(keywords = ['desarrollador junior'], location = 'Madrid', limit = 10) {
    try {
      console.log('🔍 Scraping LinkedIn con Selenium...');
      const driver = await this.initDriver();
      const jobs = [];

      for (const keyword of keywords) {
        try {
          const searchUrl = `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(keyword)}&location=${encodeURIComponent(location)}&f_E=2&f_JT=F&start=0`;
          
          console.log(`📄 Buscando LinkedIn: ${keyword} en ${location}`);
          console.log(`🔗 URL: ${searchUrl}`);
          
          await driver.get(searchUrl);
          await this.intelligentDelay(2000, 4000);
          
          // Manejar modal de login si aparece
          try {
            const modalCloseButton = await driver.findElement(By.css('button[aria-label="Cerrar"], button[aria-label="Close"], .artdeco-modal__dismiss'));
            await modalCloseButton.click();
            await this.intelligentDelay(1000, 2000);
            console.log('✅ Modal de login cerrado');
          } catch (error) {
            console.log('ℹ️ No se encontró modal de login');
          }

          // Esperar a que carguen los resultados
          let jobElements = [];
          try {
            await driver.wait(until.elementLocated(By.css('.job-search-card, .job-card-container')), 10000);
            
            // Scroll para cargar más contenido
            console.log('📜 Haciendo scroll para cargar más trabajos...');
            for (let scroll = 0; scroll < 3; scroll++) {
              await this.humanLikeScroll();
              await this.intelligentDelay(1000, 2000);
            }

            // Encontrar trabajos
            const selectors = ['.job-search-card', '.job-card-container', '[data-job-id]'];
            for (const selector of selectors) {
              jobElements = await driver.findElements(By.css(selector));
              if (jobElements.length > 0) {
                console.log(`✅ Encontrados ${jobElements.length} trabajos con selector: ${selector}`);
                break;
              }
            }
            
          } catch (error) {
            console.log(`⚠️ No se encontraron trabajos para: ${keyword}`);
            continue;
          }

          // Procesar trabajos
          const jobsToProcess = Math.min(jobElements.length, limit);
          console.log(`📋 Procesando ${jobsToProcess} trabajos de ${jobElements.length} encontrados para ${keyword}`);
          
          for (let i = 0; i < jobsToProcess; i++) {
            try {
              const jobElement = jobElements[i];
              
              // Extraer datos básicos
              const basicData = await driver.executeScript(`
                const element = arguments[0];
                const data = {
                  title: null,
                  company: null,
                  location: null,
                  url: null,
                  postedTime: null
                };
                
                // Buscar título
                const titleSelectors = ['.job-search-card__title', '.job-card-list__title', 'h3', '.job-card-container__title'];
                for (const selector of titleSelectors) {
                  const titleEl = element.querySelector(selector);
                  if (titleEl && titleEl.textContent.trim()) {
                    data.title = titleEl.textContent.trim();
                    break;
                  }
                }
                
                // Buscar empresa
                const companySelectors = [
                  '.job-search-card__subtitle',
                  '.job-card-container__company-name',
                  '.job-card-container__subtitle',
                  '.job-search-card__company-name',
                  '.job-search-card__company',
                  '.job-card-list__company-name',
                  '.job-card-container__company',
                  '.job-search-card__subtitle a',
                  '.job-card-container__subtitle a',
                  '[data-test-job-card-list__company-name]'
                ];
                for (const selector of companySelectors) {
                  const companyEl = element.querySelector(selector);
                  if (companyEl && companyEl.textContent.trim()) {
                    data.company = companyEl.textContent.trim();
                    break;
                  }
                }
                
                // Buscar ubicación
                const locationSelectors = ['.job-search-card__location', '.job-card-container__metadata-item'];
                for (const selector of locationSelectors) {
                  const locationEl = element.querySelector(selector);
                  if (locationEl && locationEl.textContent.trim()) {
                    data.location = locationEl.textContent.trim();
                    break;
                  }
                }
                
                // Buscar URL
                const urlEl = element.querySelector('a[href*="/jobs/view/"]');
                if (urlEl) {
                  data.url = urlEl.href;
                }
                
                // Buscar tiempo de publicación
                const timeSelectors = ['.job-search-card__listdate', '.job-card-container__listdate'];
                for (const selector of timeSelectors) {
                  const timeEl = element.querySelector(selector);
                  if (timeEl && timeEl.textContent.trim()) {
                    data.postedTime = timeEl.textContent.trim();
                    break;
                  }
                }
                
                return data;
              `, jobElement);
              
              const { title, company, location, url, postedTime } = basicData;
              
              // Validar datos mínimos
              if (!title || title.trim() === '') {
                console.log(`⏭️ Saltando trabajo ${i}: sin título válido`);
                continue;
              }
              
              // Usar valores por defecto si falta información
              const cleanTitle = title.trim();
              const cleanCompany = (company || 'Empresa no especificada').trim();
              const cleanLocation = (location || 'Ubicación no especificada').trim();
              const cleanUrl = (url || '#').trim();
              const cleanPostedTime = postedTime || 'Hace 1 día';

              // Filtrar trabajos relevantes para España/Madrid
              const jobLocation = cleanLocation.toLowerCase();
              const isSpainJob = jobLocation.includes('madrid') || 
                                jobLocation.includes('españa') || 
                                jobLocation.includes('spain') ||
                                jobLocation.includes('barcelona') ||
                                jobLocation.includes('valencia') ||
                                jobLocation.includes('sevilla') ||
                                jobLocation.includes('bilbao') ||
                                jobLocation.includes('remoto') ||
                                jobLocation.includes('remote') ||
                                jobLocation.includes('híbrido') ||
                                jobLocation.includes('hybrid');
              
              // Excluir trabajos de otros países
              const isExcluded = jobLocation.includes('united states') ||
                               jobLocation.includes('usa') ||
                               jobLocation.includes('canada') ||
                               jobLocation.includes('uk') ||
                               jobLocation.includes('united kingdom') ||
                               jobLocation.includes('france') ||
                               jobLocation.includes('germany') ||
                               jobLocation.includes('italy') ||
                               jobLocation.includes('netherlands');
              
              if (isSpainJob && !isExcluded) {
                jobs.push({
                  title: cleanTitle,
                  company: cleanCompany,
                  location: cleanLocation,
                  url: cleanUrl,
                  source: 'LinkedIn',
                  keyword: keyword,
                  postedTime: cleanPostedTime,
                  salary: null,
                  isLocal: this.isLocationNearby(cleanLocation, location),
                  priority: this.isLocationNearby(cleanLocation, location) ? 1 : 2,
                  requirements: {
                    skills: [],
                    experience: '',
                    education: '',
                    seniority: 'junior'
                  },
                  description: '',
                  jobType: 'Tiempo completo'
                });
                
                console.log(`✅ LinkedIn: ${cleanTitle} en ${cleanCompany} (${cleanLocation})`);
              } else if (isExcluded) {
                console.log(`🚫 Excluido: ${cleanTitle} en ${cleanCompany} (${cleanLocation}) - país excluido`);
              } else {
                console.log(`⏭️ Saltando: ${cleanTitle} en ${cleanCompany} (${cleanLocation}) - no es España`);
              }

            } catch (error) {
              console.log(`⚠️ Error extrayendo trabajo ${i}: ${error.message}`);
              continue;
            }
          }

          await this.intelligentDelay(2000, 4000);

        } catch (error) {
          console.error(`❌ Error scraping LinkedIn para ${keyword}:`, error.message);
        }
      }
      
      console.log(`✅ Total trabajos extraídos de LinkedIn: ${jobs.length}`);
      return jobs;

    } catch (error) {
      console.error('❌ Error en scraping LinkedIn:', error);
      return [];
    }
  }

  async scrapeIndeedJobs(keywords = ['desarrollador junior'], location = 'Madrid', limit = 10) {
    try {
      console.log('🔍 Scraping Indeed con Selenium...');
      const driver = await this.initDriver();
      const jobs = [];

      for (const keyword of keywords) {
        try {
          const searchUrl = `https://es.indeed.com/jobs?q=${encodeURIComponent(keyword)}&l=${encodeURIComponent(location)}&sort=date&jt=fulltime&fromage=1&lang=es`;
          
          console.log(`📄 Buscando Indeed: ${keyword} en ${location}`);
          console.log(`🔗 URL: ${searchUrl}`);
          
          await driver.get(searchUrl);
          await this.intelligentDelay(2000, 4000);

          // Encontrar trabajos
          let jobElements = [];
          try {
            await driver.wait(until.elementLocated(By.css('[data-jk], .job_seen_beacon')), 10000);
            
            await this.humanLikeScroll();
            await this.intelligentDelay(1000, 2000);

            const selectors = ['[data-jk]', '.job_seen_beacon', '.tapItem'];
            for (const selector of selectors) {
              jobElements = await driver.findElements(By.css(selector));
              if (jobElements.length > 0) {
                console.log(`✅ Encontrados ${jobElements.length} trabajos con selector: ${selector}`);
                break;
              }
            }
            
          } catch (error) {
            console.log(`⚠️ No se encontraron trabajos en Indeed para: ${keyword}`);
            continue;
          }

          console.log(`📋 Procesando ${jobElements.length} trabajos en Indeed para ${keyword}`);

          for (let i = 0; i < Math.min(jobElements.length, limit); i++) {
            try {
              const jobElement = jobElements[i];
              
              // Extraer datos básicos
              const jobData = await driver.executeScript(`
                const element = arguments[0];
                const data = {
                  title: null,
                  company: null,
                  location: null,
                  url: null,
                  salary: null,
                  postedTime: null
                };
                
                // Buscar título
                const titleEl = element.querySelector('h2, .jobTitle, [data-testid="jobsearch-JobComponent-title"]');
                if (titleEl) {
                  data.title = titleEl.textContent.trim();
                }
                
                // Buscar empresa
                const companyEl = element.querySelector('.companyName, [data-testid="jobsearch-JobComponent-company"]');
                if (companyEl) {
                  data.company = companyEl.textContent.trim();
                }
                
                // Buscar ubicación
                const locationEl = element.querySelector('.companyLocation, [data-testid="jobsearch-JobComponent-location"]');
                if (locationEl) {
                  data.location = locationEl.textContent.trim();
                }
                
                // Buscar URL
                const urlEl = element.querySelector('a[href*="/viewjob"]');
                if (urlEl) {
                  data.url = 'https://es.indeed.com' + urlEl.getAttribute('href');
                }
                
                // Buscar salario
                const salaryEl = element.querySelector('.salary-snippet, [data-testid="jobsearch-JobComponent-salary"]');
                if (salaryEl) {
                  data.salary = salaryEl.textContent.trim();
                }
                
                // Buscar tiempo de publicación
                const timeEl = element.querySelector('.date, [data-testid="jobsearch-JobComponent-date"]');
                if (timeEl) {
                  data.postedTime = timeEl.textContent.trim();
                }
                
                return data;
              `, jobElement);
              
              const { title, company, location, url, salary, postedTime } = jobData;
              
              if (!title || title.trim() === '') {
                console.log(`⏭️ Saltando trabajo ${i}: sin título válido`);
                continue;
              }
              
              const cleanTitle = title.trim();
              const cleanCompany = (company || 'Empresa no especificada').trim();
              const cleanLocation = (location || 'Ubicación no especificada').trim();
              const cleanUrl = (url || '#').trim();
              const cleanSalary = salary || null;
              const cleanPostedTime = postedTime || 'Hace 1 día';

              // Filtrar trabajos relevantes para España/Madrid
              const jobLocation = cleanLocation.toLowerCase();
              const isSpainJob = jobLocation.includes('madrid') || 
                                jobLocation.includes('españa') || 
                                jobLocation.includes('spain') ||
                                jobLocation.includes('barcelona') ||
                                jobLocation.includes('valencia') ||
                                jobLocation.includes('sevilla') ||
                                jobLocation.includes('bilbao') ||
                                jobLocation.includes('remoto') ||
                                jobLocation.includes('remote') ||
                                jobLocation.includes('híbrido') ||
                                jobLocation.includes('hybrid');
              
              if (isSpainJob) {
                jobs.push({
                  title: cleanTitle,
                  company: cleanCompany,
                  location: cleanLocation,
                  url: cleanUrl,
                  source: 'Indeed',
                  keyword: keyword,
                  postedTime: cleanPostedTime,
                  salary: cleanSalary,
                  isLocal: this.isLocationNearby(cleanLocation, location),
                  priority: this.isLocationNearby(cleanLocation, location) ? 1 : 2,
                  requirements: {
                    skills: [],
                    experience: '',
                    education: '',
                    seniority: 'junior'
                  },
                  description: '',
                  jobType: 'Tiempo completo'
                });
                
                console.log(`✅ Indeed: ${cleanTitle} en ${cleanCompany} (${cleanLocation})`);
              } else {
                console.log(`⏭️ Saltando: ${cleanTitle} en ${cleanCompany} (${cleanLocation}) - no es España`);
              }

            } catch (error) {
              console.log(`⚠️ Error extrayendo trabajo ${i}: ${error.message}`);
              continue;
            }
          }

          await this.intelligentDelay(2000, 4000);

        } catch (error) {
          console.error(`❌ Error scraping Indeed para ${keyword}:`, error.message);
        }
      }
      
      console.log(`✅ Total trabajos extraídos de Indeed: ${jobs.length}`);
      return jobs;

    } catch (error) {
      console.error('❌ Error en scraping Indeed:', error);
      return [];
    }
  }

  isLocationNearby(jobLocation, userLocation) {
    const jobLoc = jobLocation.toLowerCase();
    const userLoc = userLocation.toLowerCase();
    
    return jobLoc.includes(userLoc) || 
           userLoc.includes(jobLoc) || 
           jobLoc.includes('madrid') || 
           jobLoc.includes('remoto') || 
           jobLoc.includes('remote') ||
           jobLoc.includes('híbrido') ||
           jobLoc.includes('hybrid');
  }
}

module.exports = new SeleniumJobScraper();
