const Workout = require('../models/Workout');
const { validationResult } = require('express-validator');

class WorkoutController {
  // Generate workout based on position, difficulty, and duration
  static async generateWorkout(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const userId = req.user.id;
      const {
        position_id,
        difficulty,
        duration_minutes,
        muscle_groups,
        equipment_available,
        injury_restrictions
      } = req.body;

      // Validate required fields
      if (!position_id || !difficulty || !duration_minutes) {
        return res.status(400).json({
          success: false,
          error: 'Position ID, difficulty, and duration are required'
        });
      }

      const workoutData = {
        user_id: userId,
        position_id: parseInt(position_id),
        difficulty,
        duration_minutes: parseInt(duration_minutes),
        muscle_groups: muscle_groups || [],
        equipment_available: equipment_available || [],
        injury_restrictions: injury_restrictions || []
      };

      const generatedWorkout = await Workout.generate(workoutData);

      res.status(201).json({
        success: true,
        message: 'Workout generated successfully',
        data: generatedWorkout
      });
    } catch (error) {
      console.error('Error generating workout:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate workout'
      });
    }
  }

  // Get all workouts for the authenticated user
  static async getUserWorkouts(req, res) {
    try {
      const userId = req.user.id;
      const {
        page = 1,
        limit = 20,
        position_id,
        difficulty,
        status,
        start_date,
        end_date
      } = req.query;

      const filters = {
        position_id: position_id ? parseInt(position_id) : undefined,
        difficulty,
        status,
        start_date,
        end_date,
        limit: parseInt(limit),
        offset: (page - 1) * limit
      };

      const result = await Workout.getUserWorkouts(userId, filters);

      res.json({
        success: true,
        data: result.workouts,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: result.pagination.pages
        }
      });
    } catch (error) {
      console.error('Error fetching user workouts:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch user workouts'
      });
    }
  }

  // Get workout by ID
  static async getWorkoutById(req, res) {
    try {
      const workoutId = parseInt(req.params.id);
      const userId = req.user.id;

      const workout = await Workout.getById(workoutId, userId);

      if (!workout) {
        return res.status(404).json({
          success: false,
          error: 'Workout not found or access denied'
        });
      }

      res.json({
        success: true,
        data: workout
      });
    } catch (error) {
      console.error('Error fetching workout:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch workout'
      });
    }
  }

  // Create custom workout
  static async createCustomWorkout(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const userId = req.user.id;
      const workoutData = {
        ...req.body,
        user_id: userId,
        is_custom: true
      };

      const newWorkout = await Workout.create(workoutData);

      res.status(201).json({
        success: true,
        message: 'Custom workout created successfully',
        data: newWorkout
      });
    } catch (error) {
      console.error('Error creating custom workout:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create custom workout'
      });
    }
  }

  // Update workout
  static async updateWorkout(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const workoutId = parseInt(req.params.id);
      const userId = req.user.id;
      const updateData = req.body;

      const updatedWorkout = await Workout.update(workoutId, userId, updateData);

      if (!updatedWorkout) {
        return res.status(404).json({
          success: false,
          error: 'Workout not found or access denied'
        });
      }

      res.json({
        success: true,
        message: 'Workout updated successfully',
        data: updatedWorkout
      });
    } catch (error) {
      console.error('Error updating workout:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update workout'
      });
    }
  }

  // Delete workout
  static async deleteWorkout(req, res) {
    try {
      const workoutId = parseInt(req.params.id);
      const userId = req.user.id;

      const deleted = await Workout.delete(workoutId, userId);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: 'Workout not found or access denied'
        });
      }

      res.json({
        success: true,
        message: 'Workout deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting workout:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete workout'
      });
    }
  }

  // Start workout session
  static async startWorkout(req, res) {
    try {
      const workoutId = parseInt(req.params.id);
      const userId = req.user.id;

      const workoutSession = await Workout.startSession(workoutId, userId);

      if (!workoutSession) {
        return res.status(404).json({
          success: false,
          error: 'Workout not found or access denied'
        });
      }

      res.json({
        success: true,
        message: 'Workout session started',
        data: workoutSession
      });
    } catch (error) {
      console.error('Error starting workout session:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to start workout session'
      });
    }
  }

  // Complete workout session
  static async completeWorkout(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const workoutId = parseInt(req.params.id);
      const userId = req.user.id;
      const { actual_duration, notes, performance_rating } = req.body;

      const completedWorkout = await Workout.completeSession(
        workoutId,
        userId,
        {
          actual_duration: actual_duration ? parseInt(actual_duration) : undefined,
          notes,
          performance_rating: performance_rating ? parseInt(performance_rating) : undefined
        }
      );

      if (!completedWorkout) {
        return res.status(404).json({
          success: false,
          error: 'Workout not found or access denied'
        });
      }

      res.json({
        success: true,
        message: 'Workout completed successfully',
        data: completedWorkout
      });
    } catch (error) {
      console.error('Error completing workout:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to complete workout'
      });
    }
  }

  // Get workout analytics
  static async getWorkoutAnalytics(req, res) {
    try {
      const userId = req.user.id;
      const { start_date, end_date, position_id } = req.query;

      const filters = {
        start_date,
        end_date,
        position_id: position_id ? parseInt(position_id) : undefined
      };

      const analytics = await Workout.getUserAnalytics(userId, filters);

      res.json({
        success: true,
        data: analytics
      });
    } catch (error) {
      console.error('Error fetching workout analytics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch workout analytics'
      });
    }
  }

  // Get workout recommendations
  static async getWorkoutRecommendations(req, res) {
    try {
      const userId = req.user.id;
      const { position_id, difficulty, muscle_groups, injury_restrictions } = req.query;

      const recommendations = await Workout.getRecommendations(userId, {
        position_id: position_id ? parseInt(position_id) : undefined,
        difficulty,
        muscle_groups: muscle_groups ? muscle_groups.split(',') : undefined,
        injury_restrictions: injury_restrictions ? injury_restrictions.split(',') : undefined
      });

      res.json({
        success: true,
        data: recommendations
      });
    } catch (error) {
      console.error('Error fetching workout recommendations:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch workout recommendations'
      });
    }
  }

  // Get workout templates
  static async getWorkoutTemplates(req, res) {
    try {
      const {
        position_id,
        difficulty,
        duration_minutes,
        page = 1,
        limit = 20
      } = req.query;

      const filters = {
        position_id: position_id ? parseInt(position_id) : undefined,
        difficulty,
        duration_minutes: duration_minutes ? parseInt(duration_minutes) : undefined,
        limit: parseInt(limit),
        offset: (page - 1) * limit
      };

      const result = await Workout.getTemplates(filters);

      res.json({
        success: true,
        data: result.templates,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: result.pagination.pages
        }
      });
    } catch (error) {
      console.error('Error fetching workout templates:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch workout templates'
      });
    }
  }

  // Save workout as template
  static async saveAsTemplate(req, res) {
    try {
      const workoutId = parseInt(req.params.id);
      const userId = req.user.id;
      const { template_name, description, is_public } = req.body;

      if (!template_name) {
        return res.status(400).json({
          success: false,
          error: 'Template name is required'
        });
      }

      const template = await Workout.saveAsTemplate(workoutId, userId, {
        template_name,
        description,
        is_public: is_public || false
      });

      if (!template) {
        return res.status(404).json({
          success: false,
          error: 'Workout not found or access denied'
        });
      }

      res.json({
        success: true,
        message: 'Workout saved as template successfully',
        data: template
      });
    } catch (error) {
      console.error('Error saving workout as template:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to save workout as template'
      });
    }
  }

  // Get workout history
  static async getWorkoutHistory(req, res) {
    try {
      const userId = req.user.id;
      const {
        page = 1,
        limit = 20,
        position_id,
        difficulty,
        start_date,
        end_date
      } = req.query;

      const filters = {
        position_id: position_id ? parseInt(position_id) : undefined,
        difficulty,
        start_date,
        end_date,
        limit: parseInt(limit),
        offset: (page - 1) * limit
      };

      const result = await Workout.getHistory(userId, filters);

      res.json({
        success: true,
        data: result.workouts,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: result.pagination.pages
        }
      });
    } catch (error) {
      console.error('Error fetching workout history:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch workout history'
      });
    }
  }

  // Export workout data
  static async exportWorkoutData(req, res) {
    try {
      const userId = req.user.id;
      const { format = 'json', start_date, end_date } = req.query;

      const filters = {
        start_date,
        end_date,
        limit: 10000 // Large limit for export
      };

      const result = await Workout.getUserWorkouts(userId, filters);

      if (format === 'csv') {
        // Convert to CSV format
        const csvData = this.convertToCSV(result.workouts);

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="workout_data_${userId}.csv"`);

        return res.send(csvData);
      }

      // Default JSON format
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="workout_data_${userId}.json"`);

      res.json({
        success: true,
        data: result.workouts,
        export_info: {
          user_id: userId,
          total_workouts: result.total,
          date_range: { start_date, end_date },
          exported_at: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error exporting workout data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to export workout data'
      });
    }
  }

  // Helper method to convert data to CSV
  static convertToCSV(data) {
    if (!data || data.length === 0) {
      return '';
    }

    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(',')];

    for (const row of data) {
      const values = headers.map(header => {
        const value = row[header];
        // Escape commas and quotes in CSV
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      });
      csvRows.push(values.join(','));
    }

    return csvRows.join('\n');
  }
}

module.exports = WorkoutController;
