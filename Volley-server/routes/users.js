const express = require('express');
const { body, param, query } = require('express-validator');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// All user routes require authentication
router.use(authMiddleware);

// Validation rules
const updateProfileValidation = [
  body('username').optional().isLength({ min: 3, max: 30 }).withMessage('Username must be between 3 and 30 characters'),
  body('email').optional().isEmail().withMessage('Must be a valid email address'),
  body('first_name').optional().isLength({ min: 1, max: 50 }).withMessage('First name must be between 1 and 50 characters'),
  body('last_name').optional().isLength({ min: 1, max: 50 }).withMessage('Last name must be between 1 and 50 characters'),
  body('position_id').optional().isInt({ min: 1 }).withMessage('Position ID must be a positive integer'),
  body('experience_level').optional().isIn(['beginner', 'intermediate', 'advanced', 'expert']).withMessage('Invalid experience level'),
  body('height').optional().isFloat({ min: 100, max: 250 }).withMessage('Height must be between 100 and 250 cm'),
  body('weight').optional().isFloat({ min: 30, max: 200 }).withMessage('Weight must be between 30 and 200 kg'),
  body('date_of_birth').optional().isISO8601().withMessage('Date of birth must be a valid date')
];

const userIdValidation = [
  param('id').isInt({ min: 1 }).withMessage('User ID must be a positive integer')
];

const queryValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('position_id').optional().isInt({ min: 1 }).withMessage('Position ID must be a positive integer'),
  query('experience_level').optional().isIn(['beginner', 'intermediate', 'advanced', 'expert']).withMessage('Invalid experience level')
];

// Get all users (admin only - placeholder for future role-based access)
router.get('/', queryValidation, async (req, res) => {
  try {
    const { page = 1, limit = 20, position_id, experience_level } = req.query;
    const offset = (page - 1) * limit;
    
    const filters = {};
    if (position_id) filters.position_id = position_id;
    if (experience_level) filters.experience_level = experience_level;
    
    const users = await User.getAll(filters, limit, offset);
    
    res.json({
      success: true,
      data: users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        offset
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch users'
    });
  }
});

// Get user by ID
router.get('/:id', userIdValidation, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Remove sensitive information
    delete user.password;
    
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user'
    });
  }
});

// Update user profile
router.put('/:id', userIdValidation, updateProfileValidation, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    // Check if user exists
    const existingUser = await User.findById(userId);
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Check if user is updating their own profile or has admin access
    if (req.user.userId !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }
    
    const updateData = req.body;
    const updatedUser = await User.update(userId, updateData);
    
    // Remove sensitive information
    delete updatedUser.password;
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedUser
    });
  } catch (error) {
    console.error('Error updating user profile:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update profile'
    });
  }
});

// Delete user account
router.delete('/:id', userIdValidation, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    // Check if user exists
    const existingUser = await User.findById(userId);
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Check if user is deleting their own account or has admin access
    if (req.user.userId !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }
    
    await User.delete(userId);
    
    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete account'
    });
  }
});

// Get user statistics
router.get('/:id/stats', userIdValidation, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    // Check if user exists
    const existingUser = await User.findById(userId);
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Check if user is accessing their own stats or has admin access
    if (req.user.userId !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }
    
    // Get user stats from database
    const db = require('../config/database');
    const [rows] = await db.promise().execute(`
      SELECT 
        COUNT(DISTINCT ws.id) as total_workouts,
        COUNT(DISTINCT CASE WHEN ws.completed = 1 THEN ws.id END) as completed_workouts,
        AVG(CASE WHEN ws.completed = 1 THEN ws.duration END) as avg_workout_duration,
        COUNT(DISTINCT CASE WHEN ws.completed = 1 THEN we.id END) as total_exercises_completed,
        MAX(ws.created_at) as last_workout_date
      FROM users u
      LEFT JOIN workout_sessions ws ON u.id = ws.user_id
      LEFT JOIN workout_exercises we ON ws.id = we.workout_session_id
      WHERE u.id = ?
    `, [userId]);
    
    const stats = rows[0];
    
    res.json({
      success: true,
      data: {
        user_id: userId,
        total_workouts: stats.total_workouts || 0,
        completed_workouts: stats.completed_workouts || 0,
        avg_workout_duration: stats.avg_workout_duration || 0,
        total_exercises_completed: stats.total_exercises_completed || 0,
        last_workout_date: stats.last_workout_date,
        completion_rate: stats.total_workouts > 0 ? 
          ((stats.completed_workouts / stats.total_workouts) * 100).toFixed(1) : 0
      }
    });
  } catch (error) {
    console.error('Error fetching user stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user statistics'
    });
  }
});

module.exports = router;
