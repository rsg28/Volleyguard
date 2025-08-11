const User = require('../models/User');
const { validationResult } = require('express-validator');

class UserController {
  // Get all users (admin only)
  static async getAllUsers(req, res) {
    try {
      // Check if user has admin privileges (placeholder)
      // In a real app, you'd check req.user.role
      
      const users = await User.findAll();
      
      res.json({
        success: true,
        data: users
      });
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch users'
      });
    }
  }

  // Get user by ID
  static async getUserById(req, res) {
    try {
      const userId = parseInt(req.params.id);
      
      // Users can only access their own profile unless admin
      if (req.user.userId !== userId) {
        // In a real app, check if req.user.role === 'admin'
        return res.status(403).json({
          success: false,
          error: 'Access denied'
        });
      }

      const user = await User.findById(userId);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Remove sensitive information
      delete user.password;
      delete user.password_reset_token;
      delete user.password_reset_expires;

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
  }

  // Update user profile
  static async updateProfile(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const userId = req.user.userId;
      const updateData = req.body;

      // Remove fields that shouldn't be updated directly
      delete updateData.password;
      delete updateData.email; // Email updates should go through separate process
      delete updateData.role;
      delete updateData.created_at;
      delete updateData.updated_at;

      const updatedUser = await User.update(userId, updateData);
      
      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Remove sensitive information
      delete updatedUser.password;
      delete updatedUser.password_reset_token;
      delete updatedUser.password_reset_expires;

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: updatedUser
      });
    } catch (error) {
      console.error('Error updating profile:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update profile'
      });
    }
  }

  // Delete user account
  static async deleteAccount(req, res) {
    try {
      const userId = req.user.userId;
      const { password } = req.body;

      if (!password) {
        return res.status(400).json({
          success: false,
          error: 'Password is required to delete account'
        });
      }

      // Verify password before deletion
      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      const bcrypt = require('bcrypt');
      const isValidPassword = await bcrypt.compare(password, user.password);
      
      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          error: 'Invalid password'
        });
      }

      // Delete user account
      const deleted = await User.delete(userId);
      
      if (!deleted) {
        return res.status(500).json({
          success: false,
          error: 'Failed to delete account'
        });
      }

      res.json({
        success: true,
        message: 'Account deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting account:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete account'
      });
    }
  }

  // Get user statistics
  static async getUserStats(req, res) {
    try {
      const userId = req.user.userId;
      
      // Get workout statistics
      const workoutStats = await User.getWorkoutStats(userId);
      
      // Get performance statistics
      const performanceStats = await User.getPerformanceStats(userId);
      
      // Get injury statistics
      const injuryStats = await User.getInjuryStats(userId);

      res.json({
        success: true,
        data: {
          workout_stats: workoutStats,
          performance_stats: performanceStats,
          injury_stats: injuryStats
        }
      });
    } catch (error) {
      console.error('Error fetching user stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch user statistics'
      });
    }
  }

  // Get user dashboard data
  static async getDashboardData(req, res) {
    try {
      const userId = req.user.userId;
      
      // Get recent workouts
      const recentWorkouts = await User.getRecentWorkouts(userId, 5);
      
      // Get upcoming workout recommendations
      const workoutRecommendations = await User.getWorkoutRecommendations(userId);
      
      // Get performance trends
      const performanceTrends = await User.getPerformanceTrends(userId);
      
      // Get injury status
      const injuryStatus = await User.getInjuryStatus(userId);

      res.json({
        success: true,
        data: {
          recent_workouts: recentWorkouts,
          workout_recommendations: workoutRecommendations,
          performance_trends: performanceTrends,
          injury_status: injuryStatus
        }
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch dashboard data'
      });
    }
  }

  // Update user preferences
  static async updatePreferences(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const userId = req.user.userId;
      const preferences = req.body;

      // Validate preferences structure
      const validPreferences = {
        workout_duration: preferences.workout_duration,
        difficulty_level: preferences.difficulty_level,
        preferred_positions: preferences.preferred_positions,
        equipment_available: preferences.equipment_available,
        fitness_goals: preferences.fitness_goals,
        notification_settings: preferences.notification_settings
      };

      const updatedUser = await User.updatePreferences(userId, validPreferences);
      
      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      res.json({
        success: true,
        message: 'Preferences updated successfully',
        data: {
          preferences: updatedUser.preferences
        }
      });
    } catch (error) {
      console.error('Error updating preferences:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update preferences'
      });
    }
  }

  // Get user activity log
  static async getActivityLog(req, res) {
    try {
      const userId = req.user.userId;
      const { page = 1, limit = 20, activity_type, start_date, end_date } = req.query;

      const offset = (page - 1) * limit;
      
      const activityLog = await User.getActivityLog(userId, {
        activity_type,
        start_date,
        end_date,
        limit: parseInt(limit),
        offset
      });

      res.json({
        success: true,
        data: activityLog
      });
    } catch (error) {
      console.error('Error fetching activity log:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch activity log'
      });
    }
  }

  // Export user data
  static async exportUserData(req, res) {
    try {
      const userId = req.user.userId;
      
      // Get all user data
      const userData = await User.exportData(userId);
      
      if (!userData) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Set headers for file download
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="user_data_${userId}.json"`);
      
      res.json({
        success: true,
        data: userData
      });
    } catch (error) {
      console.error('Error exporting user data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to export user data'
      });
    }
  }

  // Get user achievements
  static async getAchievements(req, res) {
    try {
      const userId = req.user.userId;
      
      const achievements = await User.getAchievements(userId);
      
      res.json({
        success: true,
        data: achievements
      });
    } catch (error) {
      console.error('Error fetching achievements:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch achievements'
      });
    }
  }

  // Update user profile picture
  static async updateProfilePicture(req, res) {
    try {
      const userId = req.user.userId;
      
      // This would typically handle file upload
      // For now, we'll just update the profile_picture_url field
      const { profile_picture_url } = req.body;
      
      if (!profile_picture_url) {
        return res.status(400).json({
          success: false,
          error: 'Profile picture URL is required'
        });
      }

      const updatedUser = await User.update(userId, { profile_picture_url });
      
      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      res.json({
        success: true,
        message: 'Profile picture updated successfully',
        data: {
          profile_picture_url: updatedUser.profile_picture_url
        }
      });
    } catch (error) {
      console.error('Error updating profile picture:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update profile picture'
      });
    }
  }
}

module.exports = UserController;
