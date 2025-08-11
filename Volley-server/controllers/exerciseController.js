const Exercise = require('../models/Exercise');
const { validationResult } = require('express-validator');

class ExerciseController {
  // Get all exercises
  static async getAllExercises(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        position_id,
        muscle_group_id,
        difficulty,
        equipment_needed,
        search
      } = req.query;

      const filters = {
        position_id: position_id ? parseInt(position_id) : undefined,
        muscle_group_id: muscle_group_id ? parseInt(muscle_group_id) : undefined,
        difficulty: difficulty ? difficulty.split(',') : undefined,
        equipment_needed: equipment_needed ? equipment_needed.split(',') : undefined,
        search,
        limit: parseInt(limit),
        offset: (page - 1) * limit
      };

      const result = await Exercise.getAll(filters);

      res.json({
        success: true,
        data: result.exercises,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: result.pagination.pages
        }
      });
    } catch (error) {
      console.error('Error fetching exercises:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch exercises'
      });
    }
  }

  // Get exercise by ID
  static async getExerciseById(req, res) {
    try {
      const exerciseId = parseInt(req.params.id);

      const exercise = await Exercise.getById(exerciseId);

      if (!exercise) {
        return res.status(404).json({
          success: false,
          error: 'Exercise not found'
        });
      }

      res.json({
        success: true,
        data: exercise
      });
    } catch (error) {
      console.error('Error fetching exercise:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch exercise'
      });
    }
  }

  // Get exercises by position
  static async getExercisesByPosition(req, res) {
    try {
      const positionId = parseInt(req.params.positionId);
      const {
        page = 1,
        limit = 20,
        difficulty,
        muscle_group_id
      } = req.query;

      const filters = {
        difficulty: difficulty ? difficulty.split(',') : undefined,
        muscle_group_id: muscle_group_id ? parseInt(muscle_group_id) : undefined,
        limit: parseInt(limit),
        offset: (page - 1) * limit
      };

      const result = await Exercise.getByPosition(positionId, filters);

      res.json({
        success: true,
        data: result.exercises,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: result.pagination.pages
        }
      });
    } catch (error) {
      console.error('Error fetching exercises by position:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch exercises by position'
      });
    }
  }

  // Get exercises by muscle group
  static async getExercisesByMuscleGroup(req, res) {
    try {
      const muscleGroupId = parseInt(req.params.muscleGroupId);
      const {
        page = 1,
        limit = 20,
        difficulty,
        position_id
      } = req.query;

      const filters = {
        difficulty: difficulty ? difficulty.split(',') : undefined,
        position_id: position_id ? parseInt(position_id) : undefined,
        limit: parseInt(limit),
        offset: (page - 1) * limit
      };

      const result = await Exercise.getByMuscleGroup(muscleGroupId, filters);

      res.json({
        success: true,
        data: result.exercises,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: result.pagination.pages
        }
      });
    } catch (error) {
      console.error('Error fetching exercises by muscle group:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch exercises by muscle group'
      });
    }
  }

  // Search exercises
  static async searchExercises(req, res) {
    try {
      const {
        q,
        position_id,
        muscle_group_id,
        difficulty,
        equipment_needed,
        page = 1,
        limit = 20
      } = req.query;

      if (!q && !position_id && !muscle_group_id && !difficulty && !equipment_needed) {
        return res.status(400).json({
          success: false,
          error: 'At least one search parameter is required'
        });
      }

      const filters = {
        query: q,
        position_id: position_id ? parseInt(position_id) : undefined,
        muscle_group_id: muscle_group_id ? parseInt(muscle_group_id) : undefined,
        difficulty: difficulty ? difficulty.split(',') : undefined,
        equipment_needed: equipment_needed ? equipment_needed.split(',') : undefined,
        limit: parseInt(limit),
        offset: (page - 1) * limit
      };

      const result = await Exercise.search(filters);

      res.json({
        success: true,
        data: result.exercises,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: result.pagination.pages
        }
      });
    } catch (error) {
      console.error('Error searching exercises:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to search exercises'
      });
    }
  }

  // Get exercise statistics
  static async getExerciseStats(req, res) {
    try {
      const stats = await Exercise.getStats();

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Error fetching exercise statistics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch exercise statistics'
      });
    }
  }

  // Get exercises by difficulty
  static async getExercisesByDifficulty(req, res) {
    try {
      const { difficulty } = req.params;
      const {
        page = 1,
        limit = 20,
        position_id,
        muscle_group_id
      } = req.query;

      const filters = {
        position_id: position_id ? parseInt(position_id) : undefined,
        muscle_group_id: muscle_group_id ? parseInt(muscle_group_id) : undefined,
        limit: parseInt(limit),
        offset: (page - 1) * limit
      };

      const result = await Exercise.getByDifficulty(difficulty, filters);

      res.json({
        success: true,
        data: result.exercises,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: result.pagination.pages
        }
      });
    } catch (error) {
      console.error('Error fetching exercises by difficulty:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch exercises by difficulty'
      });
    }
  }

  // Get exercises by equipment
  static async getExercisesByEquipment(req, res) {
    try {
      const { equipment } = req.params;
      const {
        page = 1,
        limit = 20,
        position_id,
        muscle_group_id,
        difficulty
      } = req.query;

      const filters = {
        position_id: position_id ? parseInt(position_id) : undefined,
        muscle_group_id: muscle_group_id ? parseInt(muscle_group_id) : undefined,
        difficulty: difficulty ? difficulty.split(',') : undefined,
        limit: parseInt(limit),
        offset: (page - 1) * limit
      };

      const result = await Exercise.getByEquipment(equipment, filters);

      res.json({
        success: true,
        data: result.exercises,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: result.pagination.pages
        }
      });
    } catch (error) {
      console.error('Error fetching exercises by equipment:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch exercises by equipment'
      });
    }
  }

  // Create new exercise (admin only)
  static async createExercise(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      // Check if user is admin
      if (!req.user.isAdmin) {
        return res.status(403).json({
          success: false,
          error: 'Admin access required'
        });
      }

      const exerciseData = req.body;

      // Check if exercise name already exists
      const existingExercise = await Exercise.getByName(exerciseData.name);
      if (existingExercise) {
        return res.status(400).json({
          success: false,
          error: 'Exercise with this name already exists'
        });
      }

      const newExercise = await Exercise.create(exerciseData);

      res.status(201).json({
        success: true,
        message: 'Exercise created successfully',
        data: newExercise
      });
    } catch (error) {
      console.error('Error creating exercise:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create exercise'
      });
    }
  }

  // Update exercise (admin only)
  static async updateExercise(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      // Check if user is admin
      if (!req.user.isAdmin) {
        return res.status(403).json({
          success: false,
          error: 'Admin access required'
        });
      }

      const exerciseId = parseInt(req.params.id);
      const updateData = req.body;

      // Check if exercise exists
      const existingExercise = await Exercise.getById(exerciseId);
      if (!existingExercise) {
        return res.status(404).json({
          success: false,
          error: 'Exercise not found'
        });
      }

      // Check if new name conflicts with existing exercise
      if (updateData.name && updateData.name !== existingExercise.name) {
        const nameConflict = await Exercise.getByName(updateData.name);
        if (nameConflict) {
          return res.status(400).json({
            success: false,
            error: 'Exercise with this name already exists'
          });
        }
      }

      const updatedExercise = await Exercise.update(exerciseId, updateData);

      res.json({
        success: true,
        message: 'Exercise updated successfully',
        data: updatedExercise
      });
    } catch (error) {
      console.error('Error updating exercise:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update exercise'
      });
    }
  }

  // Delete exercise (admin only)
  static async deleteExercise(req, res) {
    try {
      // Check if user is admin
      if (!req.user.isAdmin) {
        return res.status(403).json({
          success: false,
          error: 'Admin access required'
        });
      }

      const exerciseId = parseInt(req.params.id);

      // Check if exercise exists
      const existingExercise = await Exercise.getById(exerciseId);
      if (!existingExercise) {
        return res.status(404).json({
          success: false,
          error: 'Exercise not found'
        });
      }

      // Check if exercise is being used by workouts
      const workoutCount = await Exercise.getWorkoutCount(exerciseId);
      if (workoutCount > 0) {
        return res.status(400).json({
          success: false,
          error: `Cannot delete exercise. It is used by ${workoutCount} workout(s).`
        });
      }

      await Exercise.delete(exerciseId);

      res.json({
        success: true,
        message: 'Exercise deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting exercise:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete exercise'
      });
    }
  }

  // Get exercise variations
  static async getExerciseVariations(req, res) {
    try {
      const exerciseId = parseInt(req.params.id);

      const variations = await Exercise.getVariations(exerciseId);

      res.json({
        success: true,
        data: variations
      });
    } catch (error) {
      console.error('Error fetching exercise variations:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch exercise variations'
      });
    }
  }

  // Get complementary exercises
  static async getComplementaryExercises(req, res) {
    try {
      const exerciseId = parseInt(req.params.id);

      const complementaryExercises = await Exercise.getComplementaryExercises(exerciseId);

      res.json({
        success: true,
        data: complementaryExercises
      });
    } catch (error) {
      console.error('Error fetching complementary exercises:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch complementary exercises'
      });
    }
  }

  // Get exercise difficulty levels
  static async getDifficultyLevels(req, res) {
    try {
      const difficultyLevels = await Exercise.getDifficultyLevels();

      res.json({
        success: true,
        data: difficultyLevels
      });
    } catch (error) {
      console.error('Error fetching difficulty levels:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch difficulty levels'
      });
    }
  }

  // Get equipment types
  static async getEquipmentTypes(req, res) {
    try {
      const equipmentTypes = await Exercise.getEquipmentTypes();

      res.json({
        success: true,
        data: equipmentTypes
      });
    } catch (error) {
      console.error('Error fetching equipment types:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch equipment types'
      });
    }
  }

  // Bulk create exercises (admin only)
  static async bulkCreateExercises(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      // Check if user is admin
      if (!req.user.isAdmin) {
        return res.status(403).json({
          success: false,
          error: 'Admin access required'
        });
      }

      const { exercises } = req.body;

      if (!Array.isArray(exercises) || exercises.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Exercises array is required and must not be empty'
        });
      }

      if (exercises.length > 50) {
        return res.status(400).json({
          success: false,
          error: 'Cannot create more than 50 exercises at once'
        });
      }

      const createdExercises = [];
      const errors_ = [];

      for (let i = 0; i < exercises.length; i++) {
        try {
          const exerciseData = exercises[i];

          // Check if exercise name already exists
          const existingExercise = await Exercise.getByName(exerciseData.name);
          if (existingExercise) {
            errors_.push({
              index: i,
              error: 'Exercise with this name already exists',
              data: exerciseData
            });
            continue;
          }

          const newExercise = await Exercise.create(exerciseData);
          createdExercises.push(newExercise);
        } catch (exerciseError) {
          errors_.push({
            index: i,
            error: exerciseError.message,
            data: exercises[i]
          });
        }
      }

      const response = {
        success: true,
        message: `Created ${createdExercises.length} exercises successfully`,
        data: {
          created: createdExercises,
          total_requested: exercises.length,
          total_created: createdExercises.length
        }
      };

      if (errors_.length > 0) {
        response.data.errors = errors_;
        response.data.partial_success = true;
      }

      res.status(201).json(response);
    } catch (error) {
      console.error('Error bulk creating exercises:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to bulk create exercises'
      });
    }
  }

  // Export exercise data
  static async exportExerciseData(req, res) {
    try {
      const { format = 'json', position_id, muscle_group_id, difficulty } = req.query;

      const filters = {
        position_id: position_id ? parseInt(position_id) : undefined,
        muscle_group_id: muscle_group_id ? parseInt(muscle_group_id) : undefined,
        difficulty: difficulty ? difficulty.split(',') : undefined,
        limit: 10000 // Large limit for export
      };

      const result = await Exercise.getAll(filters);

      if (format === 'csv') {
        // Convert to CSV format
        const csvData = this.convertToCSV(result.exercises);

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="exercise_data.csv"');

        return res.send(csvData);
      }

      // Default JSON format
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename="exercise_data.json"');

      res.json({
        success: true,
        data: result.exercises,
        export_info: {
          total_exercises: result.total,
          filters: { position_id, muscle_group_id, difficulty },
          exported_at: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error exporting exercise data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to export exercise data'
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

module.exports = ExerciseController;
