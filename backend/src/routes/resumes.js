const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const Resume = require('../models/Resume');
const resumeAnalyzer = require('../ai/resumeAnalyzer');

const router = express.Router();

// Apply authentication middleware to all routes
console.log('🔐 [ROUTES] Applying auth middleware to resumes routes');
router.use(auth);
console.log('🔐 [ROUTES] Auth middleware applied successfully');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    console.log('🚀 [MULTER] Destination function called');
    console.log('📁 File info:', {
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size
    });
    console.log('👤 User ID:', req.user?.id);
    
    const uploadDir = process.env.UPLOAD_PATH || './uploads';
    console.log('📂 Upload directory:', uploadDir);
    
    try {
      // Verificar si el directorio existe
      const dirExists = await fs.access(uploadDir).then(() => true).catch(() => false);
      console.log('📂 Directory exists?', dirExists);
      
      if (!dirExists) {
        await fs.mkdir(uploadDir, { recursive: true });
        console.log('✅ Directory created:', uploadDir);
      } else {
        console.log('✅ Directory already exists:', uploadDir);
      }
      
      // Verificar permisos del directorio
      const dirStats = await fs.stat(uploadDir);
      console.log('📂 Directory permissions:', dirStats.mode);
      console.log('📂 Directory is writable:', (dirStats.mode & 0o200) !== 0);
      
      cb(null, uploadDir);
    } catch (error) {
      console.error('❌ Error with directory:', error);
      console.error('❌ Error details:', {
        name: error.name,
        message: error.message,
        code: error.code
      });
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    console.log('📝 [MULTER] Filename function called');
    console.log('📄 Original filename:', file.originalname);
    console.log('👤 User ID for filename:', req.user?.id);
    
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    const filename = `resume-${req.user.id}-${uniqueSuffix}${extension}`;
    
    console.log('🎯 Generated filename:', filename);
    console.log('🔢 Unique suffix:', uniqueSuffix);
    console.log('📎 Extension:', extension);
    
    cb(null, filename);
  }
});

// Debug de límites antes de crear multer
console.log('📊 [MULTER LIMITS DEBUG] Multer configuration:');
console.log('📊 MAX_FILE_SIZE env:', process.env.MAX_FILE_SIZE);
console.log('📊 Parsed file size limit:', parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024);
console.log('📊 File size limit in MB:', ((parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024) / (1024 * 1024)).toFixed(2));
console.log('📊 Files limit:', 1);

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB
    files: 1
  },
  fileFilter: (req, file, cb) => {
    console.log('🔍 [MULTER] FileFilter function called');
    console.log('📄 File being filtered:', {
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size
    });
    
    // Debug específico para archivos incompletos
    console.log('📊 [FILE SIZE DEBUG] File size analysis:');
    console.log('📊 Original size in bytes:', file.size);
    console.log('📊 Size in KB:', (file.size / 1024).toFixed(2));
    console.log('📊 Size in MB:', (file.size / (1024 * 1024)).toFixed(2));
    console.log('📊 Is size 0?', file.size === 0);
    console.log('📊 Is size undefined?', file.size === undefined);
    console.log('📊 Is size null?', file.size === null);
    
    const allowedTypes = ['.pdf', '.docx', '.doc'];
    const fileExtension = path.extname(file.originalname).toLowerCase();
    
    console.log('📎 File extension:', fileExtension);
    console.log('✅ Allowed types:', allowedTypes);
    console.log('🔍 Extension allowed?', allowedTypes.includes(fileExtension));
    
    if (allowedTypes.includes(fileExtension)) {
      console.log('✅ File type accepted');
      cb(null, true);
    } else {
      console.log('❌ File type rejected');
      cb(new Error('Solo se permiten archivos PDF, DOCX y DOC'));
    }
  }
});

// Upload and parse resume
router.post('/upload', upload.single('resume'), async (req, res) => {
  console.log('🚀 [UPLOAD] POST /resumes/upload - Request received');
  console.log('📋 Request headers:', req.headers);
  console.log('📋 Content-Type:', req.headers['content-type']);
  console.log('📋 Content-Length:', req.headers['content-length']);
  console.log('📋 User-Agent:', req.headers['user-agent']);
  console.log('📦 Request body keys:', Object.keys(req.body));
  console.log('📦 Request body:', req.body);
  console.log('👤 User ID:', req.user?.id);
  console.log('📄 Files in request:', req.files);
  console.log('📄 Single file:', req.file);
  
  // Debug específico para multipart/form-data
  console.log('📊 [MULTIPART DEBUG] Multipart analysis:');
  console.log('📊 Is multipart?', req.headers['content-type']?.includes('multipart/form-data'));
  console.log('📊 Boundary:', req.headers['content-type']?.split('boundary=')[1]);
  
  try {
    if (!req.file) {
      console.log('❌ No file uploaded');
      console.log('📋 Request body:', req.body);
      console.log('📄 Files object:', req.files);
      return res.status(400).json({ message: 'Archivo de CV requerido' });
    }

    console.log('✅ File uploaded successfully');
    console.log('📄 File details:', {
      fieldname: req.file.fieldname,
      originalname: req.file.originalname,
      encoding: req.file.encoding,
      mimetype: req.file.mimetype,
      size: req.file.size,
      destination: req.file.destination,
      filename: req.file.filename,
      path: req.file.path
    });
    
    // Debug específico para verificar archivo guardado
    console.log('📊 [SAVED FILE DEBUG] Checking saved file:');
    try {
      const stats = await fs.stat(req.file.path);
      console.log('📊 File exists on disk:', stats.isFile());
      console.log('📊 File size on disk (bytes):', stats.size);
      console.log('📊 File size on disk (KB):', (stats.size / 1024).toFixed(2));
      console.log('📊 File size on disk (MB):', (stats.size / (1024 * 1024)).toFixed(2));
      console.log('📊 Multer reported size:', req.file.size);
      console.log('📊 Size match?', stats.size === req.file.size);
      console.log('📊 File permissions:', stats.mode);
      console.log('📊 File created:', stats.birthtime);
      console.log('📊 File modified:', stats.mtime);
    } catch (statError) {
      console.error('❌ Error checking file stats:', statError);
    }

    const userId = req.user.id;
    const { filename, path: filePath, size: fileSize } = req.file;
    
    console.log('🔍 Extracted file info:', { filename, filePath, fileSize });

    // Extract text from file
    console.log('📖 [TEXT EXTRACTION] Starting text extraction');
    console.log('📄 File extension:', path.extname(filename).toLowerCase());
    console.log('📁 File path:', filePath);
    
    let resumeText = '';
    
    if (path.extname(filename).toLowerCase() === '.pdf') {
      console.log('📄 Processing PDF file');
      try {
        // Verificar archivo antes de leer
        console.log('📊 [PDF READ DEBUG] Before reading PDF:');
        const preReadStats = await fs.stat(filePath);
        console.log('📊 File size before read:', preReadStats.size);
        console.log('📊 File is readable:', preReadStats.mode & 0o400);
        
        const dataBuffer = await fs.readFile(filePath);
        console.log('📊 PDF buffer size:', dataBuffer.length);
        console.log('📊 Buffer vs file size match?', dataBuffer.length === preReadStats.size);
        console.log('📊 Buffer first 100 bytes:', dataBuffer.slice(0, 100));
        console.log('📊 Buffer last 100 bytes:', dataBuffer.slice(-100));
        
        const data = await pdfParse(dataBuffer);
        resumeText = data.text;
        console.log('📝 PDF text extracted, length:', resumeText.length);
        console.log('📝 First 200 chars:', resumeText.substring(0, 200));
        console.log('📝 Last 200 chars:', resumeText.substring(resumeText.length - 200));
      } catch (pdfError) {
        console.error('❌ PDF parsing error:', pdfError);
        console.error('❌ PDF error details:', {
          name: pdfError.name,
          message: pdfError.message,
          code: pdfError.code
        });
        throw pdfError;
      }
    } else {
      console.log('📄 Processing DOCX/DOC file');
      try {
        // Verificar archivo antes de leer
        console.log('📊 [DOCX READ DEBUG] Before reading DOCX:');
        const preReadStats = await fs.stat(filePath);
        console.log('📊 File size before read:', preReadStats.size);
        console.log('📊 File is readable:', preReadStats.mode & 0o400);
        
        const result = await mammoth.extractRawText({ path: filePath });
        resumeText = result.value;
        console.log('📝 DOCX text extracted, length:', resumeText.length);
        console.log('📝 First 200 chars:', resumeText.substring(0, 200));
        console.log('📝 Last 200 chars:', resumeText.substring(resumeText.length - 200));
        console.log('⚠️ DOCX messages:', result.messages);
      } catch (docxError) {
        console.error('❌ DOCX parsing error:', docxError);
        console.error('❌ DOCX error details:', {
          name: docxError.name,
          message: docxError.message,
          code: docxError.code
        });
        throw docxError;
      }
    }

    console.log('🔍 Text extraction completed');
    console.log('📝 Final text length:', resumeText.length);
    console.log('🔍 Text is empty?', !resumeText.trim());
    
    if (!resumeText.trim()) {
      console.error('❌ No text extracted from file');
      throw new Error('No se pudo extraer texto del archivo');
    }

    // Analyze resume with AI (simplified for now)
    console.log('🤖 [AI ANALYSIS] Starting AI analysis');
    const analysis = {
      skills: ['JavaScript', 'React', 'Node.js', 'MongoDB'], // Placeholder
      experience: '3-5 years',
      education: 'Bachelor\'s degree',
      score: 85
    };
    console.log('🤖 Analysis result:', analysis);

    // Save to database
    console.log('💾 [DATABASE] Saving resume to database');
    console.log('👤 User ID for save:', userId);
    
    // Corregir los campos según el modelo Resume
    const resumeData = {
      userId,
      originalName: req.file.originalname,
      fileName: filename,
      fileUrl: filePath, // Esto debería ser una URL, pero por ahora usamos el path
      fileSize: fileSize,
      mimeType: req.file.mimetype,
      content: resumeText,
      analysis: analysis,
      uploadedAt: new Date()
    };
    
    console.log('📄 Resume data to save:', resumeData);
    console.log('📊 [MODEL DEBUG] Field mapping:');
    console.log('📊 originalName:', resumeData.originalName);
    console.log('📊 fileName:', resumeData.fileName);
    console.log('📊 fileUrl:', resumeData.fileUrl);
    console.log('📊 fileSize:', resumeData.fileSize);
    console.log('📊 mimeType:', resumeData.mimeType);
    console.log('📊 content length:', resumeData.content.length);
    
    const resume = new Resume(resumeData);

    console.log('📋 Resume object created:', resume);
    
    try {
      await resume.save();
      console.log('✅ Resume saved successfully');
      console.log('🆔 Saved resume ID:', resume._id);
    } catch (saveError) {
      console.error('❌ Database save error:', saveError);
      console.error('❌ Save error details:', {
        name: saveError.name,
        message: saveError.message,
        code: saveError.code
      });
      throw saveError;
    }

    console.log('✅ [RESPONSE] Sending success response');
    const response = {
      message: 'CV subido y analizado exitosamente',
      resume: {
        id: resume._id,
        filename,
        fileSize,
        analysis,
        score: analysis.score
      }
    };
    console.log('📤 Response data:', response);
    
    res.status(201).json(response);
  } catch (error) {
    console.error('❌ [ERROR] Error uploading resume:', error);
    console.error('❌ Error name:', error.name);
    console.error('❌ Error message:', error.message);
    console.error('❌ Error stack:', error.stack);
    
    // Clean up uploaded file if analysis fails
    if (req.file) {
      console.log('🧹 [CLEANUP] Attempting to delete uploaded file');
      try {
        await fs.unlink(req.file.path);
        console.log('✅ File deleted successfully');
      } catch (unlinkError) {
        console.error('❌ Error deleting file:', unlinkError);
      }
    }
    
    const errorResponse = { message: 'Error al subir el CV' };
    console.log('📤 Error response:', errorResponse);
    res.status(500).json(errorResponse);
  }
});

// Get user resumes
router.get('/', async (req, res) => {
  try {
    console.log('📋 GET /resumes - Request received');
    console.log('👤 User ID:', req.user.id);
    
    const userId = req.user.id;

    console.log('🔍 Fetching resumes for user:', userId);
    const resumes = await Resume.find({ userId })
      .sort({ uploadedAt: -1 });

    console.log('📊 Found resumes:', resumes.length);
    console.log('📋 Resumes data:', resumes);

    const responseData = {
      resumes: resumes.map(resume => ({
        id: resume._id,
        filename: resume.filename,
        fileSize: resume.fileSize,
        score: resume.analysis?.score,
        uploadedAt: resume.uploadedAt,
        analysis: resume.analysis
      }))
    };

    console.log('✅ Sending response:', responseData);
    res.json(responseData);
  } catch (error) {
    console.error('❌ Error fetching resumes:', error);
    console.error('❌ Error stack:', error.stack);
    res.status(500).json({ message: 'Error al obtener los CVs' });
  }
});

// Get specific resume
router.get('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const resumeId = req.params.id;

    const resume = await Resume.findOne({ _id: resumeId, userId });

    if (!resume) {
      return res.status(404).json({ message: 'CV no encontrado' });
    }

    res.json({
      resume: {
        id: resume._id,
        filename: resume.filename,
        fileSize: resume.fileSize,
        content: resume.content,
        analysis: resume.analysis,
        score: resume.analysis?.score,
        uploadedAt: resume.uploadedAt
      }
    });
  } catch (error) {
    console.error('Error fetching resume:', error);
    res.status(500).json({ message: 'Error al obtener el CV' });
  }
});

// Optimize resume for specific job
router.post('/:id/optimize', [
  body('jobDescription').notEmpty().withMessage('Descripción de la vacante requerida'),
  body('jobTitle').optional().trim(),
  body('company').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const userId = req.user.id;
    const resumeId = req.params.id;
    const { jobDescription, jobTitle, company } = req.body;

    // Get resume
    const resume = await Resume.findOne({ _id: resumeId, userId });

    if (!resume) {
      return res.status(404).json({ message: 'CV no encontrado' });
    }

    // Optimize resume with AI (simplified for now)
    const optimizedResume = new Resume({
      userId,
      filename: `optimized-${resume.filename}`,
      content: resume.content,
      analysis: {
        ...resume.analysis,
        score: resume.analysis.score + 5, // Placeholder optimization
        optimizationFor: { jobTitle, company }
      },
      isOptimized: true,
      uploadedAt: new Date()
    });

    await optimizedResume.save();

    res.json({
      message: 'CV optimizado exitosamente',
      optimizedResume: {
        id: optimizedResume._id,
        filename: optimizedResume.filename,
        score: optimizedResume.analysis.score,
        jobTitle,
        company
      }
    });
  } catch (error) {
    console.error('Error optimizing resume:', error);
    res.status(500).json({ message: 'Error al optimizar el CV' });
  }
});

// Generate cover letter for resume and job
router.post('/:id/cover-letter', [
  body('jobDescription').notEmpty().withMessage('Descripción de la vacante requerida'),
  body('style').optional().isIn(['professional', 'creative', 'concise', 'executive']).withMessage('Estilo inválido'),
  body('jobTitle').optional().trim(),
  body('company').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const userId = req.user.id;
    const resumeId = req.params.id;
    const { jobDescription, style = 'professional', jobTitle, company } = req.body;

    // Get resume
    const resume = await Resume.findOne({ _id: resumeId, userId });

    if (!resume) {
      return res.status(404).json({ message: 'CV no encontrado' });
    }

    // Generate cover letter with AI (simplified for now)
    const coverLetter = `Estimado equipo de ${company || 'la empresa'},

Me complace presentar mi candidatura para el puesto de ${jobTitle || 'Desarrollador'} en su organización.

Con mi experiencia en ${resume.analysis?.skills?.slice(0, 3).join(', ') || 'desarrollo de software'}, estoy seguro de que puedo contribuir significativamente a su equipo.

Agradezco su consideración y espero tener la oportunidad de discutir cómo puedo agregar valor a su organización.

Atentamente,
[Tu nombre]`;

    // Calculate word count
    const wordCount = coverLetter.split(/\s+/).length;

    res.json({
      message: 'Carta de presentación generada exitosamente',
      coverLetter: {
        content: coverLetter,
        style,
        wordCount,
        jobTitle,
        company
      }
    });
  } catch (error) {
    console.error('Error generating cover letter:', error);
    res.status(500).json({ message: 'Error al generar la carta de presentación' });
  }
});

// Analyze skill gaps for resume and job
router.post('/:id/skill-gaps', [
  body('jobDescription').notEmpty().withMessage('Descripción de la vacante requerida')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const userId = req.user.id;
    const resumeId = req.params.id;
    const { jobDescription } = req.body;

    // Get resume
    const resume = await Resume.findOne({ _id: resumeId, userId });

    if (!resume) {
      return res.status(404).json({ message: 'CV no encontrado' });
    }

    // Analyze skill gaps with AI (simplified for now)
    const skillGaps = {
      missingSkills: ['Python', 'Docker', 'AWS'],
      recommendations: [
        'Considera aprender Python para expandir tus oportunidades',
        'Docker es muy demandado en el mercado actual',
        'AWS es esencial para roles de DevOps'
      ],
      overallMatch: 75
    };

    res.json({
      message: 'Análisis de brechas de habilidades completado',
      skillGaps
    });
  } catch (error) {
    console.error('Error analyzing skill gaps:', error);
    res.status(500).json({ message: 'Error al analizar las brechas de habilidades' });
  }
});

// Delete resume
router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const resumeId = req.params.id;

    // Get resume
    const resume = await Resume.findOne({ _id: resumeId, userId });

    if (!resume) {
      return res.status(404).json({ message: 'CV no encontrado' });
    }

    // Delete file if it exists
    if (resume.filePath) {
      try {
        await fs.unlink(resume.filePath);
      } catch (error) {
        console.error('Error deleting file:', error);
      }
    }

    // Delete from database
    await Resume.findByIdAndDelete(resumeId);

    res.json({
      message: 'CV eliminado exitosamente'
    });
  } catch (error) {
    console.error('Error deleting resume:', error);
    res.status(500).json({ message: 'Error al eliminar el CV' });
  }
});

// Get resume statistics
router.get('/:id/stats', async (req, res) => {
  try {
    const userId = req.user.id;
    const resumeId = req.params.id;

    // Get resume
    const resume = await Resume.findOne({ _id: resumeId, userId });

    if (!resume) {
      return res.status(404).json({ message: 'CV no encontrado' });
    }

    // Get matches for this resume (simplified)
    const stats = {
      score: resume.analysis?.score || 0,
      feedback: resume.analysis,
      matchCount: 0, // You can implement this when matches are available
      avgMatchScore: 0,
      highQualityMatches: 0
    };

    res.json({ stats });
  } catch (error) {
    console.error('Error fetching resume stats:', error);
    res.status(500).json({ message: 'Error al obtener estadísticas del CV' });
  }
});

module.exports = router;
