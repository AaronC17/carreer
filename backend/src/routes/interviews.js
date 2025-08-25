const express = require('express');
const { body, validationResult } = require('express-validator');
const { query } = require('../database/connection');
const { authenticateToken } = require('../middleware/auth');
const { asyncHandler, createValidationError } = require('../middleware/errorHandler');
const OpenAI = require('openai');

const router = express.Router();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Apply authentication middleware to all routes
router.use(authenticateToken);

// Start interview simulation
router.post('/start', [
  body('mode').isIn(['text', 'voice']).withMessage('Modo debe ser text o voice'),
  body('jobTitle').optional().trim(),
  body('company').optional().trim(),
  body('resumeId').optional().isInt().withMessage('ID de CV inválido')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw createValidationError(errors.array()[0].msg);
  }

  const userId = req.user.id;
  const { mode, jobTitle, company, resumeId } = req.body;

  // Get user's resume if provided
  let resumeData = null;
  if (resumeId) {
    const resumeResult = await query(
      'SELECT parsed_json FROM resumes WHERE id = $1 AND user_id = $2',
      [resumeId, userId]
    );
    if (resumeResult.rows.length > 0) {
      resumeData = resumeResult.rows[0].parsed_json;
    }
  }

  // Create interview session
  const result = await query(
    `INSERT INTO interviews (user_id, mode, transcript, feedback, score, duration_seconds, questions_asked)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [userId, mode, { messages: [] }, null, null, 0, 0]
  );

  const interviewId = result.rows[0].id;

  // Generate first question
  const firstQuestion = await generateInterviewQuestion(jobTitle, company, resumeData, []);

  res.json({
    message: 'Entrevista iniciada',
    interview: {
      id: interviewId,
      mode,
      currentQuestion: firstQuestion,
      transcript: []
    }
  });
}));

// Submit interview answer
router.post('/:id/answer', [
  body('answer').notEmpty().withMessage('Respuesta requerida'),
  body('questionIndex').isInt({ min: 0 }).withMessage('Índice de pregunta inválido')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw createValidationError(errors.array()[0].msg);
  }

  const userId = req.user.id;
  const interviewId = parseInt(req.params.id);
  const { answer, questionIndex } = req.body;

  if (isNaN(interviewId)) {
    throw createValidationError('ID de entrevista inválido');
  }

  // Get interview
  const interviewResult = await query(
    'SELECT transcript, mode FROM interviews WHERE id = $1 AND user_id = $2',
    [interviewId, userId]
  );

  if (interviewResult.rows.length === 0) {
    throw createValidationError('Entrevista no encontrada');
  }

  const interview = interviewResult.rows[0];
  const transcript = interview.transcript || { messages: [] };

  // Add user's answer to transcript
  transcript.messages.push({
    role: 'user',
    content: answer,
    timestamp: new Date().toISOString(),
    questionIndex
  });

  // Generate feedback for this answer
  const feedback = await generateAnswerFeedback(answer, questionIndex, transcript.messages);

  // Add feedback to transcript
  transcript.messages.push({
    role: 'assistant',
    content: feedback,
    timestamp: new Date().toISOString(),
    type: 'feedback'
  });

  // Generate next question if not the last one
  let nextQuestion = null;
  if (questionIndex < 7) { // Limit to 8 questions
    nextQuestion = await generateInterviewQuestion(null, null, null, transcript.messages);
  }

  // Update interview
  await query(
    `UPDATE interviews 
     SET transcript = $1, questions_asked = $2
     WHERE id = $3`,
    [transcript, questionIndex + 1, interviewId]
  );

  res.json({
    message: 'Respuesta procesada',
    feedback,
    nextQuestion,
    isComplete: questionIndex >= 7
  });
}));

// Complete interview
router.post('/:id/complete', asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const interviewId = parseInt(req.params.id);

  if (isNaN(interviewId)) {
    throw createValidationError('ID de entrevista inválido');
  }

  // Get interview
  const interviewResult = await query(
    'SELECT transcript, mode FROM interviews WHERE id = $1 AND user_id = $2',
    [interviewId, userId]
  );

  if (interviewResult.rows.length === 0) {
    throw createValidationError('Entrevista no encontrada');
  }

  const interview = interviewResult.rows[0];
  const transcript = interview.transcript;

  // Generate final feedback and score
  const finalFeedback = await generateFinalFeedback(transcript.messages);
  const score = calculateInterviewScore(transcript.messages);

  // Calculate duration
  const startTime = new Date(transcript.messages[0]?.timestamp);
  const endTime = new Date();
  const durationSeconds = Math.floor((endTime - startTime) / 1000);

  // Update interview
  await query(
    `UPDATE interviews 
     SET feedback = $1, score = $2, duration_seconds = $3
     WHERE id = $4`,
    [finalFeedback, score, durationSeconds, interviewId]
  );

  res.json({
    message: 'Entrevista completada',
    score,
    feedback: finalFeedback,
    duration: durationSeconds
  });
}));

// Get user interviews
router.get('/', asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  const result = await query(
    `SELECT id, mode, score, duration_seconds, questions_asked, created_at
     FROM interviews 
     WHERE user_id = $1 
     ORDER BY created_at DESC 
     LIMIT $2 OFFSET $3`,
    [userId, parseInt(limit), offset]
  );

  const interviews = result.rows.map(row => ({
    id: row.id,
    mode: row.mode,
    score: row.score,
    durationSeconds: row.duration_seconds,
    questionsAsked: row.questions_asked,
    createdAt: row.created_at
  }));

  res.json({ interviews });
}));

// Get interview details
router.get('/:id', asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const interviewId = parseInt(req.params.id);

  if (isNaN(interviewId)) {
    throw createValidationError('ID de entrevista inválido');
  }

  const result = await query(
    `SELECT id, mode, transcript, feedback, score, duration_seconds, questions_asked, created_at
     FROM interviews 
     WHERE id = $1 AND user_id = $2`,
    [interviewId, userId]
  );

  if (result.rows.length === 0) {
    throw createValidationError('Entrevista no encontrada');
  }

  const interview = result.rows[0];

  res.json({
    interview: {
      id: interview.id,
      mode: interview.mode,
      transcript: interview.transcript,
      feedback: interview.feedback,
      score: interview.score,
      durationSeconds: interview.duration_seconds,
      questionsAsked: interview.questions_asked,
      createdAt: interview.created_at
    }
  });
}));

// Delete interview
router.delete('/:id', asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const interviewId = parseInt(req.params.id);

  if (isNaN(interviewId)) {
    throw createValidationError('ID de entrevista inválido');
  }

  const result = await query(
    'DELETE FROM interviews WHERE id = $1 AND user_id = $2 RETURNING id',
    [interviewId, userId]
  );

  if (result.rows.length === 0) {
    throw createValidationError('Entrevista no encontrada');
  }

  res.json({
    message: 'Entrevista eliminada exitosamente'
  });
}));

// Get interview statistics
router.get('/stats', asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const result = await query(
    `SELECT 
      COUNT(*) as total_interviews,
      AVG(score) as avg_score,
      COUNT(CASE WHEN score >= 80 THEN 1 END) as excellent_interviews,
      COUNT(CASE WHEN score >= 60 AND score < 80 THEN 1 END) as good_interviews,
      COUNT(CASE WHEN score < 60 THEN 1 END) as needs_improvement,
      AVG(duration_seconds) as avg_duration,
      AVG(questions_asked) as avg_questions
     FROM interviews 
     WHERE user_id = $1 AND score IS NOT NULL`,
    [userId]
  );

  const stats = result.rows[0];

  res.json({
    stats: {
      totalInterviews: parseInt(stats.total_interviews),
      avgScore: parseFloat(stats.avg_score) || 0,
      excellentInterviews: parseInt(stats.excellent_interviews),
      goodInterviews: parseInt(stats.good_interviews),
      needsImprovement: parseInt(stats.needs_improvement),
      avgDuration: parseFloat(stats.avg_duration) || 0,
      avgQuestions: parseFloat(stats.avg_questions) || 0
    }
  });
}));

// Helper functions
async function generateInterviewQuestion(jobTitle, company, resumeData, previousMessages) {
  const prompt = `
    Eres un entrevistador experto. Genera una pregunta de entrevista relevante.
    
    ${jobTitle ? `Puesto: ${jobTitle}` : ''}
    ${company ? `Empresa: ${company}` : ''}
    
    Reglas:
    - Pregunta específica y relevante para el puesto
    - Evita preguntas genéricas ya hechas
    - Enfócate en experiencia técnica y comportamental
    - Máximo 2 líneas
    
    Preguntas anteriores: ${previousMessages.map(m => m.content).join(', ')}
    
    Devuelve solo la pregunta.
  `;

  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 100
  });

  return response.choices[0].message.content;
}

async function generateAnswerFeedback(answer, questionIndex, messages) {
  const prompt = `
    Evalúa esta respuesta de entrevista:
    
    Respuesta: "${answer}"
    
    Criterios:
    - Claridad y estructura
    - Ejemplos específicos
    - Relevancia para la pregunta
    - Tono profesional
    
    Da feedback constructivo en 2-3 líneas.
  `;

  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.5,
    max_tokens: 150
  });

  return response.choices[0].message.content;
}

async function generateFinalFeedback(messages) {
  const userAnswers = messages.filter(m => m.role === 'user').map(m => m.content).join('\n');
  
  const prompt = `
    Evalúa esta entrevista completa:
    
    Respuestas del candidato:
    ${userAnswers}
    
    Proporciona:
    1. Puntuación general (0-100)
    2. 3 fortalezas principales
    3. 3 áreas de mejora
    4. Recomendaciones específicas
    
    Formato estructurado y profesional.
  `;

  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    max_tokens: 300
  });

  return response.choices[0].message.content;
}

function calculateInterviewScore(messages) {
  // Simple scoring based on answer length and feedback
  let score = 70; // Base score
  
  const userAnswers = messages.filter(m => m.role === 'user');
  
  userAnswers.forEach(answer => {
    if (answer.content.length > 100) score += 5;
    if (answer.content.length > 200) score += 5;
    if (answer.content.includes('ejemplo') || answer.content.includes('específico')) score += 3;
  });
  
  return Math.min(100, Math.max(0, score));
}

module.exports = router;
