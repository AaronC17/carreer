# AI Analysis Implementation Guide

## Overview

This implementation provides real AI-powered analysis for resumes using OpenAI's GPT models. The system can:

- Extract text from PDF and DOCX files
- Analyze resume content using AI
- Provide detailed insights and recommendations
- Optimize resumes for specific job positions

## Features

### 1. Text Extraction
- **PDF files**: Uses `pdf-parse` library
- **DOCX files**: Uses `mammoth` library
- Handles encoding issues and file validation

### 2. AI Analysis
- **Score calculation**: 0-100 based on content quality
- **Skills detection**: Technical and soft skills with relevance scores
- **Experience analysis**: Job roles, companies, duration, and relevance
- **Education tracking**: Degrees, institutions, and years
- **Language detection**: Proficiency levels
- **Recommendations**: Specific improvement suggestions
- **Strengths/Weaknesses**: Detailed analysis

### 3. Job-Specific Optimization
- **Targeted analysis**: Optimizes for specific job titles
- **Skill matching**: Identifies missing vs. present skills
- **Content recommendations**: Suggests specific changes
- **Score improvement**: Shows before/after scores

## Setup Instructions

### 1. Install Dependencies
```bash
npm install pdf-parse mammoth openai langchain
```

### 2. Configure Environment Variables
Create a `.env` file in the backend directory:

```env
# Required for AI Analysis
OPENAI_API_KEY=your-openai-api-key-here

# Other configurations
MONGODB_URI=mongodb://localhost:27017/ai-career-coach
JWT_SECRET=your-jwt-secret
PORT=5000
```

### 3. Get OpenAI API Key
1. Go to [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create an account or sign in
3. Generate a new API key
4. Add credits to your account (required for API usage)

### 4. Test the Setup
```bash
node test-ai-setup.js
```

## API Endpoints

### Resume Analysis
- **POST** `/api/resumes/upload` - Upload and analyze resume
- **GET** `/api/resumes/:id` - Get resume with analysis
- **POST** `/api/resumes/:id/optimize` - Optimize for specific job

### Analysis Response Format
```json
{
  "score": 85,
  "skills": [
    {
      "name": "JavaScript",
      "level": "Avanzado",
      "relevance": 9
    }
  ],
  "experience": [
    {
      "role": "Desarrollador Full Stack",
      "company": "Tech Corp",
      "duration": "2 años",
      "relevance": 8
    }
  ],
  "education": [
    {
      "degree": "Ingeniería en Sistemas",
      "institution": "Universidad XYZ",
      "year": "2020",
      "relevance": 7
    }
  ],
  "languages": [
    {
      "name": "Inglés",
      "level": "Fluido"
    }
  ],
  "recommendations": [
    "Destaca más tus logros cuantificables",
    "Incluye proyectos específicos"
  ],
  "summary": "CV sólido con buena experiencia técnica...",
  "strengths": ["Experiencia en tecnologías modernas"],
  "weaknesses": ["Falta de métricas cuantificables"]
}
```

## File Structure

```
backend/
├── src/
│   ├── services/
│   │   └── aiAnalysis.js          # AI analysis service
│   ├── models/
│   │   └── Resume.js              # Updated resume model
│   └── server-simple.js           # Updated server with AI endpoints
├── test-ai-setup.js               # Setup verification script
└── AI_ANALYSIS_README.md          # This documentation
```

## Usage Examples

### 1. Upload and Analyze Resume
```javascript
// Frontend
const formData = new FormData();
formData.append('resume', file);

const response = await api.resumes.upload(formData);
// Resume will be automatically analyzed with AI
```

### 2. Optimize for Specific Job
```javascript
// Frontend
const optimization = await api.resumes.optimize(resumeId, {
  jobTitle: 'Senior Full Stack Developer',
  jobDescription: 'Buscamos desarrollador con experiencia en React, Node.js...'
});
```

### 3. Get Analysis Results
```javascript
// Frontend
const resume = await api.resumes.getById(resumeId);
console.log('Score:', resume.analysis.score);
console.log('Skills:', resume.analysis.skills);
console.log('Recommendations:', resume.analysis.recommendations);
```

## Error Handling

The system includes comprehensive error handling:

1. **File extraction errors**: Fallback to basic analysis
2. **AI API errors**: Graceful degradation with basic analysis
3. **Network issues**: Retry mechanisms and timeouts
4. **Invalid files**: Proper validation and error messages

## Cost Considerations

### OpenAI API Costs
- **GPT-3.5-turbo**: ~$0.002 per 1K tokens
- **Typical resume analysis**: ~500-1000 tokens
- **Estimated cost per analysis**: $0.001-0.002

### Optimization Strategies
1. **Caching**: Store analysis results to avoid re-analysis
2. **Batch processing**: Process multiple resumes together
3. **Rate limiting**: Implement API call limits
4. **Fallback analysis**: Use basic analysis when AI fails

## Monitoring and Logging

The system includes detailed logging:

```javascript
console.log(`🔍 Starting AI analysis for resume ${resumeId}`);
console.log(`📄 Extracting text from ${fileName}`);
console.log(`🤖 Analyzing resume with AI...`);
console.log(`✅ Resume analyzed successfully (Score: ${score})`);
```

## Future Enhancements

1. **Multi-language support**: Analyze resumes in different languages
2. **Industry-specific analysis**: Tailored analysis for different sectors
3. **Advanced optimization**: More sophisticated job matching
4. **Batch processing**: Analyze multiple resumes simultaneously
5. **Integration with job boards**: Direct application optimization
6. **Performance metrics**: Track analysis accuracy and improvements

## Troubleshooting

### Common Issues

1. **"OPENAI_API_KEY not configured"**
   - Check your `.env` file
   - Verify the API key is valid
   - Ensure you have credits in your OpenAI account

2. **"File extraction failed"**
   - Verify file format (PDF/DOCX only)
   - Check file size (max 5MB)
   - Ensure file is not corrupted

3. **"AI analysis failed"**
   - Check network connectivity
   - Verify OpenAI API key
   - Check API rate limits

4. **"Insufficient text extracted"**
   - File might be image-based PDF
   - Try converting to text-based PDF
   - Check file encoding

### Debug Mode
Enable detailed logging by setting:
```env
NODE_ENV=development
LOG_LEVEL=debug
```

## Support

For issues or questions:
1. Check the troubleshooting section
2. Run the test script: `node test-ai-setup.js`
3. Review the logs for detailed error messages
4. Verify your OpenAI API configuration


