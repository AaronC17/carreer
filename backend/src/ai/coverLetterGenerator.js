const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Generate a cover letter using AI
 * @param {Object} params - Generation parameters
 * @param {Object} params.job - Job information
 * @param {Object} params.resume - Resume information
 * @param {Object} params.user - User information
 * @param {Object} params.style - Style preferences
 * @param {Object} params.personalization - Personalization data
 * @param {Object} params.settings - Generation settings
 * @returns {Object} Generated cover letter data
 */
async function generateCoverLetter({ job, resume, user, style, personalization, settings }) {
  try {
    // Prepare context for AI
    const context = buildContext({ job, resume, user, style, personalization });
    
    // Build the prompt
    const prompt = buildGenerationPrompt(context, settings);
    
    // Generate cover letter
    const completion = await openai.chat.completions.create({
      model: settings.model || 'gpt-4',
      messages: [
        {
          role: 'system',
          content: `You are an expert career coach and cover letter writer. Generate professional, personalized cover letters that match job requirements and highlight relevant experience. Focus on creating compelling, ATS-friendly content that stands out to recruiters.`
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: settings.maxLength || 1000,
      temperature: settings.temperature || 0.7,
      top_p: settings.topP || 0.9,
      frequency_penalty: settings.frequencyPenalty || 0.1,
      presence_penalty: settings.presencePenalty || 0.1
    });

    const generatedText = completion.choices[0].message.content;
    
    // Parse and structure the generated content
    const content = parseCoverLetterContent(generatedText, context);
    
    // Analyze the generated cover letter
    const analysis = await analyzeCoverLetterContent(content, job, resume);
    
    // Determine style characteristics
    const styleAnalysis = analyzeStyle(content.fullText, style);
    
    return {
      content,
      style: {
        ...style,
        ...styleAnalysis
      },
      analysis,
      personalization: {
        companyName: job.company.name,
        jobTitle: job.title,
        recruiterName: personalization.recruiterName,
        specificRequirements: job.requirements.skills,
        companyValues: job.company.values || [],
        industryFocus: job.analysis.industry,
        location: job.location.city
      },
      aiModel: {
        version: '1.0',
        model: settings.model || 'gpt-4',
        parameters: {
          maxTokens: settings.maxLength || 1000,
          temperature: settings.temperature || 0.7,
          topP: settings.topP || 0.9
        },
        tokens: {
          input: completion.usage.prompt_tokens,
          output: completion.usage.completion_tokens,
          total: completion.usage.total_tokens
        }
      }
    };
  } catch (error) {
    console.error('Error generating cover letter:', error);
    throw new Error('Failed to generate cover letter');
  }
}

/**
 * Analyze an existing cover letter
 * @param {Object} coverLetter - Cover letter document
 * @returns {Object} Analysis results
 */
async function analyzeCoverLetter(coverLetter) {
  try {
    const content = coverLetter.content.fullText;
    const job = coverLetter.jobId;
    const resume = coverLetter.resumeId;
    
    // Analyze the content
    const analysis = await analyzeCoverLetterContent(content, job, resume);
    
    return analysis;
  } catch (error) {
    console.error('Error analyzing cover letter:', error);
    throw new Error('Failed to analyze cover letter');
  }
}

/**
 * Build context for cover letter generation
 */
function buildContext({ job, resume, user, style, personalization }) {
  const context = {
    job: {
      title: job.title,
      company: job.company.name,
      description: job.description,
      requirements: job.requirements,
      location: job.location,
      industry: job.analysis?.industry,
      seniority: job.analysis?.seniority
    },
    user: {
      name: user.profile?.firstName + ' ' + user.profile?.lastName,
      experience: user.career?.totalExperience,
      skills: user.skills?.technical.concat(user.skills?.soft || []),
      summary: resume?.parsedData?.summary || user.profile?.summary
    },
    style: {
      tone: style.tone || 'professional',
      length: style.length || 'medium',
      focus: style.focus || 'balanced'
    },
    personalization: personalization || {}
  };

  if (resume) {
    context.resume = {
      experience: resume.parsedData?.experience || [],
      education: resume.parsedData?.education || [],
      skills: resume.parsedData?.skills || [],
      achievements: resume.parsedData?.achievements || []
    };
  }

  return context;
}

/**
 * Build the generation prompt
 */
function buildGenerationPrompt(context, settings) {
  const { job, user, resume, style, personalization } = context;
  
  let prompt = `Generate a professional cover letter for the following position:

JOB DETAILS:
- Position: ${job.title}
- Company: ${job.company}
- Location: ${job.location.city}, ${job.location.country}
- Industry: ${job.industry}
- Seniority Level: ${job.seniority}

JOB REQUIREMENTS:
${job.requirements.skills.map(skill => `- ${skill}`).join('\n')}

CANDIDATE PROFILE:
- Name: ${user.name}
- Experience: ${user.experience} years
- Key Skills: ${user.skills.slice(0, 10).join(', ')}

STYLE REQUIREMENTS:
- Tone: ${style.tone}
- Length: ${style.length}
- Focus: ${style.focus}`;

  if (resume) {
    prompt += `\n\nRELEVANT EXPERIENCE:
${resume.experience.slice(0, 3).map(exp => `- ${exp.title} at ${exp.company} (${exp.duration}): ${exp.description}`).join('\n')}

EDUCATION:
${resume.education.map(edu => `- ${edu.degree} in ${edu.field} from ${edu.institution}`).join('\n')}`;
  }

  if (personalization.companyName) {
    prompt += `\n\nPERSONALIZATION:
- Company Name: ${personalization.companyName}`;
  }

  if (personalization.recruiterName) {
    prompt += `\n- Recruiter Name: ${personalization.recruiterName}`;
  }

  prompt += `\n\nPlease generate a compelling cover letter that:
1. Addresses the specific job requirements
2. Highlights relevant experience and skills
3. Shows enthusiasm for the company and role
4. Is optimized for ATS systems
5. Maintains the specified tone and length
6. Includes a clear call to action

Format the response as a complete cover letter with proper structure.`;

  return prompt;
}

/**
 * Parse generated cover letter content
 */
function parseCoverLetterContent(text, context) {
  // Extract sections from the generated text
  const lines = text.split('\n').filter(line => line.trim());
  
  let content = {
    title: '',
    greeting: '',
    introduction: '',
    body: [],
    conclusion: '',
    closing: '',
    signature: '',
    fullText: text
  };

  let currentSection = 'introduction';
  let bodyParagraphs = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    if (i === 0 && !line.toLowerCase().includes('dear')) {
      content.title = line;
      continue;
    }
    
    if (line.toLowerCase().startsWith('dear')) {
      content.greeting = line;
      continue;
    }
    
    if (line.toLowerCase().includes('sincerely') || line.toLowerCase().includes('best regards')) {
      content.closing = line;
      if (i + 1 < lines.length) {
        content.signature = lines[i + 1].trim();
      }
      break;
    }
    
    if (currentSection === 'introduction' && line.length > 50) {
      content.introduction = line;
      currentSection = 'body';
      continue;
    }
    
    if (currentSection === 'body' && line.length > 30) {
      bodyParagraphs.push(line);
    }
  }

  // Structure body paragraphs
  content.body = bodyParagraphs.map((paragraph, index) => ({
    paragraph,
    focus: determineParagraphFocus(paragraph, context),
    keywords: extractKeywords(paragraph)
  }));

  // Set conclusion
  if (bodyParagraphs.length > 0) {
    content.conclusion = bodyParagraphs[bodyParagraphs.length - 1];
  }

  return content;
}

/**
 * Analyze cover letter content
 */
async function analyzeCoverLetterContent(content, job, resume) {
  try {
    const analysis = {
      wordCount: content.fullText.split(/\s+/).length,
      readingTime: Math.ceil(content.fullText.split(/\s+/).length / 200),
      keywords: await analyzeKeywords(content.fullText, job),
      atsOptimization: await analyzeATSOptimization(content.fullText, job),
      sentiment: await analyzeSentiment(content.fullText),
      structure: analyzeStructure(content)
    };

    return analysis;
  } catch (error) {
    console.error('Error analyzing cover letter content:', error);
    return getDefaultAnalysis();
  }
}

/**
 * Analyze keywords
 */
async function analyzeKeywords(text, job) {
  const jobKeywords = job.requirements.skills || [];
  const textLower = text.toLowerCase();
  
  const usedKeywords = jobKeywords.filter(keyword => 
    textLower.includes(keyword.toLowerCase())
  );
  
  const missedKeywords = jobKeywords.filter(keyword => 
    !textLower.includes(keyword.toLowerCase())
  );

  // Calculate keyword density
  const keywordDensity = usedKeywords.map(keyword => {
    const regex = new RegExp(keyword.toLowerCase(), 'gi');
    const count = (textLower.match(regex) || []).length;
    const percentage = (count / text.split(/\s+/).length) * 100;
    
    return {
      keyword,
      count,
      percentage: Math.round(percentage * 100) / 100
    };
  });

  return {
    jobKeywords,
    usedKeywords,
    missedKeywords,
    keywordDensity
  };
}

/**
 * Analyze ATS optimization
 */
async function analyzeATSOptimization(text, job) {
  const issues = [];
  const suggestions = [];
  let score = 100;

  // Check keyword match
  const jobKeywords = job.requirements.skills || [];
  const textLower = text.toLowerCase();
  const matchedKeywords = jobKeywords.filter(keyword => 
    textLower.includes(keyword.toLowerCase())
  );
  
  const keywordMatch = jobKeywords.length > 0 ? 
    (matchedKeywords.length / jobKeywords.length) * 100 : 100;

  // Check for common ATS issues
  if (text.length < 200) {
    issues.push('Cover letter is too short');
    suggestions.push('Add more details about your experience and achievements');
    score -= 10;
  }

  if (text.length > 800) {
    issues.push('Cover letter is too long');
    suggestions.push('Keep it concise and focused on key points');
    score -= 5;
  }

  if (!text.includes('experience') && !text.includes('skills')) {
    issues.push('Missing experience or skills mention');
    suggestions.push('Include specific examples of your experience and skills');
    score -= 15;
  }

  if (!text.includes('company') && !text.includes('organization')) {
    issues.push('Missing company-specific content');
    suggestions.push('Mention the company name and show interest in the organization');
    score -= 10;
  }

  // Check for action verbs
  const actionVerbs = ['developed', 'implemented', 'managed', 'created', 'improved', 'led', 'designed', 'built'];
  const hasActionVerbs = actionVerbs.some(verb => textLower.includes(verb));
  
  if (!hasActionVerbs) {
    issues.push('Limited use of action verbs');
    suggestions.push('Use strong action verbs to describe your achievements');
    score -= 5;
  }

  return {
    score: Math.max(0, score),
    issues,
    suggestions,
    keywordMatch: Math.round(keywordMatch)
  };
}

/**
 * Analyze sentiment
 */
async function analyzeSentiment(text) {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'Analyze the sentiment and tone of the following cover letter text. Return a JSON object with: overall (positive/neutral/negative), score (0-100), confidence (0-100), and aspects object with enthusiasm, confidence, professionalism, and humility scores (0-100 each).'
        },
        {
          role: 'user',
          content: text
        }
      ],
      max_tokens: 200,
      temperature: 0.3
    });

    const response = completion.choices[0].message.content;
    return JSON.parse(response);
  } catch (error) {
    console.error('Error analyzing sentiment:', error);
    return {
      overall: 'neutral',
      score: 50,
      confidence: 50,
      aspects: {
        enthusiasm: 50,
        confidence: 50,
        professionalism: 50,
        humility: 50
      }
    };
  }
}

/**
 * Analyze structure
 */
function analyzeStructure(content) {
  const hasIntroduction = content.introduction && content.introduction.length > 50;
  const hasBody = content.body && content.body.length > 0;
  const hasConclusion = content.conclusion && content.conclusion.length > 30;
  
  const paragraphCount = content.body.length;
  const averageParagraphLength = paragraphCount > 0 ? 
    content.body.reduce((sum, p) => sum + p.paragraph.length, 0) / paragraphCount : 0;

  // Calculate flow score based on structure completeness
  let flowScore = 0;
  if (hasIntroduction) flowScore += 25;
  if (hasBody) flowScore += 50;
  if (hasConclusion) flowScore += 25;

  return {
    hasIntroduction,
    hasBody,
    hasConclusion,
    paragraphCount,
    averageParagraphLength: Math.round(averageParagraphLength),
    flowScore
  };
}

/**
 * Analyze style characteristics
 */
function analyzeStyle(text, requestedStyle) {
  const textLower = text.toLowerCase();
  
  // Analyze tone
  const toneIndicators = {
    professional: ['professional', 'experience', 'qualifications', 'expertise'],
    enthusiastic: ['excited', 'passionate', 'thrilled', 'eager', 'enthusiastic'],
    confident: ['confident', 'proven', 'successful', 'achieved', 'delivered'],
    humble: ['grateful', 'appreciate', 'learned', 'grew', 'developed'],
    casual: ['hey', 'thanks', 'awesome', 'great', 'cool'],
    formal: ['respectfully', 'sincerely', 'regards', 'yours truly']
  };

  const detectedTone = Object.entries(toneIndicators).reduce((max, [tone, indicators]) => {
    const count = indicators.filter(indicator => textLower.includes(indicator)).length;
    return count > max.count ? { tone, count } : max;
  }, { tone: 'professional', count: 0 });

  // Analyze length
  const wordCount = text.split(/\s+/).length;
  let detectedLength = 'medium';
  if (wordCount < 200) detectedLength = 'short';
  else if (wordCount > 500) detectedLength = 'long';

  return {
    tone: detectedTone.tone,
    length: detectedLength,
    customization: requestedStyle.customization || 'moderate'
  };
}

/**
 * Determine paragraph focus
 */
function determineParagraphFocus(paragraph, context) {
  const text = paragraph.toLowerCase();
  
  if (text.includes('experience') || text.includes('worked') || text.includes('job')) {
    return 'experience';
  }
  
  if (text.includes('skill') || text.includes('ability') || text.includes('proficient')) {
    return 'skills';
  }
  
  if (text.includes('achieved') || text.includes('result') || text.includes('success')) {
    return 'achievements';
  }
  
  if (text.includes('motivated') || text.includes('passion') || text.includes('interest')) {
    return 'motivation';
  }
  
  if (text.includes('culture') || text.includes('team') || text.includes('fit')) {
    return 'culture_fit';
  }
  
  return 'balanced';
}

/**
 * Extract keywords from text
 */
function extractKeywords(text) {
  const commonKeywords = [
    'experience', 'skills', 'leadership', 'management', 'development',
    'analysis', 'strategy', 'communication', 'collaboration', 'innovation',
    'problem-solving', 'project management', 'data analysis', 'customer service'
  ];
  
  const textLower = text.toLowerCase();
  return commonKeywords.filter(keyword => textLower.includes(keyword));
}

/**
 * Get default analysis
 */
function getDefaultAnalysis() {
  return {
    wordCount: 0,
    readingTime: 0,
    keywords: {
      jobKeywords: [],
      usedKeywords: [],
      missedKeywords: [],
      keywordDensity: []
    },
    atsOptimization: {
      score: 0,
      issues: [],
      suggestions: [],
      keywordMatch: 0
    },
    sentiment: {
      overall: 'neutral',
      score: 50,
      confidence: 50,
      aspects: {
        enthusiasm: 50,
        confidence: 50,
        professionalism: 50,
        humility: 50
      }
    },
    structure: {
      hasIntroduction: false,
      hasBody: false,
      hasConclusion: false,
      paragraphCount: 0,
      averageParagraphLength: 0,
      flowScore: 0
    }
  };
}

module.exports = {
  generateCoverLetter,
  analyzeCoverLetter
};
