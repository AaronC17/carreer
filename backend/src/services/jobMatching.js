const aiAnalysisService = require('./aiAnalysis');

class JobMatchingService {
  constructor() {
    this.matchCache = new Map();
  }

  // Calculate match score between resume and job
  async calculateMatchScore(resume, job) {
    try {
      const cacheKey = `${resume._id}-${job._id}`;
      
      // Check cache first
      if (this.matchCache.has(cacheKey)) {
        return this.matchCache.get(cacheKey);
      }

      const matchScore = {
        overall: 0,
        skills: 0,
        experience: 0,
        education: 0,
        location: 0,
        salary: 0,
        details: {
          matchedSkills: [],
          missingSkills: [],
          experienceMatch: '',
          educationMatch: '',
          recommendations: []
        }
      };

      // Skills matching (40% weight)
      if (resume.analysis?.skills && job.requirements?.skills) {
        const resumeSkills = resume.analysis.skills.map(s => s.name.toLowerCase());
        const jobSkills = job.requirements.skills.map(s => s.toLowerCase());
        
        const matchedSkills = resumeSkills.filter(skill => 
          jobSkills.some(jobSkill => 
            jobSkill.includes(skill) || skill.includes(jobSkill)
          )
        );
        
        const missingSkills = jobSkills.filter(jobSkill => 
          !resumeSkills.some(skill => 
            jobSkill.includes(skill) || skill.includes(jobSkill)
          )
        );
        
        matchScore.skills = (matchedSkills.length / jobSkills.length) * 100;
        matchScore.details.matchedSkills = matchedSkills;
        matchScore.details.missingSkills = missingSkills;
      }

      // Experience matching (25% weight)
      if (resume.analysis?.experience && job.requirements?.experience) {
        const resumeExp = resume.analysis.experience.length;
        const jobExp = this.parseExperienceLevel(job.requirements.experience);
        
        if (resumeExp >= jobExp) {
          matchScore.experience = 100;
        } else if (resumeExp >= jobExp * 0.7) {
          matchScore.experience = 80;
        } else if (resumeExp >= jobExp * 0.5) {
          matchScore.experience = 60;
        } else {
          matchScore.experience = 30;
        }
        
        matchScore.details.experienceMatch = `${resumeExp} años vs ${jobExp} años requeridos`;
      }

      // Education matching (15% weight)
      if (resume.analysis?.education && job.requirements?.education) {
        const hasEducation = resume.analysis.education.length > 0;
        const requiresEducation = job.requirements.education.toLowerCase().includes('ingeniería') || 
                                 job.requirements.education.toLowerCase().includes('grado');
        
        if (hasEducation && requiresEducation) {
          matchScore.education = 100;
        } else if (hasEducation) {
          matchScore.education = 80;
        } else if (requiresEducation) {
          matchScore.education = 40;
        } else {
          matchScore.education = 70;
        }
        
        matchScore.details.educationMatch = hasEducation ? 'Tiene educación formal' : 'Sin educación formal';
      }

      // Location matching (10% weight)
      if (job.location) {
        // Simple location matching - can be enhanced
        matchScore.location = 80; // Default score
      }

      // Salary matching (10% weight)
      if (job.compensation) {
        // Simple salary matching - can be enhanced
        matchScore.salary = 70; // Default score
      }

      // Calculate overall score
      matchScore.overall = Math.round(
        (matchScore.skills * 0.4) +
        (matchScore.experience * 0.25) +
        (matchScore.education * 0.15) +
        (matchScore.location * 0.1) +
        (matchScore.salary * 0.1)
      );

      // Generate AI-powered recommendations
      matchScore.details.recommendations = await this.generateRecommendations(resume, job, matchScore);

      // Cache the result
      this.matchCache.set(cacheKey, matchScore);

      return matchScore;

    } catch (error) {
      console.error('❌ Error calculating match score:', error);
      return {
        overall: 0,
        skills: 0,
        experience: 0,
        education: 0,
        location: 0,
        salary: 0,
        details: {
          matchedSkills: [],
          missingSkills: [],
          experienceMatch: 'Error en cálculo',
          educationMatch: 'Error en cálculo',
          recommendations: ['Error en análisis de matching']
        }
      };
    }
  }

  // Parse experience level from string
  parseExperienceLevel(experienceStr) {
    const text = experienceStr.toLowerCase();
    
    if (text.includes('0-2') || text.includes('junior')) return 1;
    if (text.includes('1-3')) return 2;
    if (text.includes('2-4')) return 3;
    if (text.includes('3-5')) return 4;
    if (text.includes('5+') || text.includes('senior')) return 6;
    
    return 2; // Default to 2 years
  }

  // Generate AI-powered recommendations
  async generateRecommendations(resume, job, matchScore) {
    try {
      const recommendations = [];
      
      // Skills recommendations
      if (matchScore.details.missingSkills.length > 0) {
        recommendations.push(
          `Desarrolla habilidades en: ${matchScore.details.missingSkills.slice(0, 3).join(', ')}`
        );
      }
      
      // Experience recommendations
      if (matchScore.experience < 70) {
        recommendations.push(
          'Considera buscar experiencia adicional o proyectos personales para fortalecer tu perfil'
        );
      }
      
      // Education recommendations
      if (matchScore.education < 60) {
        recommendations.push(
          'Considera obtener certificaciones o educación adicional en el campo'
        );
      }
      
      // Overall recommendations
      if (matchScore.overall < 50) {
        recommendations.push(
          'Este trabajo puede requerir más experiencia. Considera posiciones junior o de entrada'
        );
      } else if (matchScore.overall > 80) {
        recommendations.push(
          '¡Excelente match! Tu perfil se alinea muy bien con este puesto'
        );
      }
      
      return recommendations;
      
    } catch (error) {
      console.error('❌ Error generating recommendations:', error);
      return ['Error generando recomendaciones'];
    }
  }

  // Find best matches for a resume
  async findBestMatches(resume, jobs, limit = 10) {
    try {
      console.log(`🔍 Finding best matches for resume: ${resume.originalName}`);
      
      const matches = [];
      
      for (const job of jobs) {
        const matchScore = await this.calculateMatchScore(resume, job);
        
        matches.push({
          job: job,
          matchScore: matchScore,
          resumeId: resume._id
        });
      }
      
      // Sort by overall score and return top matches
      const sortedMatches = matches
        .sort((a, b) => b.matchScore.overall - a.matchScore.overall)
        .slice(0, limit);
      
      console.log(`✅ Found ${sortedMatches.length} best matches`);
      return sortedMatches;
      
    } catch (error) {
      console.error('❌ Error finding best matches:', error);
      return [];
    }
  }

  // Batch match multiple resumes with jobs
  async batchMatch(resumes, jobs, limit = 5) {
    try {
      console.log(`🚀 Starting batch matching for ${resumes.length} resumes and ${jobs.length} jobs`);
      
      const allMatches = [];
      
      for (const resume of resumes) {
        const matches = await this.findBestMatches(resume, jobs, limit);
        allMatches.push(...matches);
      }
      
      // Group by job and find best candidates
      const jobMatches = {};
      
      allMatches.forEach(match => {
        const jobId = match.job._id;
        if (!jobMatches[jobId]) {
          jobMatches[jobId] = [];
        }
        jobMatches[jobId].push(match);
      });
      
      // Sort candidates for each job
      Object.keys(jobMatches).forEach(jobId => {
        jobMatches[jobId].sort((a, b) => b.matchScore.overall - a.matchScore.overall);
      });
      
      console.log(`✅ Batch matching completed. Found matches for ${Object.keys(jobMatches).length} jobs`);
      return jobMatches;
      
    } catch (error) {
      console.error('❌ Error in batch matching:', error);
      return {};
    }
  }

  // Get personalized job recommendations
  async getPersonalizedRecommendations(userId, resumes, jobs, limit = 10) {
    try {
      console.log(`🎯 Getting personalized recommendations for user: ${userId}`);
      
      const recommendations = [];
      
      // Get best matches for each resume
      for (const resume of resumes) {
        const matches = await this.findBestMatches(resume, jobs, Math.floor(limit / resumes.length));
        recommendations.push(...matches);
      }
      
      // Deduplicate and sort by score
      const uniqueRecommendations = this.deduplicateRecommendations(recommendations);
      const sortedRecommendations = uniqueRecommendations
        .sort((a, b) => b.matchScore.overall - a.matchScore.overall)
        .slice(0, limit);
      
      console.log(`✅ Generated ${sortedRecommendations.length} personalized recommendations`);
      return sortedRecommendations;
      
    } catch (error) {
      console.error('❌ Error getting personalized recommendations:', error);
      return [];
    }
  }

  // Deduplicate recommendations
  deduplicateRecommendations(recommendations) {
    const seen = new Set();
    return recommendations.filter(rec => {
      const key = `${rec.job._id}-${rec.resumeId}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  // Clear cache
  clearCache() {
    this.matchCache.clear();
    console.log('🧹 Match cache cleared');
  }
}

module.exports = new JobMatchingService();


