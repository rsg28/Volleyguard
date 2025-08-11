const MuscleGroup = require('../models/MuscleGroup');
const { validationResult } = require('express-validator');

class MuscleController {
  // Get all muscle groups
  static async getAllMuscleGroups(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        category,
        search
      } = req.query;

      const offset = (page - 1) * limit;
      
      let filters = {
        limit: parseInt(limit),
        offset
      };

      if (category) {
        filters.category = category;
      }

      if (search) {
        const searchResults = await MuscleGroup.search(search, parseInt(limit));
        return res.json({
          success: true,
          data: searchResults,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total: searchResults.length,
            pages: 1
          }
        });
      }

      const result = await MuscleGroup.findAll(filters);
      
      res.json({
        success: true,
        data: result.muscle_groups,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: result.pagination.pages
        }
      });
    } catch (error) {
      console.error('Error fetching muscle groups:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch muscle groups'
      });
    }
  }

  // Get muscle group by ID
  static async getMuscleGroupById(req, res) {
    try {
      const muscleGroupId = parseInt(req.params.id);
      
      const muscleGroup = await MuscleGroup.findById(muscleGroupId);
      
      if (!muscleGroup) {
        return res.status(404).json({
          success: false,
          error: 'Muscle group not found'
        });
      }

      res.json({
        success: true,
        data: muscleGroup
      });
    } catch (error) {
      console.error('Error fetching muscle group:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch muscle group'
      });
    }
  }

  // Get muscle groups by category
  static async getMuscleGroupsByCategory(req, res) {
    try {
      const { category } = req.params;
      
      const muscleGroups = await MuscleGroup.getByCategory(category);
      
      res.json({
        success: true,
        data: muscleGroups
      });
    } catch (error) {
      console.error('Error fetching muscle groups by category:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch muscle groups by category'
      });
    }
  }

  // Get muscle groups by body region
  static async getMuscleGroupsByBodyRegion(req, res) {
    try {
      const { region } = req.params;
      
      const muscleGroups = await MuscleGroup.getByBodyRegion(region);
      
      res.json({
        success: true,
        data: muscleGroups
      });
    } catch (error) {
      console.error('Error fetching muscle groups by body region:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch muscle groups by body region'
      });
    }
  }

  // Get exercises targeting a specific muscle group
  static async getTargetingExercises(req, res) {
    try {
      const muscleGroupId = parseInt(req.params.id);
      const {
        page = 1,
        limit = 20,
        difficulty,
        category
      } = req.query;

      const offset = (page - 1) * limit;
      
      const filters = {
        difficulty,
        category,
        limit: parseInt(limit),
        offset
      };

      const result = await MuscleGroup.getTargetingExercises(muscleGroupId, filters);
      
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
      console.error('Error fetching targeting exercises:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch targeting exercises'
      });
    }
  }

  // Get muscle group statistics
  static async getMuscleGroupStats(req, res) {
    try {
      const muscleGroupId = parseInt(req.params.id);
      
      const stats = await MuscleGroup.getStats(muscleGroupId);
      
      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Error fetching muscle group stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch muscle group statistics'
      });
    }
  }

  // Get muscle groups with exercise counts
  static async getMuscleGroupsWithCounts(req, res) {
    try {
      const muscleGroups = await MuscleGroup.getAllWithExerciseCounts();
      
      res.json({
        success: true,
        data: muscleGroups
      });
    } catch (error) {
      console.error('Error fetching muscle groups with counts:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch muscle groups with exercise counts'
      });
    }
  }

  // Search muscle groups
  static async searchMuscleGroups(req, res) {
    try {
      const { query, limit = 10 } = req.query;
      
      if (!query) {
        return res.status(400).json({
          success: false,
          error: 'Search query is required'
        });
      }

      const results = await MuscleGroup.search(query, parseInt(limit));
      
      res.json({
        success: true,
        data: results
      });
    } catch (error) {
      console.error('Error searching muscle groups:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to search muscle groups'
      });
    }
  }

  // Get complementary muscle groups
  static async getComplementaryMuscles(req, res) {
    try {
      const muscleGroupId = parseInt(req.params.id);
      
      const complementaryMuscles = await MuscleGroup.getComplementaryMuscles(muscleGroupId);
      
      res.json({
        success: true,
        data: complementaryMuscles
      });
    } catch (error) {
      console.error('Error fetching complementary muscles:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch complementary muscles'
      });
    }
  }

  // Create new muscle group (admin only)
  static async createMuscleGroup(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      // Check if user has admin privileges (placeholder)
      // In a real app, you'd check req.user.role === 'admin'
      
      const muscleData = req.body;
      
      // Check if muscle group already exists
      const existingMuscle = await MuscleGroup.findByName(muscleData.name);
      if (existingMuscle) {
        return res.status(409).json({
          success: false,
          error: 'Muscle group with this name already exists'
        });
      }

      const newMuscleGroup = await MuscleGroup.create(muscleData);
      
      res.status(201).json({
        success: true,
        message: 'Muscle group created successfully',
        data: newMuscleGroup
      });
    } catch (error) {
      console.error('Error creating muscle group:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create muscle group'
      });
    }
  }

  // Update muscle group (admin only)
  static async updateMuscleGroup(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      // Check if user has admin privileges (placeholder)
      // In a real app, you'd check req.user.role === 'admin'
      
      const muscleGroupId = parseInt(req.params.id);
      const updateData = req.body;
      
      // Check if muscle group exists
      const existingMuscle = await MuscleGroup.findById(muscleGroupId);
      if (!existingMuscle) {
        return res.status(404).json({
          success: false,
          error: 'Muscle group not found'
        });
      }

      // Check if new name conflicts with existing muscle group
      if (updateData.name && updateData.name !== existingMuscle.name) {
        const nameConflict = await MuscleGroup.findByName(updateData.name);
        if (nameConflict) {
          return res.status(409).json({
            success: false,
            error: 'Muscle group with this name already exists'
          });
        }
      }

      const updatedMuscleGroup = await MuscleGroup.update(muscleGroupId, updateData);
      
      res.json({
        success: true,
        message: 'Muscle group updated successfully',
        data: updatedMuscleGroup
      });
    } catch (error) {
      console.error('Error updating muscle group:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update muscle group'
      });
    }
  }

  // Delete muscle group (admin only)
  static async deleteMuscleGroup(req, res) {
    try {
      // Check if user has admin privileges (placeholder)
      // In a real app, you'd check req.user.role === 'admin'
      
      const muscleGroupId = parseInt(req.params.id);
      
      // Check if muscle group exists
      const existingMuscle = await MuscleGroup.findById(muscleGroupId);
      if (!existingMuscle) {
        return res.status(404).json({
          success: false,
          error: 'Muscle group not found'
        });
      }

      await MuscleGroup.delete(muscleGroupId);
      
      res.json({
        success: true,
        message: 'Muscle group deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting muscle group:', error);
      
      if (error.message.includes('being used by exercises')) {
        return res.status(409).json({
          success: false,
          error: 'Cannot delete muscle group: it is being used by exercises'
        });
      }
      
      res.status(500).json({
        success: false,
        error: 'Failed to delete muscle group'
      });
    }
  }

  // Get muscle group categories
  static async getMuscleGroupCategories(req, res) {
    try {
      // This would typically come from a separate table or enum
      // For now, we'll return the categories we know about
      const categories = [
        'upper_body',
        'lower_body',
        'core',
        'full_body'
      ];
      
      res.json({
        success: true,
        data: categories
      });
    } catch (error) {
      console.error('Error fetching muscle group categories:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch muscle group categories'
      });
    }
  }

  // Get muscle group by name
  static async getMuscleGroupByName(req, res) {
    try {
      const { name } = req.params;
      
      const muscleGroup = await MuscleGroup.findByName(name);
      
      if (!muscleGroup) {
        return res.status(404).json({
          success: false,
          error: 'Muscle group not found'
        });
      }

      res.json({
        success: true,
        data: muscleGroup
      });
    } catch (error) {
      console.error('Error fetching muscle group by name:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch muscle group by name'
      });
    }
  }
}

module.exports = MuscleController;
