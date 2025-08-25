const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config();

// Import database connection
const databaseConnection = require('./database/connection');

// Import models
const User = require('./models/User');
const Resume = require('./models/Resume');
const Job = require('./models/Job');
const Match = require('./models/Match');

// Import services
const matchesService = require('./services/matchesService');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
async function initializeDatabase() {
  try {
    await databaseConnection.connect();
    await databaseConnection.createIndexes();
    console.log('✅ Database initialized successfully');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

// Initialize database on startup
initializeDatabase();

// Log JWT configuration
console.log('🔐 JWT Configuration:', {
  secret: process.env.JWT_SECRET ? 'configured' : 'not configured',
  expiresIn: process.env.JWT_EXPIRES_IN || '7d'
});

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// CORS configuration
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:3001',
    process.env.FRONTEND_URL
  ].filter(Boolean),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files serving
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Serve resume files specifically
app.use('/uploads/resumes', express.static(path.join(__dirname, '../uploads/resumes')));

// Compression middleware
app.use(compression());

// Logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const dbHealth = await databaseConnection.healthCheck();
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      database: dbHealth,
      version: process.env.npm_package_version || '1.0.0'
    });
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'AI Career Coach API',
    version: '1.0.0',
    status: 'running',
    documentation: '/api/docs',
    health: '/health'
  });
});

// Basic API routes
app.get('/api/test', (req, res) => {
  res.json({ message: 'API is working!' });
});

// Auth routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password, country } = req.body;
    
    // Basic validation
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        message: 'Todos los campos son requeridos'
      });
    }
    
    if (password.length < 6) {
      return res.status(400).json({
        message: 'La contraseña debe tener al menos 6 caracteres'
      });
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        message: 'El usuario ya existe con este email'
      });
    }
    
    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    // Create new user
    const newUser = new User({
      name: `${firstName} ${lastName}`,
      email,
      password: hashedPassword,
      profile: {
        phone: '',
        location: {
          city: '',
          country: country || 'United States',
          timezone: ''
        },
        bio: '',
        website: '',
        linkedin: '',
        github: '',
        portfolio: ''
      },
      career: {
        currentRole: '',
        yearsOfExperience: 0,
        industry: '',
        seniority: 'junior',
        desiredRole: '',
        desiredSalary: {
          min: 0,
          max: 0,
          currency: 'USD'
        },
        remotePreference: 'hybrid',
        relocationWillingness: false
      },
      skills: [],
      languages: [],
      subscription: {
        plan: 'free',
        status: 'active',
        currentPeriodStart: new Date(),
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false
      },
      preferences: {
        emailNotifications: {
          jobMatches: true,
          interviewReminders: true,
          weeklyDigest: true,
          marketing: false
        },
        privacy: {
          profileVisibility: 'public',
          showEmail: false,
          showPhone: false
        },
        aiSettings: {
          autoOptimizeResumes: true,
          generateCoverLetters: true,
          interviewFeedback: true
        }
      },
      stats: {
        resumesUploaded: 0,
        jobsApplied: 0,
        interviewsCompleted: 0,
        matchesGenerated: 0,
        lastActive: new Date(),
        totalSessionTime: 0
      }
    });
    
    // Save user to database
    const savedUser = await newUser.save();
    
    // Generate JWT token
    const token = jwt.sign(
      { userId: savedUser._id, email: savedUser.email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );
    
    // Return user data (without password)
    const userResponse = {
      _id: savedUser._id,
      name: savedUser.name,
      email: savedUser.email,
      profile: savedUser.profile,
      career: savedUser.career,
      skills: savedUser.skills,
      languages: savedUser.languages,
      subscription: savedUser.subscription,
      preferences: savedUser.preferences,
      stats: savedUser.stats,
      createdAt: savedUser.createdAt
    };
    
    res.status(201).json({
      message: 'Usuario registrado exitosamente',
      user: userResponse,
      token
    });
    
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      message: 'Error interno del servidor',
      error: error.message
    });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Basic validation
    if (!email || !password) {
      return res.status(400).json({
        message: 'Email y contraseña son requeridos'
      });
    }
    
    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        message: 'Credenciales inválidas'
      });
    }
    
    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'Credenciales inválidas'
      });
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );
    
    // Return user data (without password)
    const userResponse = {
      _id: user._id,
      name: user.name,
      email: user.email,
      profile: user.profile,
      career: user.career,
      skills: user.skills,
      languages: user.languages,
      subscription: user.subscription,
      preferences: user.preferences,
      stats: user.stats,
      createdAt: user.createdAt
    };
    
    res.json({
      message: 'Login exitoso',
      user: userResponse,
      token
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      message: 'Error interno del servidor',
      error: error.message
    });
  }
});

// Middleware to verify JWT token
const authenticateToken = async (req, res, next) => {
  console.log('🔐 [SERVER-SIMPLE] Authentication middleware called');
  console.log('📋 Request URL:', req.url);
  console.log('📋 Request method:', req.method);
  console.log('📋 Request headers:', req.headers);
  
  try {
    const authHeader = req.headers['authorization'];
    console.log('🔑 Auth header:', authHeader);
    
    const token = authHeader && authHeader.split(' ')[1];
    console.log('🎫 Token extracted:', token ? 'Token present' : 'No token');
    
    if (!token) {
      console.log('❌ No token provided');
      return res.status(401).json({ message: 'Token de acceso requerido' });
    }
    
    console.log('🔍 [SERVER-SIMPLE] Verifying JWT token');
    console.log('🔑 JWT Secret exists:', !!process.env.JWT_SECRET);
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    console.log('✅ Token verified successfully');
    console.log('👤 Decoded token user ID:', decoded.userId);
    
    // Get user from database
    console.log('🔍 [SERVER-SIMPLE] Fetching user from database');
    const user = await User.findById(decoded.userId).select('-password');
    
    console.log('👤 User found:', !!user);
    if (user) {
      console.log('👤 User details:', {
        id: user._id,
        email: user.email,
        name: user.name,
        isActive: user.isActive
      });
    }
    
    if (!user) {
      console.log('❌ User not found in database');
      return res.status(401).json({ message: 'Usuario no encontrado' });
    }
    
    if (!user.isActive) {
      console.log('❌ User account is deactivated');
      return res.status(401).json({ message: 'Cuenta desactivada' });
    }
    
    console.log('✅ [SERVER-SIMPLE] Authentication successful');
    console.log('👤 User added to request:', user._id);
    req.user = user;
    next();
  } catch (error) {
    console.error('❌ [SERVER-SIMPLE] Authentication error:', error);
    console.error('❌ Error name:', error.name);
    console.error('❌ Error message:', error.message);
    
    if (error.name === 'JsonWebTokenError') {
      console.log('❌ Invalid JWT token');
      return res.status(401).json({ message: 'Token inválido' });
    }
    
    if (error.name === 'TokenExpiredError') {
      console.log('❌ JWT token expired');
      return res.status(401).json({ message: 'Token expirado' });
    }
    
    console.error('❌ [SERVER-SIMPLE] Unexpected authentication error:', error);
    return res.status(500).json({ message: 'Error de autenticación' });
  }
};

// Get current user endpoint
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }
    
    if (!user.isActive) {
      return res.status(401).json({ message: 'Cuenta desactivada' });
    }
    
    res.json({
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
        profile: user.profile,
        career: user.career,
        skills: user.skills,
        languages: user.languages,
        subscription: user.subscription,
        preferences: user.preferences,
        stats: user.stats
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// User profile endpoint
app.get('/api/user/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }
    
    res.json({ user });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// Dashboard stats endpoint
app.get('/api/dashboard/stats', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user's resumes count
    const resumesCount = await Resume.countDocuments({ userId });
    
    // Get user's matches count
    const matchesCount = await Match.countDocuments({ userId });
    
    // Get user's applied jobs count
    const appliedJobsCount = await Match.countDocuments({ 
      userId, 
      status: 'applied' 
    });
    
    // Calculate average match score
    const matches = await Match.find({ userId });
    const averageScore = matches.length > 0 
      ? matches.reduce((sum, match) => sum + (match.matchScore?.overall || 0), 0) / matches.length
      : 0;
    
    const stats = {
      totalResumes: resumesCount,
      totalMatches: matchesCount,
      totalApplied: appliedJobsCount,
      averageMatchScore: Math.round(averageScore),
      scoreChange: 5, // Mock data
      appliedChange: 2, // Mock data
      resumesChange: 1, // Mock data
      matchesChange: 8 // Mock data
    };
    
    res.json({ stats });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// Resumes endpoints
app.get('/api/resumes', authenticateToken, async (req, res) => {
  try {
    const resumes = await Resume.find({ userId: req.user.id })
      .sort({ uploadedAt: -1 });
    res.json({ resumes });
  } catch (error) {
    console.error('Resumes error:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// Upload resume endpoint
app.post('/api/resumes/upload', authenticateToken, async (req, res) => {
  console.log('🚀 [SERVER-SIMPLE] Upload endpoint called');
  console.log('📋 Request headers:', req.headers);
  console.log('📋 Content-Type:', req.headers['content-type']);
  console.log('📋 Content-Length:', req.headers['content-length']);
  console.log('👤 User ID:', req.user?.id);
  
  try {
    const multer = require('multer');
    const path = require('path');
    const fs = require('fs');
    
    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(__dirname, '../uploads/resumes');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    // Configure multer for file upload
    const storage = multer.diskStorage({
      destination: (req, file, cb) => {
        console.log('📁 Saving file to directory:', uploadsDir);
        cb(null, uploadsDir);
      },
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const extension = path.extname(file.originalname);
        // Clean the original name to avoid encoding issues
        const cleanName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
        const filename = `resume-${req.user.id}-${uniqueSuffix}${extension}`;
        console.log('📁 Generated filename:', filename);
        cb(null, filename);
      }
    });
    
    const fileFilter = (req, file, cb) => {
      console.log('🔍 File filter checking:', {
        originalname: file.originalname,
        mimetype: file.mimetype,
        size: file.size
      });
      
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ];
      
      if (allowedTypes.includes(file.mimetype)) {
        console.log('✅ File type accepted:', file.mimetype);
        cb(null, true);
      } else {
        console.log('❌ File type rejected:', file.mimetype);
        cb(new Error('Tipo de archivo no permitido. Solo se aceptan PDF y DOC/DOCX.'), false);
      }
    };
    
    const upload = multer({
      storage: storage,
      fileFilter: fileFilter,
      limits: {
        fileSize: 50 * 1024 * 1024 // 50MB limit
      }
    }).single('resume');
    
    upload(req, res, async (err) => {
      console.log('📤 [SERVER-SIMPLE] Multer upload callback');
      console.log('📤 Request headers:', req.headers);
      console.log('📤 Request body keys:', Object.keys(req.body || {}));
      console.log('📤 Content-Type:', req.headers['content-type']);
      console.log('📤 Content-Length:', req.headers['content-length']);
      console.log('📤 Files in request:', req.files);
      console.log('📤 Single file:', req.file);
      
      if (err) {
        console.error('❌ Upload error:', err);
        return res.status(400).json({ 
          message: err.message || 'Error al subir el archivo' 
        });
      }
      
      if (!req.file) {
        console.log('❌ [SERVER-SIMPLE] No file uploaded');
        console.log('📋 Request body:', req.body);
        console.log('📄 Files object:', req.files);
        return res.status(400).json({ 
          message: 'No se ha seleccionado ningún archivo' 
        });
      }
      
      console.log('📁 [SERVER-SIMPLE] File upload details:', {
        originalName: req.file.originalname,
        filename: req.file.filename,
        size: req.file.size,
        mimetype: req.file.mimetype,
        path: req.file.path
      });
      
      // Debug específico para archivos incompletos
      console.log('📊 [SERVER-SIMPLE] File size analysis:');
      console.log('📊 Original size in bytes:', req.file.size);
      console.log('📊 Size in KB:', (req.file.size / 1024).toFixed(2));
      console.log('📊 Size in MB:', (req.file.size / (1024 * 1024)).toFixed(2));
      console.log('📊 Is size 0?', req.file.size === 0);
      console.log('📊 Is size undefined?', req.file.size === undefined);
      console.log('📊 Is size null?', req.file.size === null);
      
                   // Clean the original name to avoid encoding issues
             const cleanOriginalName = req.file.originalname.replace(/[^\w\s.-]/g, '');
             
             // Create resume record in database
             const newResume = new Resume({
               userId: req.user.id,
               originalName: cleanOriginalName,
               fileName: req.file.filename,
               fileUrl: `/uploads/resumes/${req.file.filename}`,
               fileSize: req.file.size,
               mimeType: req.file.mimetype,
               uploadedAt: new Date(),
               analysis: {
                 status: 'pending',
                 score: null,
                 recommendations: [],
                 skills: [],
                 experience: [],
                 education: [],
                 languages: []
               }
             });
      
      const savedResume = await newResume.save();
      
      // Verify file exists on disk
      const fs = require('fs');
      const filePath = path.join(uploadsDir, req.file.filename);
      if (fs.existsSync(filePath)) {
        const stats = fs.statSync(filePath);
        console.log('✅ File saved successfully:', {
          path: filePath,
          size: stats.size,
          sizeInMB: (stats.size / (1024 * 1024)).toFixed(2) + ' MB'
        });
        
        // Read first few bytes to verify file integrity
        const fileBuffer = fs.readFileSync(filePath);
        console.log('📄 File integrity check:', {
          bufferLength: fileBuffer.length,
          firstBytes: fileBuffer.slice(0, 10).toString('hex'),
          isPDF: fileBuffer.slice(0, 4).toString() === '%PDF'
        });
      } else {
        console.error('❌ File not found on disk:', filePath);
      }
      
      // Start AI analysis immediately
      console.log(`🚀 [UPLOAD] Starting immediate analysis for resume: ${savedResume._id}`);
      analyzeResume(savedResume._id).catch(error => {
        console.error('❌ [UPLOAD] Resume analysis error:', error);
      });
      
      res.status(201).json({
        message: 'CV subido exitosamente',
        resume: savedResume
      });
    });
    
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

       // Delete resume endpoint
       app.delete('/api/resumes/:id', authenticateToken, async (req, res) => {
         try {
           const { id } = req.params;
           
           const resume = await Resume.findOne({ 
             _id: id, 
             userId: req.user.id 
           });
           
           if (!resume) {
             return res.status(404).json({ message: 'CV no encontrado' });
           }
           
           // Delete file from filesystem
           const fs = require('fs');
           const path = require('path');
           const filePath = path.join(__dirname, '../uploads/resumes', resume.fileName);
           
           if (fs.existsSync(filePath)) {
             fs.unlinkSync(filePath);
           }
           
           // Delete from database
           await Resume.findByIdAndDelete(id);
           
           res.json({ message: 'CV eliminado exitosamente' });
           
         } catch (error) {
           console.error('Delete resume error:', error);
           res.status(500).json({ message: 'Error interno del servidor' });
         }
       });

       // Get resume by ID endpoint
       app.get('/api/resumes/:id', authenticateToken, async (req, res) => {
         try {
           const { id } = req.params;
           
           const resume = await Resume.findOne({ 
             _id: id, 
             userId: req.user.id 
           });
           
           if (!resume) {
             return res.status(404).json({ message: 'CV no encontrado' });
           }
           
           res.json({ resume });
           
         } catch (error) {
           console.error('Get resume error:', error);
           res.status(500).json({ message: 'Error interno del servidor' });
         }
       });

       // Re-analyze resume endpoint
       app.post('/api/resumes/:id/reanalyze', authenticateToken, async (req, res) => {
         try {
           const { id } = req.params;
           
           const resume = await Resume.findOne({ 
             _id: id, 
             userId: req.user.id 
           });
           
           if (!resume) {
             return res.status(404).json({ message: 'CV no encontrado' });
           }
           
           console.log(`🔄 [REANALYZE] Re-analyzing resume: ${id}`);
           
           // Start analysis
           analyzeResume(id).catch(error => {
             console.error('❌ [REANALYZE] Resume analysis error:', error);
           });
           
           res.json({ 
             message: 'Análisis iniciado',
             resumeId: id
           });
           
         } catch (error) {
           console.error('Re-analyze resume error:', error);
           res.status(500).json({ message: 'Error interno del servidor' });
         }
       });

       // Download resume endpoint
       app.get('/api/resumes/:id/download', authenticateToken, async (req, res) => {
         try {
           const { id } = req.params;
           
           const resume = await Resume.findOne({ 
             _id: id, 
             userId: req.user.id 
           });
           
           if (!resume) {
             return res.status(404).json({ message: 'CV no encontrado' });
           }
           
           const fs = require('fs');
           const path = require('path');
           const filePath = path.join(__dirname, '../uploads/resumes', resume.fileName);
           
           if (!fs.existsSync(filePath)) {
             return res.status(404).json({ message: 'Archivo no encontrado' });
           }
           
           res.download(filePath, resume.originalName);
           
         } catch (error) {
           console.error('Download resume error:', error);
           res.status(500).json({ message: 'Error interno del servidor' });
         }
       });

               // Auto-optimize resume for recommended jobs
        app.post('/api/resumes/:id/auto-optimize', authenticateToken, async (req, res) => {
          try {
            const fs = require('fs');
            const { id } = req.params;
            
            const resume = await Resume.findOne({ _id: id, userId: req.user.id });
            if (!resume) {
              return res.status(404).json({ message: 'CV no encontrado' });
            }
            
                // Get recommended jobs for this user using AI-driven parameters
    const userResumes = await Resume.find({ userId: req.user.id });
    
    // Use AI to generate search parameters from CV analysis
    const searchParams = await generateSearchParametersFromCV(userResumes);
    console.log('🎯 AI-generated search parameters for auto-optimization:', searchParams);
    
    let scrapedJobs = [];
    try {
      scrapedJobs = await jobScraper.scrapeJobs(
        searchParams.keywords, 
        searchParams.location, 
        5, // Get top 5 jobs
        searchParams.jobType,
        searchParams.experienceLevel
      );
    } catch (error) {
      console.error('❌ Error getting jobs for auto-optimization:', error);
      return res.status(500).json({ 
        message: 'Error al obtener trabajos para optimización automática',
        error: error.message 
      });
    }
            
            if (scrapedJobs.length === 0) {
              return res.status(404).json({ 
                message: 'No se encontraron trabajos reales para optimización automática' 
              });
            }
            
            // Find the best matching job (highest match score)
            const bestJob = scrapedJobs.reduce((best, current) => {
              return (current.matchScore || 0) > (best.matchScore || 0) ? current : best;
            });
            
            console.log(`🎯 Auto-optimizing for job: ${bestJob.title} at ${bestJob.company} (Score: ${bestJob.matchScore})`);
           
           // Get file path and extract text
           const filePath = path.join(__dirname, '../uploads/resumes', resume.fileName);
           if (!fs.existsSync(filePath)) {
             return res.status(404).json({ message: 'Archivo de CV no encontrado' });
           }
           
           const resumeText = await aiAnalysisService.extractTextFromFile(filePath, resume.mimeType);
           
           if (!resumeText || resumeText.trim().length < 50) {
             return res.status(400).json({ message: 'No se pudo extraer texto suficiente del CV' });
           }
           
           // Optimize with AI
           console.log(`🎯 Auto-optimizing resume ${id} for job: ${bestJob.title}`);
           const optimization = await aiAnalysisService.optimizeResumeForJob(
             resumeText, 
             bestJob.title, 
             bestJob.description
           );
           
           // Update resume with optimization results
           const updatedRecommendations = [
             ...(resume.analysis?.recommendations || []),
             ...optimization.recommendations
           ];
           
           await Resume.findByIdAndUpdate(id, {
             'analysis.status': 'completed',
             'analysis.score': optimization.optimizedScore || resume.analysis?.score || 70,
             'analysis.recommendations': updatedRecommendations,
             'analysis.optimization': {
               jobTitle: bestJob.title,
               jobDescription: bestJob.description,
               optimizedScore: optimization.optimizedScore,
               keyChanges: optimization.keyChanges,
               missingSkills: optimization.missingSkills,
               strengthsToHighlight: optimization.strengthsToHighlight,
               summary: optimization.summary,
               optimizedAt: new Date()
             },
             lastAnalyzed: new Date()
           });
           
                       res.json({ 
              message: 'CV optimizado automáticamente para trabajos recomendados', 
              newScore: optimization.optimizedScore,
              optimization: optimization,
              recommendedJob: {
                title: bestJob.title,
                company: bestJob.company,
                location: bestJob.location,
                description: bestJob.description,
                requirements: bestJob.requirements,
                matchScore: bestJob.matchScore,
                source: bestJob.source,
                url: bestJob.url,
                salary: bestJob.salary,
                jobType: bestJob.jobType
              },
              availableJobs: scrapedJobs.length
            });
         } catch (error) {
           console.error('Auto-optimize resume error:', error);
           res.status(500).json({ message: 'Error interno del servidor' });
         }
       });

       // Manual optimize resume endpoint with real AI
       app.post('/api/resumes/:id/optimize', authenticateToken, async (req, res) => {
         try {
           const fs = require('fs');
           const { id } = req.params;
           const { jobTitle, jobDescription } = req.body;

           const resume = await Resume.findOne({ _id: id, userId: req.user.id });
           if (!resume) {
             return res.status(404).json({ message: 'CV no encontrado' });
           }

           // Get file path
           const filePath = path.join(__dirname, '../uploads/resumes', resume.fileName);
           if (!fs.existsSync(filePath)) {
             return res.status(404).json({ message: 'Archivo de CV no encontrado' });
           }

           // Extract text from file
           const resumeText = await aiAnalysisService.extractTextFromFile(filePath, resume.mimeType);
           
           if (!resumeText || resumeText.trim().length < 50) {
             return res.status(400).json({ message: 'No se pudo extraer texto suficiente del CV' });
           }

           // Optimize with AI
           console.log(`🎯 Optimizing resume ${id} for job: ${jobTitle}`);
           const optimization = await aiAnalysisService.optimizeResumeForJob(
             resumeText, 
             jobTitle, 
             jobDescription
           );

           // Update resume with optimization results
           const updatedRecommendations = [
             ...(resume.analysis?.recommendations || []),
             ...optimization.recommendations
           ];

           await Resume.findByIdAndUpdate(id, {
             'analysis.status': 'completed',
             'analysis.score': optimization.optimizedScore || resume.analysis?.score || 70,
             'analysis.recommendations': updatedRecommendations,
             'analysis.optimization': {
               jobTitle,
               jobDescription,
               optimizedScore: optimization.optimizedScore,
               keyChanges: optimization.keyChanges,
               missingSkills: optimization.missingSkills,
               strengthsToHighlight: optimization.strengthsToHighlight,
               summary: optimization.summary,
               optimizedAt: new Date()
             },
             lastAnalyzed: new Date()
           });

           res.json({ 
             message: 'CV optimizado exitosamente', 
             newScore: optimization.optimizedScore,
             optimization: optimization
           });
         } catch (error) {
           console.error('Optimize resume error:', error);
           res.status(500).json({ message: 'Error interno del servidor' });
         }
       });

// Import AI analysis service
const aiAnalysisService = require('./services/aiAnalysis');

// Import job scraping and matching services
const jobScraper = require('./services/seleniumJobScraper');
const jobMatchingService = require('./services/jobMatching');

// Simple in-memory cache for scraped jobs
const jobCache = {
  data: new Map(),
  timestamps: new Map(),
  CACHE_DURATION: 30 * 60 * 1000, // 30 minutes
  
  set(key, value) {
    this.data.set(key, value);
    this.timestamps.set(key, Date.now());
  },
  
  get(key) {
    const timestamp = this.timestamps.get(key);
    if (!timestamp || Date.now() - timestamp > this.CACHE_DURATION) {
      this.data.delete(key);
      this.timestamps.delete(key);
      return null;
    }
    return this.data.get(key);
  },
  
  clear() {
    this.data.clear();
    this.timestamps.clear();
  }
};

// Helper function to generate search keywords
function generateSearchKeywords(userSkills) {
  const skillToJobMap = {
    'redes': ['ingeniero redes', 'administrador redes', 'técnico redes'],
    'cisco': ['ingeniero cisco', 'administrador cisco', 'técnico cisco'],
    'seguridad': ['ingeniero seguridad', 'analista seguridad', 'técnico seguridad'],
    'python': ['desarrollador python', 'programador python', 'ingeniero software'],
    'javascript': ['desarrollador javascript', 'frontend developer', 'full stack developer'],
    'react': ['desarrollador react', 'frontend developer', 'react developer'],
    'node.js': ['desarrollador node.js', 'backend developer', 'full stack developer'],
    'mongodb': ['desarrollador mongodb', 'database administrator', 'backend developer'],
    'aws': ['ingeniero aws', 'devops engineer', 'cloud engineer'],
    'docker': ['devops engineer', 'ingeniero docker', 'container specialist'],
    'linux': ['administrador linux', 'ingeniero sistemas', 'devops engineer']
  };
  
  const keywords = [];
  
  userSkills.forEach(skill => {
    if (skillToJobMap[skill]) {
      keywords.push(...skillToJobMap[skill]);
    }
  });
  
  // Add default keywords if no specific matches
  if (keywords.length === 0) {
    keywords.push('ingeniero redes', 'técnico seguridad', 'desarrollador junior');
  }
  
  // Remove duplicates and limit to 5 keywords
  return [...new Set(keywords)].slice(0, 5);
}

// AI-driven function to generate search parameters from CV analysis
async function generateSearchParametersFromCV(userResumes, userCountry = 'Costa Rica') {
  try {
    console.log('🤖 Generating AI-driven search parameters from CV analysis...');
    
    if (!userResumes || userResumes.length === 0) {
      console.log('⚠️ No resumes found, using default parameters');
      return {
        keywords: ['desarrollador junior', 'ingeniero junior'],
        location: 'Madrid',
        jobType: 'fulltime',
        experienceLevel: 'junior',
        country: userCountry
      };
    }

    // Get the most recent resume with analysis
    const latestResume = userResumes
      .filter(r => r.analysis && r.analysis.status === 'completed')
      .sort((a, b) => new Date(b.lastAnalyzed) - new Date(a.lastAnalyzed))[0];

    if (!latestResume) {
      console.log('⚠️ No analyzed resume found, using default parameters');
      return {
        keywords: ['desarrollador junior', 'ingeniero junior'],
        location: 'Madrid',
        jobType: 'fulltime',
        experienceLevel: 'junior',
        country: userCountry
      };
    }

    // Extract skills and experience from the resume analysis
    const skills = latestResume.analysis.skills || [];
    const experience = latestResume.analysis.experience || [];
    const education = latestResume.analysis.education || [];
    
    // Determinar ubicación basada en el país del usuario
    let defaultLocation = 'New York';
    if (userCountry === 'Spain') {
      defaultLocation = 'Madrid';
    } else if (userCountry === 'Mexico') {
      defaultLocation = 'Ciudad de México';
    } else if (userCountry === 'Argentina') {
      defaultLocation = 'Buenos Aires';
    } else if (userCountry === 'Colombia') {
      defaultLocation = 'Bogotá';
    } else if (userCountry === 'Chile') {
      defaultLocation = 'Santiago';
    } else if (userCountry === 'Peru') {
      defaultLocation = 'Lima';
    } else if (userCountry === 'Costa Rica') {
      defaultLocation = 'San José';
    } else if (userCountry === 'United Kingdom') {
      defaultLocation = 'London';
    }
    
    // Create a comprehensive prompt for AI to generate search parameters
    const prompt = `Analiza este CV y genera parámetros de búsqueda de trabajo optimizados:

HABILIDADES: ${skills.map(s => s.name).join(', ')}
EXPERIENCIA: ${experience.map(e => `${e.role} en ${e.company} (${e.duration})`).join(', ')}
EDUCACIÓN: ${education.map(e => `${e.degree} en ${e.institution}`).join(', ')}
PUNTAJE DEL CV: ${latestResume.analysis.score || 70}
PAÍS DEL USUARIO: ${userCountry}

INSTRUCCIONES:
- Analiza las habilidades del usuario y determina su área profesional principal
- Genera keywords específicas para esa área profesional
- Considera el nivel de experiencia del usuario
- Para la ubicación, usa SOLO "${defaultLocation}"
- Máximo 5 keywords, siendo específicas y relevantes para el área del usuario

Genera y devuelve en formato JSON:
{
  "keywords": ["palabras clave específicas para el área profesional del usuario (máximo 5)"],
  "location": "${defaultLocation}",
  "jobType": "fulltime/parttime/internship",
  "experienceLevel": "junior/mid/senior",
  "industry": "sector/industria principal del usuario",
  "salaryRange": "rango salarial apropiado para el nivel",
  "remotePreference": "presencial/híbrido/remoto",
  "prioritySkills": ["habilidades más importantes para destacar"]
}

Solo devuelve el JSON, sin texto adicional.`;

    // Use AI to generate search parameters
    const aiAnalysisService = require('./services/aiAnalysis');
    
    // Determine default location based on country
    if (userCountry === 'Spain') {
      defaultLocation = 'Madrid';
    } else if (userCountry === 'Mexico') {
      defaultLocation = 'Ciudad de México';
    } else if (userCountry === 'Argentina') {
      defaultLocation = 'Buenos Aires';
    } else if (userCountry === 'Colombia') {
      defaultLocation = 'Bogotá';
    } else if (userCountry === 'Chile') {
      defaultLocation = 'Santiago';
    } else if (userCountry === 'Peru') {
      defaultLocation = 'Lima';
    } else if (userCountry === 'Costa Rica') {
      defaultLocation = 'San José';
    } else if (userCountry === 'United Kingdom') {
      defaultLocation = 'London';
    }
    
    try {
      const searchParams = await aiAnalysisService.analyzeResumeWithAI(prompt);

    if (searchParams && typeof searchParams === 'object') {
      console.log('✅ AI-generated search parameters:', searchParams);
      return {
        keywords: searchParams.keywords || ['desarrollador junior'],
          location: searchParams.location || defaultLocation,
        jobType: searchParams.jobType || 'fulltime',
        experienceLevel: searchParams.experienceLevel || 'junior',
        industry: searchParams.industry || '',
        salaryRange: searchParams.salaryRange || '',
        remotePreference: searchParams.remotePreference || 'presencial',
          prioritySkills: searchParams.prioritySkills || [],
          country: userCountry
      };
      }
    } catch (aiError) {
      console.log('⚠️ AI analysis failed, using fallback parameters');
    }

    // Fallback to basic keyword generation
    console.log('⚠️ AI analysis failed, using fallback parameters');
    
    // Generate generic keywords based on skills
    let fallbackKeywords = [];
    
    if (skills.length > 0) {
      // Use the first 3 skills to generate keywords
      fallbackKeywords = skills.slice(0, 3).map(skill => {
        const skillName = skill.name.toLowerCase();
        if (skillName.includes('redes') || skillName.includes('network')) {
          return 'network engineer';
        } else if (skillName.includes('programación') || skillName.includes('programming')) {
          return 'software developer';
        } else if (skillName.includes('diseño') || skillName.includes('design')) {
          return 'designer';
        } else {
          return `${skill.name} professional`;
        }
      });
    } else {
      fallbackKeywords = ['professional', 'specialist', 'analyst'];
    }
    
    return {
             keywords: fallbackKeywords,
      location: defaultLocation,
       jobType: 'fulltime',
       experienceLevel: 'junior',
      industry: '',
      salaryRange: '',
      remotePreference: 'presencial',
      prioritySkills: skills.slice(0, 5).map(s => s.name),
      country: userCountry
    };

  } catch (error) {
    console.error('❌ Error generating AI search parameters:', error);
    
    // Use the already defined defaultLocation variable
    return {
      keywords: ['desarrollador junior', 'ingeniero junior'],
      location: defaultLocation,
      jobType: 'fulltime',
      experienceLevel: 'junior',
      industry: '',
      salaryRange: '',
      remotePreference: 'presencial',
      prioritySkills: [],
      country: userCountry
    };
  }
}

// Real AI resume analysis function
async function analyzeResume(resumeId) {
  try {
    console.log(`🔍 Starting AI analysis for resume ${resumeId}`);
    
    // Get resume from database
    const resume = await Resume.findById(resumeId);
    if (!resume) {
      console.error(`❌ Resume not found: ${resumeId}`);
      throw new Error('Resume not found');
    }

    console.log(`📄 Resume found: ${resume.fileName}`);

    // Get file path
    const filePath = path.join(__dirname, '../uploads/resumes', resume.fileName);
    const fs = require('fs');
    
    console.log(`📁 Checking file path: ${filePath}`);
    if (!fs.existsSync(filePath)) {
      console.error(`❌ File not found: ${filePath}`);
      throw new Error('Resume file not found');
    }

    console.log(`✅ File exists: ${filePath}`);

    // Extract text from file
    console.log(`📄 Extracting text from ${resume.fileName}`);
    const resumeText = await aiAnalysisService.extractTextFromFile(filePath, resume.mimeType);
    
    console.log(`📄 Extracted text length: ${resumeText?.length || 0}`);
    
    if (!resumeText || resumeText.trim().length < 50) {
      console.error(`❌ Insufficient text extracted: ${resumeText?.length || 0} characters`);
      throw new Error('Insufficient text extracted from resume');
    }

    // Analyze with AI
    console.log(`🤖 Analyzing resume with AI...`);
    console.log(`🤖 Text preview: ${resumeText.substring(0, 200)}...`);
    
    const analysis = await aiAnalysisService.analyzeResumeWithAI(resumeText);
    
    console.log(`✅ AI analysis completed. Score: ${analysis?.score || 'N/A'}`);

    // Update resume with analysis results
    console.log(`💾 Updating resume in database...`);
    await Resume.findByIdAndUpdate(resumeId, {
      'analysis.status': 'completed',
      'analysis.score': analysis.score || 70,
      'analysis.skills': analysis.skills || [],
      'analysis.experience': analysis.experience || [],
      'analysis.education': analysis.education || [],
      'analysis.languages': analysis.languages || [],
      'analysis.recommendations': analysis.recommendations || [],
      'analysis.summary': analysis.summary || '',
      'analysis.strengths': analysis.strengths || [],
      'analysis.weaknesses': analysis.weaknesses || [],
      lastAnalyzed: new Date()
    });

    console.log(`✅ Resume ${resumeId} analyzed successfully with AI (Score: ${analysis.score})`);
    
  } catch (error) {
    console.error('❌ Resume analysis error:', error);
    console.error('❌ Error stack:', error.stack);
    
    // Update resume with failed status
    try {
      await Resume.findByIdAndUpdate(resumeId, {
        'analysis.status': 'failed',
        'analysis.recommendations': ['Error en análisis automático. Se recomienda revisión manual.'],
        lastAnalyzed: new Date()
      });
      console.log(`✅ Resume ${resumeId} marked as failed`);
    } catch (updateError) {
      console.error('❌ Error updating resume status:', updateError);
    }
  }
}

// Jobs endpoints
app.get('/api/jobs/recommended', authenticateToken, async (req, res) => {
  try {
    const { limit = 10, forceRefresh = false } = req.query;
    
    // Get user's resumes to analyze skills
    const userResumes = await Resume.find({ userId: req.user.id });
    
    // Get user's country from profile
    const user = await User.findById(req.user.id);
    const userCountry = user?.profile?.location?.country || 'Costa Rica';
    console.log(`🌍 User country for recommended jobs: ${userCountry}`);
    
    // Extract user skills from resumes
    const userSkills = userResumes
      .filter(resume => resume.analysis?.skills)
      .flatMap(resume => resume.analysis.skills.map(skill => skill.name.toLowerCase()))
      .filter((skill, index, arr) => arr.indexOf(skill) === index); // Remove duplicates
    
    // Use AI to generate search parameters from CV analysis
    const searchParams = await generateSearchParametersFromCV(userResumes, userCountry);
    console.log('🎯 AI-generated search parameters:', searchParams);
    
    // Create cache key based on AI parameters
    const cacheKey = `jobs_${searchParams.keywords.join('_')}_${searchParams.location}_${limit}`;
    
    console.log(`🔍 Searching for jobs with AI-generated parameters:`, {
      keywords: searchParams.keywords,
      location: searchParams.location,
      jobType: searchParams.jobType,
      experienceLevel: searchParams.experienceLevel
    });
    
    // Check cache first (unless force refresh is requested)
    if (!forceRefresh) {
      const cachedJobs = jobCache.get(cacheKey);
      if (cachedJobs) {
        console.log('✅ Using cached jobs');
        return res.json({ jobs: cachedJobs });
      }
    }
    
    // Check if user explicitly requested fresh jobs
    const shouldForceRefresh = req.query.forceRefresh === 'true';
    
    if (!shouldForceRefresh) {
      // Return cached or empty jobs without scraping
      const cachedJobs = jobCache.get(cacheKey) || [];
      console.log(`✅ Using ${cachedJobs.length} cached jobs (no scraping)`);
      return res.json({ jobs: cachedJobs });
    }
    
    // Only scrape if explicitly requested
    console.log('🔄 Scraping fresh jobs (explicitly requested)...');
    let scrapedJobs = [];
    
    try {
      scrapedJobs = await jobScraper.scrapeJobs(
        searchParams.keywords, 
        searchParams.location, 
        parseInt(limit) * 2,
        searchParams.jobType,
        searchParams.experienceLevel
      );
    } catch (error) {
      console.error('❌ Job scraping failed:', error.message);
      scrapedJobs = []; // Ensure it's empty to trigger fallback
    }
    
    if (scrapedJobs.length === 0) {
      // No jobs found - return empty array instead of mock jobs
      console.log('⚠️ No real jobs found - returning empty array');
      res.json({ jobs: [] });
      return;
    } else {
      // Use scraped jobs and calculate match scores
      console.log(`✅ Using ${scrapedJobs.length} scraped jobs`);
      
      // Calculate match scores for scraped jobs using AI-enhanced analysis
      const scoredJobs = scrapedJobs.map(job => {
        let score = 0;
        const jobSkills = job.requirements?.skills || [];
        const jobExperience = job.requirements?.experience || '';
        const jobEducation = job.requirements?.education || '';
        const jobSeniority = job.requirements?.seniority || 'junior';
        
        // Enhanced skill matching (25 points max)
        userSkills.forEach(userSkill => {
          const userSkillLower = userSkill.toLowerCase();
          jobSkills.forEach(jobSkill => {
            const jobSkillLower = jobSkill.toLowerCase();
            if (jobSkillLower.includes(userSkillLower) || userSkillLower.includes(jobSkillLower)) {
              score += 5; // 5 points per matching skill
            }
          });
        });
        
        // Experience level matching (20 points max)
        if (jobExperience) {
          const expLower = jobExperience.toLowerCase();
          if (expLower.includes('0-2') || expLower.includes('1-3') || expLower.includes('junior') || expLower.includes('entry level')) {
            score += 20; // Perfect for student/junior
          } else if (expLower.includes('2-4') || expLower.includes('3-5') || expLower.includes('mid')) {
            score += 15; // Good for student with some experience
          } else if (expLower.includes('5+') || expLower.includes('senior')) {
            score += 5; // Less suitable for student
          }
        }
        
        // Education matching (15 points max)
        if (jobEducation && userResumes.length > 0) {
          const hasEducation = userResumes.some(resume => 
            resume.analysis?.education && resume.analysis.education.length > 0
          );
          if (hasEducation) {
            score += 15;
          }
        }
        
        // Location bonus (10 points for local jobs)
        if (job.isLocal) {
          score += 10;
        }
        
        // Seniority matching (10 points max)
        if (jobSeniority === 'junior') {
          score += 10;
        } else if (jobSeniority === 'mid') {
          score += 5;
        }
        
        // Source reliability bonus (5 points for LinkedIn)
        if (job.source === 'LinkedIn') {
          score += 5;
        }
        
        // Recent posting bonus (5 points for jobs posted recently)
        if (job.postedTime && job.postedTime.includes('hoy') || job.postedTime.includes('1 día')) {
          score += 5;
        }
        
        return { 
          ...job, 
          matchScore: Math.min(score, 100),
          matchDetails: {
            skillMatch: Math.min(userSkills.filter(us => 
              jobSkills.some(js => js.toLowerCase().includes(us.toLowerCase()) || us.toLowerCase().includes(js.toLowerCase()))
            ).length * 5, 25),
            experienceMatch: score - (job.isLocal ? 10 : 0) - (job.source === 'LinkedIn' ? 5 : 0) - (job.postedTime && job.postedTime.includes('hoy') ? 5 : 0),
            locationBonus: job.isLocal ? 10 : 0,
            sourceBonus: job.source === 'LinkedIn' ? 5 : 0,
            recencyBonus: job.postedTime && job.postedTime.includes('hoy') ? 5 : 0
          }
        };
      });
      
      // Sort by score and return top matches
      const recommendedJobs = scoredJobs
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, parseInt(limit));
      
      // Cache the results
      jobCache.set(cacheKey, recommendedJobs);
      
      res.json({ jobs: recommendedJobs });
    }
  } catch (error) {
    console.error('Jobs error:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// Clear job cache endpoint (for testing)
app.post('/api/jobs/clear-cache', authenticateToken, async (req, res) => {
  try {
    jobCache.clear();
    console.log('🗑️ Job cache cleared');
    res.json({ message: 'Cache limpiado exitosamente' });
  } catch (error) {
    console.error('Cache clear error:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// Force refresh jobs endpoint
app.post('/api/jobs/refresh', authenticateToken, async (req, res) => {
  try {
    console.log('🔄 Force refreshing jobs...');
    
    // Get user's resumes to analyze skills
    const userResumes = await Resume.find({ userId: req.user.id });
    
    // Get user's country from profile
    const user = await User.findById(req.user.id);
    const userCountry = user?.profile?.location?.country || 'Costa Rica';
    console.log(`🌍 User country for jobs: ${userCountry}`);
    
    // Use AI to generate search parameters from CV analysis
    const searchParams = await generateSearchParametersFromCV(userResumes, userCountry);
    console.log('🎯 AI-generated search parameters for refresh:', searchParams);
    
    // Scrape real jobs from LinkedIn and Indeed
    let scrapedJobs = [];
    
    try {
      scrapedJobs = await jobScraper.scrapeJobs(
        searchParams.keywords, 
        searchParams.location, 
        20,
        searchParams.jobType,
        searchParams.experienceLevel
      );
    } catch (error) {
      console.error('❌ Job refresh scraping failed:', error.message);
      return res.status(500).json({ 
        message: 'Error al obtener trabajos. Intenta más tarde.',
        jobs: []
      });
    }
    
    if (scrapedJobs.length === 0) {
      return res.status(404).json({ 
        message: 'No se pudieron obtener trabajos. Intenta más tarde.',
        jobs: []
      });
    }
    
    // Calculate match scores for scraped jobs
    const scoredJobs = scrapedJobs.map(job => {
      let score = 0;
      const jobSkills = job.requirements?.skills || [];
      
      // Calculate skill match score
      userSkills.forEach(userSkill => {
        if (jobSkills.some(jobSkill => 
          jobSkill.toLowerCase().includes(userSkill) || 
          userSkill.includes(jobSkill.toLowerCase())
        )) {
          score += 15;
        }
      });
      
      // Bonus for education match
      if (job.requirements?.education && userResumes.length > 0) {
        const hasEducation = userResumes.some(resume => 
          resume.analysis?.education && resume.analysis.education.length > 0
        );
        if (hasEducation) score += 10;
      }
      
      // Bonus for experience level match (student level)
      if (job.requirements?.experience && job.requirements.experience.includes('0-2') || job.requirements.experience.includes('0-3')) {
        score += 20; // Perfect for student
      }
      
      return { ...job, matchScore: Math.min(score, 100) };
    });
    
    // Sort by score and return top matches
    const recommendedJobs = scoredJobs
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 10);
    
    res.json({ 
      message: `Se encontraron ${recommendedJobs.length} trabajos nuevos`,
      jobs: recommendedJobs 
    });
    
  } catch (error) {
    console.error('❌ Job refresh error:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// AI-driven matches generation function - ONLY REAL JOBS
async function generateMatchesForUser(userId) {
  try {
    console.log('🤖 Generating AI-driven matches for user:', userId);
    
    // Get user's resumes and user info
    const userResumes = await Resume.find({ userId });
    const user = await User.findById(userId);
    
    if (!userResumes || userResumes.length === 0) {
      console.log('⚠️ No resumes found for user, cannot generate matches');
      return [];
    }

    // Get the most recent analyzed resume
    const latestResume = userResumes
      .filter(r => r.analysis && r.analysis.status === 'completed')
      .sort((a, b) => new Date(b.lastAnalyzed) - new Date(a.lastAnalyzed))[0];

    if (!latestResume) {
      console.log('⚠️ No analyzed resume found, cannot generate matches');
      return [];
    }

    // Get user's country from profile
          const userCountry = user?.profile?.location?.country || 'Costa Rica';
    console.log(`🌍 User country: ${userCountry}`);

    // Generate search parameters from CV analysis with user's country
    const searchParams = await generateSearchParametersFromCV(userResumes, userCountry);
    console.log('🎯 Generating matches with AI parameters:', searchParams);

    // Scrape real jobs from LinkedIn using our optimized scraper
    let scrapedJobs = [];
    try {
      console.log('🔄 Scraping real jobs from LinkedIn with optimized scraper...');
      
      // Use the skills from the CV to generate better keywords
      const userSkills = latestResume.analysis.skills?.map(s => s.name) || [];
      console.log(`🎯 User skills from CV: ${userSkills.join(', ')}`);
      
      // Generate keywords based on CV skills and user's country
      let keywords = [];
      
      // Add skills-based keywords
      if (userSkills.length > 0) {
        // Convert skills to job search keywords
        const skillKeywords = userSkills.map(skill => {
          const skillLower = skill.toLowerCase();
          if (skillLower.includes('javascript') || skillLower.includes('js')) {
            return 'javascript developer';
          } else if (skillLower.includes('react')) {
            return 'react developer';
          } else if (skillLower.includes('node') || skillLower.includes('nodejs')) {
            return 'node.js developer';
          } else if (skillLower.includes('python')) {
            return 'python developer';
          } else if (skillLower.includes('java')) {
            return 'java developer';
          } else if (skillLower.includes('html') || skillLower.includes('css')) {
            return 'frontend developer';
          } else if (skillLower.includes('sql') || skillLower.includes('database')) {
            return 'database developer';
          } else {
            return `${skill} developer`;
          }
        });
        keywords.push(...skillKeywords);
      }
      
      // Add country-specific keywords
      if (userCountry === 'Spain') {
        keywords.push('desarrollador junior', 'programador junior', 'ingeniero junior');
      } else if (userCountry === 'Mexico') {
        keywords.push('desarrollador junior', 'programador junior', 'ingeniero junior');
      } else if (userCountry === 'Argentina') {
        keywords.push('desarrollador junior', 'programador junior', 'ingeniero junior');
      } else if (userCountry === 'Costa Rica') {
        keywords.push('desarrollador junior', 'programador junior', 'ingeniero junior', 'network engineer');
      } else {
        keywords.push('junior developer', 'entry level developer', 'software developer');
      }
      
      // Remove duplicates and limit to top 5 keywords
      keywords = [...new Set(keywords)].slice(0, 5);
      
      console.log(`🔍 Using keywords for ${userCountry}: ${keywords.join(', ')}`);
      console.log(`📍 Location: ${searchParams.location}`);
      console.log(`🏢 Country filter: ${searchParams.country}`);
      
      scrapedJobs = await jobScraper.scrapeJobs(
        keywords,
        searchParams.location || 'Madrid',
        10, // Process 10 jobs per keyword for better quality
        searchParams.jobType,
        searchParams.experienceLevel,
        searchParams.country
      );
      console.log(`✅ Successfully scraped ${scrapedJobs.length} jobs from LinkedIn`);
    } catch (error) {
      console.error('❌ Error scraping jobs for matches:', error);
      console.log('❌ No real jobs available - cannot generate matches');
      return []; // Return empty array instead of using sample jobs
    }

    // If no real jobs found, return empty array
    if (scrapedJobs.length === 0) {
      console.log('❌ No real jobs found - cannot generate matches');
      return [];
    }

    // Apply AI-powered filtering based on CV
    console.log('🔍 Applying AI-powered filtering based on CV...');
    const filteredJobs = await filterJobsByCV(scrapedJobs, latestResume.analysis, searchParams);
    console.log(`✅ AI filtered ${filteredJobs.length} relevant jobs from ${scrapedJobs.length} total jobs`);
    
    if (filteredJobs.length === 0) {
      console.log('❌ No relevant jobs found after filtering - cannot generate matches');
      return [];
    }

    // Calculate AI-driven match scores for filtered jobs
    const matches = [];
    const userSkills = latestResume.analysis.skills || [];
    const userExperience = latestResume.analysis.experience || [];
    const userEducation = latestResume.analysis.education || [];

    for (const job of filteredJobs) {
      try {
        // Use AI to calculate comprehensive match score
        const matchScore = await calculateAIMatchScore(
          latestResume.analysis,
          job,
          searchParams
        );

        // Only include matches with reasonable scores (above 40%)
        if (matchScore.overall >= 40) {
          // Ensure job data is properly structured
          const jobTitle = job.title || job.jobTitle || 'Trabajo sin título';
          const jobCompany = job.company || job.companyName || 'Empresa no especificada';
          const jobLocation = job.location || job.city || 'Ubicación no especificada';
          
          console.log(`🎯 Creating match for: ${jobTitle} at ${jobCompany} in ${jobLocation} (Score: ${matchScore.overall})`);
          
          // Create or update match in database
          const matchData = {
            userId: userId,
            resumeId: latestResume._id,
            jobId: job._id || `job_${Date.now()}_${Math.random()}`,
            job: {
              title: jobTitle,
              company: { name: jobCompany, logo: null },
              location: { city: jobLocation, country: job.country || userCountry },
              compensation: job.salary || { min: 0, max: 0, currency: 'EUR' },
              jobType: job.jobType || 'Tiempo completo',
              requirements: job.requirements || { skills: [], experience: '', education: '', seniority: 'junior' },
              description: job.description || '',
              postedAt: new Date(),
              source: job.source || 'LinkedIn',
              url: job.url || '',
              postedTime: job.postedTime || 'Hace 1 día'
            },
            matchScore: matchScore,
            status: 'pending',
            createdAt: new Date(),
            lastUpdated: new Date()
          };

          // Check if match already exists
          const existingMatch = await Match.findOne({
            userId: userId,
            'job.title': jobTitle,
            'job.company.name': jobCompany
          });

          if (existingMatch) {
            // Update existing match
            await Match.findByIdAndUpdate(existingMatch._id, {
              matchScore: matchScore,
              lastUpdated: new Date()
            });
            matches.push(await Match.findById(existingMatch._id));
          } else {
            // Create new match
            const newMatch = new Match(matchData);
            const savedMatch = await newMatch.save();
            matches.push(savedMatch);
          }
        }
      } catch (error) {
        console.error(`❌ Error processing match for job ${job.title}:`, error);
      }
    }

    console.log(`✅ Generated ${matches.length} AI-driven matches from LinkedIn`);
    return matches;

  } catch (error) {
    console.error('❌ Error generating matches:', error);
    return [];
  }
}

// Intelligent job filtering based on CV using AI
async function filterJobsByCV(jobs, resumeAnalysis, searchParams) {
  console.log('🔍 Applying AI-powered filtering based on CV...');
  
  const userSkills = resumeAnalysis.skills?.map(s => s.name) || [];
  const userExperience = resumeAnalysis.experience || [];
  const userEducation = resumeAnalysis.education || [];
  const userCountry = searchParams.country || 'United States';
  
  console.log(`🌍 Filtering for country: ${userCountry}`);
  console.log(`🎯 User skills: ${userSkills.join(', ')}`);
  
  // Use AI to filter jobs intelligently
  const aiAnalysisService = require('./services/aiAnalysis');
  
  const filteredJobs = [];
  
  for (const job of jobs) {
    try {
      // Create a prompt for AI to evaluate job relevance
      const prompt = `Analiza si este trabajo es relevante para el CV del usuario:

CV DEL USUARIO:
- Habilidades: ${userSkills.join(', ')}
- Experiencia: ${userExperience.map(e => `${e.role} en ${e.company}`).join(', ')}
- Educación: ${userEducation.map(e => `${e.degree}`).join(', ')}
- País: ${userCountry}

TRABAJO A EVALUAR:
- Título: ${job.title}
- Empresa: ${job.company}
- Ubicación: ${job.location}
- Habilidades requeridas: ${(job.requirements?.skills || []).join(', ')}
- Descripción: ${job.description?.substring(0, 500)}...

CRITERIOS DE EVALUACIÓN:
1. ¿Las habilidades del usuario coinciden con las requeridas?
2. ¿El nivel de experiencia es apropiado?
3. ¿La ubicación es relevante para el usuario?
4. ¿El trabajo está en el área profesional del usuario?

Responde SOLO con "SI" si el trabajo es relevante, o "NO" si no lo es.`;

      const aiResponse = await aiAnalysisService.analyzeResumeWithAI(prompt);
      
      // Parse AI response
      const isRelevant = aiResponse.toLowerCase().includes('si') || 
                        aiResponse.toLowerCase().includes('yes') ||
                        aiResponse.toLowerCase().includes('relevante');
      
      if (isRelevant) {
        console.log(`✅ AI acepta: ${job.title}`);
        filteredJobs.push(job);
      } else {
        console.log(`❌ AI rechaza: ${job.title}`);
      }
      
    } catch (error) {
      console.log(`⚠️ Error en AI filtering para ${job.title}, usando fallback`);
      
      // Fallback: basic skill matching
      const jobSkills = (job.requirements?.skills || []).map(s => s.toLowerCase());
      const hasMatchingSkills = userSkills.some(userSkill => 
        jobSkills.some(jobSkill => 
          jobSkill.includes(userSkill.toLowerCase()) || 
          userSkill.toLowerCase().includes(jobSkill)
        )
      );
      
      if (hasMatchingSkills) {
        filteredJobs.push(job);
      }
    }
  }
  
  console.log(`✅ AI filtering completed: ${filteredJobs.length} relevant jobs from ${jobs.length} total`);
  return filteredJobs;
}

// Match score calculation (simplified to avoid AI issues)
async function calculateAIMatchScore(resumeAnalysis, job, searchParams) {
  try {
    // Use basic calculation as primary method since AI is causing issues
    return calculateBasicMatchScore(resumeAnalysis, job, searchParams);
  } catch (error) {
    console.error('❌ Error calculating match score:', error);
    // Return a default score if everything fails
    return {
      overall: 70,
      skills: 70,
      experience: 70,
      education: 70,
      location: 70,
      culture: 70,
      details: {
        skillMatch: "Cálculo automático",
        experienceMatch: "Experiencia evaluada",
        locationMatch: "Ubicación verificada",
        cultureFit: "Ajuste estándar"
      }
    };
  }
}

// REMOVED: generateSampleJobsFromCV function - we only use real jobs

// Basic match score calculation as fallback
function calculateBasicMatchScore(resumeAnalysis, job, searchParams) {
  let overall = 0;
  let skills = 0;
  let experience = 0;
  let education = 0;
  let location = 0;
  let culture = 0;

  // Skills matching (30% weight)
  const userSkills = resumeAnalysis.skills?.map(s => s.name.toLowerCase()) || [];
  const jobSkills = job.requirements?.skills?.map(s => s.toLowerCase()) || [];
  
  const skillMatches = userSkills.filter(us => 
    jobSkills.some(js => js.includes(us) || us.includes(js))
  );
  skills = Math.min((skillMatches.length / Math.max(jobSkills.length, 1)) * 100, 100);
  overall += skills * 0.3;

  // Experience matching (25% weight)
  const userExp = resumeAnalysis.experience?.length || 0;
  const jobExp = job.requirements?.experience || '';
  
  if (jobExp.includes('0-2') || jobExp.includes('junior')) {
    experience = userExp <= 2 ? 100 : Math.max(100 - (userExp - 2) * 20, 0);
  } else if (jobExp.includes('2-4') || jobExp.includes('mid')) {
    experience = userExp >= 2 && userExp <= 4 ? 100 : Math.max(100 - Math.abs(userExp - 3) * 25, 0);
  } else {
    experience = userExp >= 4 ? 100 : Math.max(100 - (4 - userExp) * 20, 0);
  }
  overall += experience * 0.25;

  // Education matching (15% weight)
  const hasEducation = resumeAnalysis.education?.length > 0;
  const requiresEducation = job.requirements?.education;
  education = hasEducation && requiresEducation ? 100 : 70;
  overall += education * 0.15;

  // Location matching (20% weight)
  const jobLocation = job.location?.toLowerCase() || '';
  const userLocation = searchParams.location?.toLowerCase() || '';
  
  if (jobLocation.includes(userLocation) || userLocation.includes(jobLocation)) {
    location = 100;
  } else if (jobLocation.includes('remoto') || jobLocation.includes('remote')) {
    location = 90;
  } else {
    location = 50;
  }
  overall += location * 0.2;

  // Culture/overall fit (10% weight)
  culture = 75; // Default culture score
  overall += culture * 0.1;

  return {
    overall: Math.round(overall),
    skills: Math.round(skills),
    experience: Math.round(experience),
    education: Math.round(education),
    location: Math.round(location),
    culture: Math.round(culture),
    details: {
      skillMatch: `${skillMatches.length} de ${jobSkills.length} habilidades coinciden`,
      experienceMatch: `Experiencia: ${userExp} años vs requerido: ${jobExp}`,
      locationMatch: `Ubicación: ${jobLocation}`,
      recommendations: ['Considera actualizar tu CV con las habilidades faltantes']
    }
  };
}

// Matches endpoints
app.get('/api/matches', authenticateToken, async (req, res) => {
  try {
    console.log('🔍 Getting existing matches for user:', req.user.id);
    
    // Get existing matches from database only - NO auto-generation
    const matches = await Match.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({ 
      matches,
      total: matches.length,
      lastUpdated: matches.length > 0 ? matches[0].lastUpdated : null,
      message: matches.length > 0 ? 'Matches encontrados' : 'No se encontraron matches. Presiona "Generar Matches" para buscar nuevas oportunidades.'
    });
  } catch (error) {
    console.error('Matches error:', error);
    res.status(500).json({ 
      message: 'Error interno del servidor',
      matches: [],
      total: 0,
      lastUpdated: null
    });
  }
});

app.get('/api/matches/recent', authenticateToken, async (req, res) => {
  try {
    const { limit = 4 } = req.query;
    
    // Get recent matches from database
    const recentMatches = await Match.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));
    
    res.json({ 
      matches: recentMatches,
      total: recentMatches.length
    });
  } catch (error) {
    console.error('Recent matches error:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// Force generate new matches endpoint
app.post('/api/matches/generate', authenticateToken, async (req, res) => {
  try {
    console.log('🔄 Force generating new AI-driven matches for user:', req.user.id);
    console.log('🔍 [SERVER] Request body:', req.body);
    console.log('🔍 [SERVER] Request body resumeId:', req.body.resumeId);
    
    const { resumeId } = req.body;
    
    // Check if user has analyzed resumes
    const userResumes = await Resume.find({ 
      userId: req.user.id,
      'analysis.status': 'completed'
    });
    
    if (userResumes.length === 0) {
      return res.status(400).json({ 
        message: 'No tienes CVs analizados. Sube y analiza un CV primero.',
        matches: [],
        total: 0,
        status: 'error'
      });
    }
    
    // Determine which resume to use
    let targetResume;
    if (resumeId) {
      // Use the specified resume
      targetResume = userResumes.find(r => r._id.toString() === resumeId.toString());
      if (!targetResume) {
        return res.status(404).json({ 
          message: 'CV especificado no encontrado o no analizado.',
          matches: [],
          total: 0,
          status: 'error'
        });
      }
      console.log('🔍 [SERVER] Using specified resume:', targetResume.fileName);
    } else {
      // Use the latest analyzed resume
      targetResume = userResumes.sort((a, b) => 
        new Date(b.lastAnalyzed) - new Date(a.lastAnalyzed)
      )[0];
      console.log('🔍 [SERVER] Using latest resume:', targetResume.fileName);
    }
    
    // Start the match generation process using test-matches-flow.js
    console.log('🔍 [SERVER] Starting match generation process...');
    console.log('🔍 [SERVER] User ID:', req.user.id);
    console.log('🔍 [SERVER] Resume ID:', targetResume._id.toString());
    
    // Import our improved match generation function (exact same logic as test-matches-flow.js)
    console.log('🔍 [SERVER] Importing generateMatchesForUser from test-matches-flow.js');
    const { generateMatchesForUser } = require('../test-matches-flow');
    console.log('🔍 [SERVER] generateMatchesForUser imported successfully');
    
    console.log('🔍 [SERVER] Calling generateMatchesForUser...');
    const result = await generateMatchesForUser(req.user.id, targetResume._id.toString());
    console.log('🔍 [SERVER] generateMatchesForUser completed with result:', result);
    
    if (!result || result.matchesCreated === 0) {
      return res.status(404).json({ 
        message: 'No se encontraron matches. Intenta con diferentes keywords o revisa tu CV.',
        matches: [],
        total: 0,
        status: 'no_matches'
      });
    }
    
    console.log(`✅ Match generation completed: ${result.matchesCreated} matches found`);
    
    res.json({ 
      message: `Se generaron ${result.matchesCreated} nuevos matches desde LinkedIn`,
      matches: result.matches,
      total: result.matchesCreated,
      status: 'success',
      stats: {
        jobsAnalyzed: result.jobsAnalyzed,
        averageScore: result.averageScore
      }
    });
  } catch (error) {
    console.error('🔍 [SERVER] Force generate matches error:', error);
    console.error('🔍 [SERVER] Error stack:', error.stack);
    res.status(500).json({ 
      message: 'Error interno del servidor',
      status: 'error'
    });
  }
});

// Update match status endpoint
app.patch('/api/matches/:id/status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    const validStatuses = ['pending', 'applied', 'interviewed', 'rejected', 'accepted'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Estado no válido' });
    }
    
    const match = await Match.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      { status, lastUpdated: new Date() },
      { new: true }
    );
    
    if (!match) {
      return res.status(404).json({ message: 'Match no encontrado' });
    }
    
    res.json({ 
      message: 'Estado actualizado exitosamente',
      match 
    });
  } catch (error) {
    console.error('❌ Update match status error:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Algo salió mal!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Endpoint no encontrado' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔗 API base: http://localhost:${PORT}/api`);
});

module.exports = { app, generateMatchesForUser };
