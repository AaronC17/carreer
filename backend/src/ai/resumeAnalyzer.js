const OpenAI = require('openai');
const { AppError } = require('../middleware/errorHandler');

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

class ResumeAnalyzer {
  constructor() {
    this.openai = openai;
  }

  // Extract structured data from resume text
  async extractResumeData(resumeText) {
    try {
      const prompt = `
        Analiza el siguiente CV y extrae la información estructurada en formato JSON.
        
        Reglas:
        - Extrae roles, logros cuantificados, habilidades técnicas y blandas
        - Identifica años de experiencia y nivel de seniority
        - Incluye educación, certificaciones e idiomas
        - Usa métricas específicas cuando estén disponibles
        
        CV:
        ${resumeText}
        
        Devuelve solo un JSON válido con esta estructura:
        {
          "personal_info": {
            "name": "string",
            "email": "string",
            "phone": "string",
            "location": "string"
          },
          "summary": "string",
          "experience": [
            {
              "title": "string",
              "company": "string",
              "duration": "string",
              "achievements": ["string"],
              "technologies": ["string"]
            }
          ],
          "skills": {
            "technical": ["string"],
            "soft": ["string"],
            "languages": ["string"]
          },
          "education": [
            {
              "degree": "string",
              "institution": "string",
              "year": "number"
            }
          ],
          "certifications": [
            {
              "name": "string",
              "issuer": "string",
              "year": "number"
            }
          ],
          "seniority": "junior|mid|senior|lead|executive",
          "experience_years": "number"
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'Eres un experto en análisis de CVs. Extrae información estructurada de manera precisa y consistente.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.1,
        max_tokens: 2000
      });

      const extractedData = JSON.parse(response.choices[0].message.content);
      return extractedData;
    } catch (error) {
      console.error('Error extracting resume data:', error);
      throw new AppError('Failed to analyze resume', 500, 'AI Analysis Error');
    }
  }

  // Score resume quality
  async scoreResume(resumeData) {
    try {
      const prompt = `
        Evalúa la calidad del siguiente CV y asigna un puntaje del 0-100.
        
        Criterios de evaluación:
        - Claridad y estructura (20 puntos)
        - Logros cuantificados (25 puntos)
        - Relevancia de experiencia (20 puntos)
        - Habilidades técnicas (20 puntos)
        - Presentación profesional (15 puntos)
        
        CV:
        ${JSON.stringify(resumeData, null, 2)}
        
        Devuelve un JSON con:
        {
          "score": number (0-100),
          "feedback": {
            "strengths": ["string"],
            "weaknesses": ["string"],
            "recommendations": ["string"]
          },
          "breakdown": {
            "clarity_structure": number,
            "quantified_achievements": number,
            "experience_relevance": number,
            "technical_skills": number,
            "professional_presentation": number
          }
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'Eres un experto en evaluación de CVs con años de experiencia en reclutamiento.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1000
      });

      const scoring = JSON.parse(response.choices[0].message.content);
      return scoring;
    } catch (error) {
      console.error('Error scoring resume:', error);
      throw new AppError('Failed to score resume', 500, 'AI Scoring Error');
    }
  }

  // Optimize resume for specific job
  async optimizeResume(resumeData, jobDescription) {
    try {
      const prompt = `
        Optimiza el siguiente CV para la vacante específica.
        
        CV actual:
        ${JSON.stringify(resumeData, null, 2)}
        
        Descripción de la vacante:
        ${jobDescription}
        
        Reglas de optimización:
        - Mantén la veracidad de la información
        - Destaca experiencias relevantes para la vacante
        - Incluye palabras clave del job description
        - Mejora la cuantificación de logros
        - Optimiza para ATS (Applicant Tracking System)
        - Mantén formato profesional y legible
        
        Devuelve el CV optimizado en el mismo formato JSON.
      `;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'Eres un experto en optimización de CVs para posiciones específicas.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.2,
        max_tokens: 3000
      });

      const optimizedResume = JSON.parse(response.choices[0].message.content);
      return optimizedResume;
    } catch (error) {
      console.error('Error optimizing resume:', error);
      throw new AppError('Failed to optimize resume', 500, 'AI Optimization Error');
    }
  }

  // Generate cover letter
  async generateCoverLetter(resumeData, jobDescription, style = 'professional') {
    try {
      const stylePrompts = {
        professional: 'formal y corporativo',
        creative: 'dinámico y creativo',
        concise: 'conciso y directo',
        executive: 'ejecutivo y estratégico'
      };

      const prompt = `
        Genera una carta de presentación ${stylePrompts[style]} para la siguiente vacante.
        
        Perfil del candidato:
        ${JSON.stringify(resumeData, null, 2)}
        
        Descripción de la vacante:
        ${jobDescription}
        
        Requisitos:
        - Máximo 350 palabras
        - Tono ${stylePrompts[style]}
        - Incluye logros cuantificados relevantes
        - Menciona habilidades específicas que coinciden con la vacante
        - Evita clichés y lenguaje genérico
        - Estructura: Introducción, Experiencia relevante, Por qué la empresa, Cierre
        
        Devuelve solo el texto de la carta de presentación.
      `;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'Eres un experto en redacción de cartas de presentación persuasivas.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.4,
        max_tokens: 800
      });

      return response.choices[0].message.content;
    } catch (error) {
      console.error('Error generating cover letter:', error);
      throw new AppError('Failed to generate cover letter', 500, 'AI Generation Error');
    }
  }

  // Analyze skill gaps
  async analyzeSkillGaps(resumeData, jobDescription) {
    try {
      const prompt = `
        Analiza las brechas de habilidades entre el candidato y la vacante.
        
        Perfil del candidato:
        ${JSON.stringify(resumeData, null, 2)}
        
        Descripción de la vacante:
        ${jobDescription}
        
        Identifica:
        1. Habilidades faltantes críticas
        2. Habilidades que necesitan mejora
        3. Cursos/certificaciones recomendados
        4. Tiempo estimado para adquirir las habilidades
        
        Devuelve un JSON con:
        {
          "critical_gaps": [
            {
              "skill": "string",
              "importance": "high|medium|low",
              "recommended_courses": ["string"],
              "estimated_time": "string"
            }
          ],
          "improvement_areas": [
            {
              "skill": "string",
              "current_level": "string",
              "target_level": "string",
              "recommendations": ["string"]
            }
          ],
          "overall_match_percentage": number
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'Eres un experto en análisis de brechas de habilidades y desarrollo profesional.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.2,
        max_tokens: 1500
      });

      const skillGaps = JSON.parse(response.choices[0].message.content);
      return skillGaps;
    } catch (error) {
      console.error('Error analyzing skill gaps:', error);
      throw new AppError('Failed to analyze skill gaps', 500, 'AI Analysis Error');
    }
  }

  // Generate career roadmap
  async generateCareerRoadmap(resumeData, targetRole, targetCompany = null) {
    try {
      const prompt = `
        Genera un roadmap de carrera para alcanzar el rol objetivo.
        
        Perfil actual:
        ${JSON.stringify(resumeData, null, 2)}
        
        Rol objetivo: ${targetRole}
        ${targetCompany ? `Empresa objetivo: ${targetCompany}` : ''}
        
        Crea un plan detallado con:
        1. Milestones trimestrales
        2. Habilidades a desarrollar
        3. Cursos y certificaciones específicos
        4. Proyectos recomendados
        5. Networking y mentoría
        
        Devuelve un JSON con:
        {
          "target_role": "string",
          "timeline_months": number,
          "milestones": [
            {
              "quarter": "Q1 2024",
              "focus_areas": ["string"],
              "skills_to_develop": ["string"],
              "courses": ["string"],
              "projects": ["string"],
              "success_metrics": ["string"]
            }
          ],
          "recommended_certifications": [
            {
              "name": "string",
              "issuer": "string",
              "timeline": "string",
              "cost": "string"
            }
          ],
          "networking_goals": ["string"],
          "estimated_timeline": "string"
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'Eres un coach de carrera experto en planificación profesional y desarrollo de habilidades.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 2000
      });

      const roadmap = JSON.parse(response.choices[0].message.content);
      return roadmap;
    } catch (error) {
      console.error('Error generating career roadmap:', error);
      throw new AppError('Failed to generate career roadmap', 500, 'AI Roadmap Error');
    }
  }
}

module.exports = new ResumeAnalyzer();
