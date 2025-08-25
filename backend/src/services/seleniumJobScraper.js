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

  async intelligentDelay(min = 200, max = 500) {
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

  async scrapeJobs(keywords = ['desarrollador junior'], location = 'Madrid', limit = 10, jobType = 'fulltime', experienceLevel = 'junior', country = 'Spain') {
    try {
      console.log('🚀 Iniciando scraping con Selenium WebDriver...');
      const driver = await this.initDriver();
      console.log('✅ Selenium WebDriver inicializado');
      
      console.log('📊 Scraping LinkedIn...');
      const linkedInJobs = await this.scrapeLinkedInJobs(keywords, location, limit, jobType, experienceLevel, country);
      
      console.log(`✅ Total trabajos encontrados: ${linkedInJobs.length}`);
      
      return linkedInJobs;
      
    } catch (error) {
      console.error('❌ Error en scraping con Selenium:', error);
      return [];
    } finally {
      await this.closeDriver();
    }
  }

  async scrapeLinkedInJobs(keywords = ['desarrollador junior'], location = 'Madrid', limit = 10, jobType = 'fulltime', experienceLevel = 'junior', country = 'Spain') {
    try {
      console.log('🔍 Scraping LinkedIn con Selenium...');
      const driver = await this.initDriver();
      const jobs = [];

      for (const keyword of keywords) {
        try {
          // Construir URL con filtros dinámicos basados en el CV
          // Usar la ubicación específica del usuario (ciudad o país)
          let filters = `keywords=${encodeURIComponent(keyword)}&location=${encodeURIComponent(location)}`;
          
          // Filtro de experiencia (f_E)
          // 1=Internship, 2=Entry level, 3=Associate, 4=Mid-Senior level, 5=Director, 6=Executive
          if (experienceLevel === 'junior' || experienceLevel === 'entry') {
            filters += '&f_E=2'; // Entry level
          } else if (experienceLevel === 'mid') {
            filters += '&f_E=3,4'; // Associate + Mid-Senior
          } else if (experienceLevel === 'senior') {
            filters += '&f_E=4,5'; // Mid-Senior + Director
          } else {
            filters += '&f_E=2,3'; // Default: Entry + Associate
          }
          
          // Filtro de tipo de trabajo (f_JT)
          // F=Full-time, P=Part-time, C=Contract, T=Temporary, I=Internship
          if (jobType === 'fulltime') {
            filters += '&f_JT=F';
          } else if (jobType === 'parttime') {
            filters += '&f_JT=P';
          } else if (jobType === 'contract') {
            filters += '&f_JT=C';
          } else if (jobType === 'internship') {
            filters += '&f_JT=I';
          } else {
            filters += '&f_JT=F'; // Default: Full-time
          }
          
          // Filtro de fecha (f_TPR)
          // r86400=Last 24 hours, r2592000=Last month, r604800=Last week, r7776000=Last 3 months
          // Para países con menos ofertas, usar un rango más amplio
          if (country === 'Costa Rica' || country === 'Peru' || country === 'Chile' || country === 'Colombia') {
            filters += '&f_TPR=r7776000'; // Last 3 months for smaller markets
          } else {
            filters += '&f_TPR=r2592000'; // Last month for larger markets
          }
          
                     // Filtro de país si está especificado
           if (country && country !== 'United States') {
             filters += `&f_C=${encodeURIComponent(country)}`;
           }
          
          const searchUrl = `https://www.linkedin.com/jobs/search/?${filters}&position=1&pageNum=0`;
          
          console.log(`📄 Buscando LinkedIn: ${keyword} en ${country}`);
          console.log(`🎯 Filtros: ${experienceLevel} level, ${jobType}, ${country}`);
          console.log(`🔗 URL: ${searchUrl}`);
          
          await driver.get(searchUrl);
          await this.intelligentDelay(300, 600);
           
           // Manejar modal de login si aparece - MÚLTIPLES SELECTORES
          try {
            const modalSelectors = [
              'button[aria-label="Cerrar"]',
              'button[aria-label="Close"]',
              '.artdeco-modal__dismiss',
              '.artdeco-modal__close',
              '[data-test-modal-close-btn]',
              '.artdeco-modal__dismiss button',
              '.artdeco-modal__close button',
              'button[data-control-name="modal.dismiss"]',
              '.artdeco-modal__dismiss .artdeco-button',
              '.artdeco-modal__close .artdeco-button',
              // Selectores específicos para el modal de login
              'button[aria-label="Dismiss"]',
              '.artdeco-modal__dismiss .artdeco-button--secondary',
              '.artdeco-modal__close .artdeco-button--secondary',
              // Selector para la X del modal
              'button[aria-label="Cerrar"] svg',
              'button[aria-label="Close"] svg',
              '.artdeco-modal__dismiss svg',
              '.artdeco-modal__close svg'
            ];
            
            let modalClosed = false;
            for (const selector of modalSelectors) {
              try {
                const modalCloseButton = await driver.findElement(By.css(selector));
                                 await modalCloseButton.click();
                 await this.intelligentDelay(200, 400);
                console.log(`✅ Modal de login cerrado con selector: ${selector}`);
                modalClosed = true;
                break;
              } catch (error) {
                // Continuar con el siguiente selector
              }
            }
            
            if (!modalClosed) {
              console.log('ℹ️ No se encontró modal de login');
            }
          } catch (error) {
            console.log('ℹ️ No se encontró modal de login');
          }

          // Esperar a que carguen los resultados
          let jobElements = [];
          try {
            await driver.wait(until.elementLocated(By.css('.job-search-card, .job-card-container')), 10000);
            
                         // Scroll para cargar más contenido
             console.log('📜 Haciendo scroll para cargar más trabajos...');
             for (let scroll = 0; scroll < 2; scroll++) {
               await this.humanLikeScroll();
               await this.intelligentDelay(300, 500);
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

                     // ANÁLISIS RÁPIDO: Evaluar todos los trabajos primero para seleccionar los mejores
           console.log(`📋 Analizando ${jobElements.length} trabajos para seleccionar los mejores...`);
           
           const quickAnalysis = [];
           for (let i = 0; i < jobElements.length; i++) {
                        try {
              const jobElement = jobElements[i];
              
               // Extracción rápida de datos básicos para análisis
               const quickData = await driver.executeScript(`
                  const element = arguments[0];
                  const data = {
                    title: null,
                    company: null,
                    location: null,
                   url: null,
                   postedTime: null,
                   score: 0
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
                 const companySelectors = ['.job-search-card__subtitle', '.job-card-container__company-name', '.job-card-container__subtitle'];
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
                 
                 // CALCULAR SCORE RÁPIDO basado en título y ubicación
                 const title = data.title ? data.title.toLowerCase() : '';
                 const jobLocation = data.location ? data.location.toLowerCase() : '';
                 
                                   // Score por ubicación - más flexible para países
                  if (jobLocation.includes('remoto') || jobLocation.includes('remote')) data.score += 30;
                  else if (jobLocation.includes('híbrido') || jobLocation.includes('hybrid')) data.score += 25;
                  else if (jobLocation.includes('costa rica') || jobLocation.includes('costarica')) data.score += 20;
                  else if (jobLocation.includes('españa') || jobLocation.includes('spain')) data.score += 20;
                  else if (jobLocation.includes('méxico') || jobLocation.includes('mexico')) data.score += 20;
                  else if (jobLocation.includes('argentina')) data.score += 20;
                  else if (jobLocation.includes('colombia')) data.score += 20;
                  else if (jobLocation.includes('chile')) data.score += 20;
                  else if (jobLocation.includes('perú') || jobLocation.includes('peru')) data.score += 20;
                  else if (jobLocation.includes('united states') || jobLocation.includes('usa')) data.score += 15;
                  else if (jobLocation.includes('united kingdom') || jobLocation.includes('uk')) data.score += 15;
                 
                 // Score por título relevante
                 const relevantKeywords = ['desarrollador', 'developer', 'ingeniero', 'engineer', 'programador', 'programmer', 'software', 'frontend', 'backend', 'full stack', 'fullstack', 'web', 'mobile', 'junior'];
                 const matchingKeywords = relevantKeywords.filter(keyword => title.includes(keyword));
                 data.score += matchingKeywords.length * 10;
                 
                 // Bonus por ser junior
                 if (title.includes('junior')) data.score += 20;
                 
                 // Penalización por senior/lead
                 if (title.includes('senior') || title.includes('lead') || title.includes('manager')) data.score -= 30;
                  
                  return data;
                `, jobElement);
                
               if (quickData.title && quickData.title.trim()) {
                 quickAnalysis.push({
                   ...quickData,
                   element: jobElement,
                   index: i
                 });
               }
               
             } catch (error) {
               console.log(`⚠️ Error en análisis rápido del trabajo ${i}: ${error.message}`);
             }
           }
           
           // Ordenar por score y seleccionar los mejores
           quickAnalysis.sort((a, b) => b.score - a.score);
           const bestJobs = quickAnalysis.slice(0, limit);
           
           console.log(`✅ Seleccionados ${bestJobs.length} trabajos con mejor score de ${quickAnalysis.length} analizados`);
           console.log(`📊 Rango de scores: ${bestJobs[bestJobs.length - 1]?.score || 0} - ${bestJobs[0]?.score || 0}`);
          
                                // PROCESAR SOLO LOS MEJORES TRABAJOS SELECCIONADOS
           for (let i = 0; i < bestJobs.length; i++) {
             try {
               const bestJob = bestJobs[i];
               const jobElement = bestJob.element;
               
               console.log(`🏆 Procesando trabajo ${i + 1}/${bestJobs.length} - Score: ${bestJob.score} - ${bestJob.title}`);
               
               // Usar datos del análisis rápido para mayor velocidad
               const { title, company, location, url, postedTime } = bestJob;
               
               // Validar datos mínimos
              if (!title || title.trim() === '') {
                console.log(`⏭️ Saltando trabajo ${i}: sin título válido`);
                continue;
              }
              
              // Usar valores por defecto si falta información
               const cleanTitle = title.trim();
               let cleanCompany = (company || 'Empresa no especificada').trim();
               const cleanLocation = (location || 'Ubicación no especificada').trim();
               const cleanUrl = (url || '#').trim();
               const cleanPostedTime = postedTime || 'Hace 1 día';
               
               // INTENTAR EXTRAER EMPRESA DE LA URL SI NO SE ENCONTRÓ
               if (cleanCompany === 'Empresa no especificada' && cleanUrl && cleanUrl !== '#') {
                 try {
                   const urlMatch = cleanUrl.match(/at-([^?]+)/);
                   if (urlMatch && urlMatch[1]) {
                     const companyFromUrl = urlMatch[1]
                       .replace(/-/g, ' ')
                       .replace(/\b\w/g, l => l.toUpperCase())
                       .replace(/\s+/g, ' ')
                       .replace(/\d+/g, '') // Quitar números
                       .replace(/\s+/g, ' ') // Limpiar espacios extra
                       .trim();
                     
                     if (companyFromUrl && companyFromUrl.length > 0) {
                       cleanCompany = companyFromUrl;
                       console.log(`  🏢 Empresa extraída de URL: ${cleanCompany}`);
                     }
                   }
                 } catch (error) {
                   console.log(`  ⚠️ Error extrayendo empresa de URL: ${error.message}`);
                 }
               }

                             // EXTRACCIÓN COMPLETA: Obtener todos los datos detallados
               let jobDescription = '';
               let jobRequirements = {
                 skills: [],
                 experience: '',
                 education: '',
                 seniority: 'junior'
               };
 
               try {
                 console.log(`  🔍 Obteniendo detalles completos para: ${cleanTitle}`);
                 
                 // Hacer clic en el trabajo usando JavaScript para evitar problemas de interactividad
                 await driver.executeScript("arguments[0].click();", jobElement);
                 await this.intelligentDelay(300, 500);
                 
                 // Esperar a que cargue el panel derecho con los detalles
                 try {
                   await driver.wait(until.elementLocated(By.css('.job-view-layout .job-view-container, .job-details-jobs-unified-top-card, .job-details-container, .job-details-jobs-unified-top-card__content')), 2000);
                   console.log(`  ✅ Panel de detalles cargado para: ${cleanTitle}`);
                 } catch (error) {
                   console.log(`  ⚠️ No se pudo encontrar el panel de detalles para: ${cleanTitle}`);
                 }
                 
                 // Hacer clic en "Ver más" si existe para obtener descripción completa
                 try {
                   const showMoreSelectors = [
                     'button[aria-label*="Ver más"]',
                     'button[aria-label*="Show more"]',
                     '.show-more-less-html__button--more',
                     'button[aria-label*="ver más"]',
                     'button[aria-label*="show more"]',
                     '.show-more-less-html__button',
                     'button:contains("Ver más")',
                     'button:contains("Show more")'
                   ];
                   
                   for (const selector of showMoreSelectors) {
                     try {
                       const showMoreButton = await driver.findElement(By.css(selector));
                       await showMoreButton.click();
                       await this.intelligentDelay(200, 300);
                       console.log(`  ✅ Botón "Ver más" clickeado para: ${cleanTitle}`);
                       break;
                     } catch (error) {
                       // Continuar con el siguiente selector
                     }
                   }
                 } catch (error) {
                   console.log(`  ℹ️ No se encontró botón "Ver más" para: ${cleanTitle}`);
                 }
                 
                 // Extraer descripción completa del panel derecho
                 const detailedData = await driver.executeScript(`
                   const data = {
                     description: '',
                     company: '',
                     requirements: {
                       skills: [],
                       experience: '',
                       education: '',
                       seniority: 'junior'
                     }
                   };
                   
                   // Intentar extraer el nombre de la empresa del panel de detalles
                   const companySelectors = [
                     '.job-details-jobs-unified-top-card__company-name',
                     '.job-details-jobs-unified-top-card__company',
                     '.job-details-jobs-unified-top-card__content .job-details-jobs-unified-top-card__company-name',
                     '.job-details-jobs-unified-top-card__content .job-details-jobs-unified-top-card__company',
                     '.job-view-layout .job-view-container .job-details-jobs-unified-top-card__company-name',
                     '.job-details-container .job-details-jobs-unified-top-card__company-name',
                     // Selectores adicionales para el nombre de la empresa
                     '.job-details-jobs-unified-top-card__content h3',
                     '.job-details-jobs-unified-top-card__content h4',
                     '.job-details-jobs-unified-top-card__content .company-name',
                     '.job-details-jobs-unified-top-card__content .company',
                     // Selectores genéricos
                     '.job-details-jobs-unified-top-card__content [class*="company"]',
                     '.job-details-jobs-unified-top-card__content [class*="Company"]'
                   ];
                   
                   for (const selector of companySelectors) {
                     const companyEl = document.querySelector(selector);
                     if (companyEl && companyEl.textContent.trim()) {
                       data.company = companyEl.textContent.trim();
                       break;
                     }
                   }
                   
                   // Buscar descripción del trabajo con múltiples selectores
                   const descSelectors = [
                     '.job-description',
                     '.job-details-jobs-unified-top-card__job-description',
                     '.job-view-layout .job-view-container .job-description',
                     '.job-details-container .job-description',
                     '.show-more-less-html__markup',
                     '.job-details-jobs-unified-top-card__content',
                     '.job-details-jobs-unified-top-card__content .job-description',
                     '.job-details-jobs-unified-top-card__content .show-more-less-html__markup',
                     '.job-details-jobs-unified-top-card__content .job-details-jobs-unified-top-card__job-description',
                     '.job-details-jobs-unified-top-card__content .job-details-jobs-unified-top-card__content',
                     '.job-details-jobs-unified-top-card__content .job-details-jobs-unified-top-card__content .job-description',
                     '.job-details-jobs-unified-top-card__content .job-details-jobs-unified-top-card__content .show-more-less-html__markup',
                     // Selectores adicionales para el contenido expandido
                     '.show-more-less-html__markup .job-description',
                     '.show-more-less-html__markup .job-details-jobs-unified-top-card__job-description',
                     '.show-more-less-html__markup .show-more-less-html__markup',
                     // Selector general para el contenido del panel derecho
                     '.job-details-jobs-unified-top-card__content'
                   ];
                   
                   for (const selector of descSelectors) {
                     const descEl = document.querySelector(selector);
                     if (descEl && descEl.textContent.trim()) {
                       data.description = descEl.textContent.trim();
                       break;
                     }
                   }
                   
                   // Si no se encontró descripción, intentar con el contenido general del panel derecho
                   if (!data.description) {
                     const rightPanel = document.querySelector('.job-details-jobs-unified-top-card__content, .job-view-layout .job-view-container, .job-details-container');
                     if (rightPanel) {
                       data.description = rightPanel.textContent.trim();
                     }
                   }
                   
                   // Extraer habilidades del texto de la descripción
                   const descText = data.description.toLowerCase();
                   const commonSkills = [
                     'javascript', 'react', 'node.js', 'python', 'java', 'html', 'css', 'sql', 'git', 'docker', 
                     'aws', 'azure', 'mongodb', 'mysql', 'postgresql', 'angular', 'vue', 'typescript', 'php', 
                     'c#', '.net', 'spring', 'express', 'django', 'flask', 'redux', 'jest', 'webpack', 'babel',
                     'hibernate', 'querydsl', 'soap', 'rest', 'jira', 'jenkins', 'svn', 'opendjk', 'spring framework',
                     'junit', 'maven', 'gradle', 'tomcat', 'wildfly', 'jboss', 'eclipse', 'intellij', 'vscode',
                     'kubernetes', 'terraform', 'ansible', 'puppet', 'chef', 'elasticsearch', 'redis', 'rabbitmq',
                     'kafka', 'apache', 'nginx', 'linux', 'windows', 'macos', 'agile', 'scrum', 'kanban', 'tdd',
                     'bdd', 'ci/cd', 'devops', 'microservices', 'api', 'graphql', 'websocket', 'oauth', 'jwt'
                   ];
                   
                   data.requirements.skills = commonSkills.filter(skill => descText.includes(skill));
                   
                   // Detectar nivel de experiencia
                   if (descText.includes('senior') || descText.includes('lead') || descText.includes('manager')) {
                     data.requirements.seniority = 'senior';
                   } else if (descText.includes('mid') || descText.includes('intermediate')) {
                     data.requirements.seniority = 'mid';
                   } else {
                     data.requirements.seniority = 'junior';
                   }
                   
                   return data;
                 `);
                 
                 jobDescription = detailedData.description;
                 jobRequirements = detailedData.requirements;
                 
                 // Usar el nombre de la empresa del panel de detalles si está disponible
                 if (detailedData.company && detailedData.company.trim()) {
                   const detailedCompany = detailedData.company.trim();
                   console.log(`  🏢 Empresa extraída del panel: ${detailedCompany}`);
                   // Actualizar el nombre de la empresa si se encontró en el panel de detalles
                   if (detailedCompany !== cleanCompany && detailedCompany !== 'Empresa no especificada') {
                     cleanCompany = detailedCompany;
                   }
                 }
                 
                 console.log(`  📄 Descripción extraída: ${jobDescription.length} caracteres`);
                 console.log(`  🛠️ Habilidades detectadas: ${jobRequirements.skills.join(', ')}`);
                 
               } catch (error) {
                 console.log(`  ⚠️ Error obteniendo detalles completos: ${error.message}`);
               }

                             // Filtrar trabajos relevantes según el país del usuario
               const jobLocation = cleanLocation.toLowerCase();
               const userCountry = country.toLowerCase();
               
               // Determinar si el trabajo es relevante para el país del usuario
               let isRelevantJob = false;
               let isExcluded = false;
               
               if (userCountry === 'spain') {
                 isRelevantJob = jobLocation.includes('madrid') || 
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
               } else if (userCountry === 'mexico') {
                 isRelevantJob = jobLocation.includes('méxico') || 
                                jobLocation.includes('mexico') ||
                                jobLocation.includes('ciudad de méxico') ||
                                jobLocation.includes('cdmx') ||
                                jobLocation.includes('guadalajara') ||
                                jobLocation.includes('monterrey') ||
                                jobLocation.includes('remoto') ||
                                jobLocation.includes('remote') ||
                                jobLocation.includes('híbrido') ||
                                jobLocation.includes('hybrid');
               } else if (userCountry === 'argentina') {
                 isRelevantJob = jobLocation.includes('argentina') ||
                                jobLocation.includes('buenos aires') ||
                                jobLocation.includes('córdoba') ||
                                jobLocation.includes('rosario') ||
                                jobLocation.includes('remoto') ||
                                jobLocation.includes('remote') ||
                                jobLocation.includes('híbrido') ||
                                jobLocation.includes('hybrid');
               } else if (userCountry === 'colombia') {
                 isRelevantJob = jobLocation.includes('colombia') ||
                                jobLocation.includes('bogotá') ||
                                jobLocation.includes('bogota') ||
                                jobLocation.includes('medellín') ||
                                jobLocation.includes('medellin') ||
                                jobLocation.includes('cali') ||
                                jobLocation.includes('remoto') ||
                                jobLocation.includes('remote') ||
                                jobLocation.includes('híbrido') ||
                                jobLocation.includes('hybrid');
               } else if (userCountry === 'chile') {
                 isRelevantJob = jobLocation.includes('chile') ||
                                jobLocation.includes('santiago') ||
                                jobLocation.includes('valparaíso') ||
                                jobLocation.includes('valparaiso') ||
                                jobLocation.includes('remoto') ||
                                jobLocation.includes('remote') ||
                                jobLocation.includes('híbrido') ||
                                jobLocation.includes('hybrid');
               } else if (userCountry === 'peru') {
                 isRelevantJob = jobLocation.includes('perú') ||
                                jobLocation.includes('peru') ||
                                jobLocation.includes('lima') ||
                                jobLocation.includes('arequipa') ||
                                jobLocation.includes('remoto') ||
                                jobLocation.includes('remote') ||
                                jobLocation.includes('híbrido') ||
                                jobLocation.includes('hybrid');
               } else if (userCountry === 'united states') {
                 isRelevantJob = jobLocation.includes('united states') ||
                                               jobLocation.includes('usa') ||
                                jobLocation.includes('new york') ||
                                jobLocation.includes('california') ||
                                jobLocation.includes('texas') ||
                                jobLocation.includes('florida') ||
                                jobLocation.includes('remote') ||
                                jobLocation.includes('hybrid');
               } else if (userCountry === 'united kingdom') {
                 isRelevantJob = jobLocation.includes('united kingdom') ||
                                               jobLocation.includes('uk') ||
                                jobLocation.includes('london') ||
                                jobLocation.includes('manchester') ||
                                jobLocation.includes('birmingham') ||
                                jobLocation.includes('remote') ||
                                jobLocation.includes('hybrid');
               } else {
                 // Para otros países, ser más permisivo
                 isRelevantJob = jobLocation.includes(userCountry) ||
                                jobLocation.includes('remoto') ||
                                jobLocation.includes('remote') ||
                                jobLocation.includes('híbrido') ||
                                jobLocation.includes('hybrid');
               }
               
               // Excluir trabajos de países completamente diferentes
               const excludedCountries = ['united states', 'usa', 'canada', 'uk', 'united kingdom', 'france', 'germany', 'italy', 'netherlands'];
               isExcluded = excludedCountries.some(excludedCountry => 
                 jobLocation.includes(excludedCountry) && !jobLocation.includes(userCountry)
               );
              
                             if (isRelevantJob && !isExcluded) {
                                // Extraer país de la ubicación
                                const extractedCountry = this.extractCountryFromLocation(cleanLocation, country);
                                
                                jobs.push({
                  title: cleanTitle,
                  company: cleanCompany,
                  location: cleanLocation,
                  country: extractedCountry,
                  url: cleanUrl,
                                  source: 'LinkedIn',
                                  keyword: keyword,
                  postedTime: cleanPostedTime,
                                  salary: null,
                  isLocal: this.isLocationNearby(cleanLocation, location),
                  priority: this.isLocationNearby(cleanLocation, location) ? 1 : 2,
                  requirements: jobRequirements,
                  description: jobDescription,
                  jobType: 'Tiempo completo'
                });
                
                                 console.log(`✅ LinkedIn: ${cleanTitle} en ${cleanCompany} (${cleanLocation})`);
                              } else if (isExcluded) {
                 console.log(`🚫 Excluido: ${cleanTitle} en ${cleanCompany} (${cleanLocation}) - país excluido`);
                              } else {
                 console.log(`⏭️ Saltando: ${cleanTitle} en ${cleanCompany} (${cleanLocation}) - no es relevante para ${country}`);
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

  extractCountryFromLocation(location, defaultCountry) {
    const loc = location.toLowerCase();
    
    // Mapeo de países basado en la ubicación
    if (loc.includes('costa rica') || loc.includes('costarica') || loc.includes('san josé') || loc.includes('san jose')) {
      return 'Costa Rica';
    } else if (loc.includes('españa') || loc.includes('spain') || loc.includes('madrid') || loc.includes('barcelona')) {
      return 'Spain';
    } else if (loc.includes('méxico') || loc.includes('mexico') || loc.includes('ciudad de méxico') || loc.includes('cdmx')) {
      return 'Mexico';
    } else if (loc.includes('argentina') || loc.includes('buenos aires')) {
      return 'Argentina';
    } else if (loc.includes('colombia') || loc.includes('bogotá') || loc.includes('bogota')) {
      return 'Colombia';
    } else if (loc.includes('chile') || loc.includes('santiago')) {
      return 'Chile';
    } else if (loc.includes('perú') || loc.includes('peru') || loc.includes('lima')) {
      return 'Peru';
    } else if (loc.includes('united states') || loc.includes('usa') || loc.includes('new york') || loc.includes('california')) {
      return 'United States';
    } else if (loc.includes('united kingdom') || loc.includes('uk') || loc.includes('london')) {
      return 'United Kingdom';
    } else if (loc.includes('remoto') || loc.includes('remote')) {
      // Para trabajos remotos, usar el país del usuario
      return defaultCountry;
    } else {
      // Si no se puede determinar, usar el país por defecto
      return defaultCountry;
    }
  }
}

module.exports = new SeleniumJobScraper();
