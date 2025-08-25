const express = require('express');
const { body, validationResult } = require('express-validator');
const { query } = require('../database/connection');
const { authenticateToken } = require('../middleware/auth');
const { asyncHandler, createValidationError } = require('../middleware/errorHandler');
const resumeAnalyzer = require('../ai/resumeAnalyzer');

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);

// Get user roadmaps
router.get('/', asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const result = await query(
    `SELECT id, title, description, goals, milestones, courses, certifications, 
            target_date, progress_percentage, is_active, created_at, updated_at
     FROM roadmaps 
     WHERE user_id = $1 
     ORDER BY created_at DESC`,
    [userId]
  );

  const roadmaps = result.rows.map(row => ({
    id: row.id,
    title: row.title,
    description: row.description,
    goals: row.goals,
    milestones: row.milestones,
    courses: row.courses,
    certifications: row.certifications,
    targetDate: row.target_date,
    progressPercentage: row.progress_percentage,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }));

  res.json({ roadmaps });
}));

// Get specific roadmap
router.get('/:id', asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const roadmapId = parseInt(req.params.id);

  if (isNaN(roadmapId)) {
    throw createValidationError('ID de roadmap inválido');
  }

  const result = await query(
    `SELECT id, title, description, goals, milestones, courses, certifications, 
            target_date, progress_percentage, is_active, created_at, updated_at
     FROM roadmaps 
     WHERE id = $1 AND user_id = $2`,
    [roadmapId, userId]
  );

  if (result.rows.length === 0) {
    throw createValidationError('Roadmap no encontrado');
  }

  const roadmap = result.rows[0];

  res.json({
    roadmap: {
      id: roadmap.id,
      title: roadmap.title,
      description: roadmap.description,
      goals: roadmap.goals,
      milestones: roadmap.milestones,
      courses: roadmap.courses,
      certifications: roadmap.certifications,
      targetDate: roadmap.target_date,
      progressPercentage: roadmap.progress_percentage,
      isActive: roadmap.is_active,
      createdAt: roadmap.created_at,
      updatedAt: roadmap.updated_at
    }
  });
}));

// Generate roadmap with AI
router.post('/generate', [
  body('targetRole').notEmpty().withMessage('Rol objetivo requerido'),
  body('targetCompany').optional().trim(),
  body('resumeId').optional().isInt().withMessage('ID de CV inválido'),
  body('timelineMonths').optional().isInt({ min: 1, max: 60 }).withMessage('Timeline inválido')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw createValidationError(errors.array()[0].msg);
  }

  const userId = req.user.id;
  const { targetRole, targetCompany, resumeId, timelineMonths = 12 } = req.body;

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

  // Generate roadmap with AI
  const roadmap = await resumeAnalyzer.generateCareerRoadmap(resumeData, targetRole, targetCompany);

  // Calculate target date
  const targetDate = new Date();
  targetDate.setMonth(targetDate.getMonth() + timelineMonths);

  // Save roadmap to database
  const result = await query(
    `INSERT INTO roadmaps (
      user_id, title, description, goals, milestones, courses, certifications, 
      target_date, progress_percentage, is_active
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
    [
      userId,
      `Roadmap para ${targetRole}`,
      roadmap.description || `Plan de desarrollo para alcanzar el rol de ${targetRole}`,
      roadmap.goals || [],
      roadmap.milestones || [],
      roadmap.courses || [],
      roadmap.certifications || [],
      targetDate,
      0,
      true
    ]
  );

  const roadmapId = result.rows[0].id;

  res.status(201).json({
    message: 'Roadmap generado exitosamente',
    roadmap: {
      id: roadmapId,
      title: `Roadmap para ${targetRole}`,
      description: roadmap.description,
      goals: roadmap.goals,
      milestones: roadmap.milestones,
      courses: roadmap.courses,
      certifications: roadmap.certifications,
      targetDate,
      progressPercentage: 0,
      isActive: true
    }
  });
}));

// Update roadmap
router.put('/:id', [
  body('title').optional().trim().isLength({ min: 1, max: 200 }).withMessage('Título inválido'),
  body('description').optional().trim().isLength({ max: 1000 }).withMessage('Descripción muy larga'),
  body('goals').optional().isArray().withMessage('Objetivos debe ser un array'),
  body('milestones').optional().isArray().withMessage('Milestones debe ser un array'),
  body('courses').optional().isArray().withMessage('Cursos debe ser un array'),
  body('certifications').optional().isArray().withMessage('Certificaciones debe ser un array'),
  body('targetDate').optional().isISO8601().withMessage('Fecha objetivo inválida'),
  body('progressPercentage').optional().isInt({ min: 0, max: 100 }).withMessage('Progreso inválido'),
  body('isActive').optional().isBoolean().withMessage('Estado activo inválido')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw createValidationError(errors.array()[0].msg);
  }

  const userId = req.user.id;
  const roadmapId = parseInt(req.params.id);
  const {
    title,
    description,
    goals,
    milestones,
    courses,
    certifications,
    targetDate,
    progressPercentage,
    isActive
  } = req.body;

  if (isNaN(roadmapId)) {
    throw createValidationError('ID de roadmap inválido');
  }

  // Check if roadmap exists
  const roadmapExists = await query(
    'SELECT id FROM roadmaps WHERE id = $1 AND user_id = $2',
    [roadmapId, userId]
  );

  if (roadmapExists.rows.length === 0) {
    throw createValidationError('Roadmap no encontrado');
  }

  // Build update query
  const updateFields = [];
  const updateValues = [];
  let paramCount = 1;

  if (title !== undefined) {
    updateFields.push(`title = $${paramCount++}`);
    updateValues.push(title);
  }
  if (description !== undefined) {
    updateFields.push(`description = $${paramCount++}`);
    updateValues.push(description);
  }
  if (goals !== undefined) {
    updateFields.push(`goals = $${paramCount++}`);
    updateValues.push(goals);
  }
  if (milestones !== undefined) {
    updateFields.push(`milestones = $${paramCount++}`);
    updateValues.push(milestones);
  }
  if (courses !== undefined) {
    updateFields.push(`courses = $${paramCount++}`);
    updateValues.push(courses);
  }
  if (certifications !== undefined) {
    updateFields.push(`certifications = $${paramCount++}`);
    updateValues.push(certifications);
  }
  if (targetDate !== undefined) {
    updateFields.push(`target_date = $${paramCount++}`);
    updateValues.push(targetDate);
  }
  if (progressPercentage !== undefined) {
    updateFields.push(`progress_percentage = $${paramCount++}`);
    updateValues.push(progressPercentage);
  }
  if (isActive !== undefined) {
    updateFields.push(`is_active = $${paramCount++}`);
    updateValues.push(isActive);
  }

  if (updateFields.length > 0) {
    updateValues.push(roadmapId, userId);
    await query(
      `UPDATE roadmaps SET ${updateFields.join(', ')} WHERE id = $${paramCount} AND user_id = $${paramCount + 1}`,
      updateValues
    );
  }

  res.json({
    message: 'Roadmap actualizado exitosamente'
  });
}));

// Update roadmap progress
router.patch('/:id/progress', [
  body('progressPercentage').isInt({ min: 0, max: 100 }).withMessage('Progreso debe estar entre 0 y 100'),
  body('completedMilestones').optional().isArray().withMessage('Milestones completados debe ser un array')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw createValidationError(errors.array()[0].msg);
  }

  const userId = req.user.id;
  const roadmapId = parseInt(req.params.id);
  const { progressPercentage, completedMilestones } = req.body;

  if (isNaN(roadmapId)) {
    throw createValidationError('ID de roadmap inválido');
  }

  // Get current roadmap
  const roadmapResult = await query(
    'SELECT milestones FROM roadmaps WHERE id = $1 AND user_id = $2',
    [roadmapId, userId]
  );

  if (roadmapResult.rows.length === 0) {
    throw createValidationError('Roadmap no encontrado');
  }

  let milestones = roadmapResult.rows[0].milestones || [];

  // Update milestones if provided
  if (completedMilestones) {
    milestones = milestones.map(milestone => ({
      ...milestone,
      completed: completedMilestones.includes(milestone.id)
    }));
  }

  // Update roadmap
  await query(
    `UPDATE roadmaps 
     SET progress_percentage = $1, milestones = $2
     WHERE id = $3 AND user_id = $4`,
    [progressPercentage, milestones, roadmapId, userId]
  );

  res.json({
    message: 'Progreso actualizado exitosamente'
  });
}));

// Delete roadmap
router.delete('/:id', asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const roadmapId = parseInt(req.params.id);

  if (isNaN(roadmapId)) {
    throw createValidationError('ID de roadmap inválido');
  }

  const result = await query(
    'DELETE FROM roadmaps WHERE id = $1 AND user_id = $2 RETURNING id',
    [roadmapId, userId]
  );

  if (result.rows.length === 0) {
    throw createValidationError('Roadmap no encontrado');
  }

  res.json({
    message: 'Roadmap eliminado exitosamente'
  });
}));

// Get roadmap statistics
router.get('/stats', asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const result = await query(
    `SELECT 
      COUNT(*) as total_roadmaps,
      COUNT(CASE WHEN is_active = true THEN 1 END) as active_roadmaps,
      AVG(progress_percentage) as avg_progress,
      COUNT(CASE WHEN progress_percentage = 100 THEN 1 END) as completed_roadmaps,
      COUNT(CASE WHEN target_date < NOW() AND progress_percentage < 100 THEN 1 END) as overdue_roadmaps
     FROM roadmaps 
     WHERE user_id = $1`,
    [userId]
  );

  const stats = result.rows[0];

  res.json({
    stats: {
      totalRoadmaps: parseInt(stats.total_roadmaps),
      activeRoadmaps: parseInt(stats.active_roadmaps),
      avgProgress: parseFloat(stats.avg_progress) || 0,
      completedRoadmaps: parseInt(stats.completed_roadmaps),
      overdueRoadmaps: parseInt(stats.overdue_roadmaps)
    }
  });
}));

// Get recommended courses for roadmap
router.get('/:id/recommended-courses', asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const roadmapId = parseInt(req.params.id);

  if (isNaN(roadmapId)) {
    throw createValidationError('ID de roadmap inválido');
  }

  // Get roadmap
  const roadmapResult = await query(
    'SELECT goals, milestones FROM roadmaps WHERE id = $1 AND user_id = $2',
    [roadmapId, userId]
  );

  if (roadmapResult.rows.length === 0) {
    throw createValidationError('Roadmap no encontrado');
  }

  const roadmap = roadmapResult.rows[0];

  // Generate course recommendations based on goals
  const courseRecommendations = [
    {
      platform: 'Coursera',
      courses: [
        { name: 'Machine Learning', url: 'https://coursera.org/ml', duration: '11 weeks', level: 'Intermediate' },
        { name: 'Data Science', url: 'https://coursera.org/datascience', duration: '8 weeks', level: 'Beginner' }
      ]
    },
    {
      platform: 'Udemy',
      courses: [
        { name: 'Web Development Bootcamp', url: 'https://udemy.com/webdev', duration: '44 hours', level: 'Beginner' },
        { name: 'React Complete Guide', url: 'https://udemy.com/react', duration: '48 hours', level: 'Intermediate' }
      ]
    },
    {
      platform: 'LinkedIn Learning',
      courses: [
        { name: 'Leadership Skills', url: 'https://linkedin.com/learning/leadership', duration: '6 hours', level: 'Intermediate' },
        { name: 'Project Management', url: 'https://linkedin.com/learning/pm', duration: '8 hours', level: 'Beginner' }
      ]
    }
  ];

  res.json({
    recommendations: courseRecommendations
  });
}));

module.exports = router;
