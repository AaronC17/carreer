const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const router = express.Router();
const User = require('../models/User');
const { generateToken, auth } = require('../middleware/auth');

// Validation middleware
const validateRegistration = [
  body('email').isEmail().normalizeEmail().withMessage('Email válido requerido'),
  body('password').isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres'),
  body('name').trim().isLength({ min: 2 }).withMessage('Nombre requerido')
];

const validateLogin = [
  body('email').isEmail().normalizeEmail().withMessage('Email válido requerido'),
  body('password').notEmpty().withMessage('Contraseña requerida')
];

// Register new user
router.post('/register', validateRegistration, async (req, res) => {
  try {
    console.log('🔐 [AUTH] Registration attempt started');
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('🔐 [AUTH] Validation errors:', errors.array());
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { email, password, name } = req.body;
    console.log('🔐 [AUTH] Registration data:', { email, name, passwordLength: password?.length });

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.log('🔐 [AUTH] User already exists:', email);
      return res.status(400).json({ message: 'El email ya está registrado' });
    }

    console.log('🔐 [AUTH] Hashing password...');
    // Hash password
    const saltRounds = 10; // Reduced from 12 to 10 for better performance
    const passwordHash = await bcrypt.hash(password, saltRounds);
    console.log('🔐 [AUTH] Password hashed successfully');

    // Create user
    const user = new User({
      email,
      password: passwordHash,
      name,
      isActive: true,
      emailVerified: true
    });

    console.log('🔐 [AUTH] Saving user to database...');
    await user.save();
    console.log('🔐 [AUTH] User saved successfully:', user._id);

    // Generate JWT token
    const token = generateToken(user._id);
    console.log('🔐 [AUTH] JWT token generated');

    console.log('🔐 [AUTH] Registration completed successfully');
    res.status(201).json({
      message: 'Usuario registrado exitosamente',
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        emailVerified: user.emailVerified
      },
      token
    });
  } catch (error) {
    console.error('🔐 [AUTH] Registration error:', error);
    console.error('🔐 [AUTH] Error stack:', error.stack);
    res.status(500).json({ message: 'Error en el registro' });
  }
});

// Login user
router.post('/login', validateLogin, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('Validation errors:', errors.array());
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { email, password } = req.body;

    console.log('🔐 Login attempt for email:', email);
    console.log('📝 Request body:', { email, password: password ? '***' : 'undefined' });

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      console.log('❌ User not found for email:', email);
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    console.log('✅ User found:', {
      id: user._id,
      email: user.email,
      name: user.name,
      isActive: user.isActive,
      emailVerified: user.emailVerified,
      role: user.role
    });

    // Check if account is active
    if (!user.isActive) {
      console.log('❌ Account not active for user:', user._id);
      return res.status(401).json({ message: 'Cuenta desactivada' });
    }

    // Check if email is verified
    if (!user.emailVerified) {
      console.log('❌ Email not verified for user:', user._id);
      return res.status(401).json({ message: 'Email no verificado' });
    }

    // Verify password
    console.log('🔑 Verifying password for user:', user._id);
    const isValidPassword = await bcrypt.compare(password, user.password);
    console.log('🔑 Password verification result:', isValidPassword);
    
    if (!isValidPassword) {
      console.log('❌ Invalid password for user:', user._id);
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    console.log('✅ Password verified for user:', user._id);

    // Generate JWT token
    const token = generateToken(user._id);
    console.log('🎫 Token generated for user:', user._id);

    const responseData = {
      message: 'Login exitoso',
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        emailVerified: user.emailVerified
      },
      token
    };

    console.log('✅ Login successful, sending response for user:', user._id);
    res.json(responseData);
  } catch (error) {
    console.error('❌ Login error:', error);
    console.error('❌ Error stack:', error.stack);
    res.status(500).json({ message: 'Error en el login' });
  }
});

// Get current user
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(401).json({ message: 'Usuario no encontrado' });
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
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// Refresh token
router.post('/refresh', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ message: 'Token requerido' });
    }

    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if user still exists and is active
    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Usuario no válido' });
    }

    // Generate new token
    const newToken = generateToken(user._id);

    res.json({
      message: 'Token renovado exitosamente',
      token: newToken
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expirado' });
    }
    res.status(401).json({ message: 'Token inválido' });
  }
});

// Logout (client-side token removal)
router.post('/logout', (req, res) => {
  res.json({
    message: 'Logout exitoso'
  });
});

// Change password
router.post('/change-password', [
  body('currentPassword').notEmpty().withMessage('Contraseña actual requerida'),
  body('newPassword').isLength({ min: 6 }).withMessage('La nueva contraseña debe tener al menos 6 caracteres')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    // Get current user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(401).json({ message: 'Usuario no encontrado' });
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password);
    if (!isValidPassword) {
      return res.status(400).json({ message: 'Contraseña actual incorrecta' });
    }

    // Hash new password
    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    user.password = newPasswordHash;
    await user.save();

    res.json({
      message: 'Contraseña actualizada exitosamente'
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Error al cambiar la contraseña' });
  }
});

// Request password reset
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail().withMessage('Email válido requerido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { email } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    
    if (user) {
      // Generate reset token
      const jwt = require('jsonwebtoken');
      const resetToken = jwt.sign(
        { userId: user._id, type: 'password_reset' },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      // Store reset token (in production, you'd store this in the database)
      // For now, we'll just return success
      console.log('Password reset token:', resetToken);
    }

    // Always return success to prevent email enumeration
    res.json({
      message: 'Si el email existe, se enviará un enlace de restablecimiento'
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Error al procesar la solicitud' });
  }
});

// Reset password
router.post('/reset-password', [
  body('token').notEmpty().withMessage('Token requerido'),
  body('newPassword').isLength({ min: 6 }).withMessage('La nueva contraseña debe tener al menos 6 caracteres')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { token, newPassword } = req.body;

    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (decoded.type !== 'password_reset') {
      return res.status(400).json({ message: 'Token inválido' });
    }

    // Hash new password
    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    const user = await User.findByIdAndUpdate(
      decoded.userId,
      { password: newPasswordHash },
      { new: true }
    );

    if (!user) {
      return res.status(400).json({ message: 'Usuario no encontrado' });
    }

    res.json({
      message: 'Contraseña restablecida exitosamente'
    });
  } catch (error) {
    console.error('Reset password error:', error);
    if (error.name === 'TokenExpiredError') {
      return res.status(400).json({ message: 'Token expirado' });
    }
    res.status(400).json({ message: 'Token inválido' });
  }
});

module.exports = router;
