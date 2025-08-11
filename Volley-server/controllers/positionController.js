const Position = require('../models/Position');
const { validationResult } = require('express-validator');

class PositionController {
  // Get all positions
  static async getAllPositions(req, res) {
    try {
      const positions = await Position.getAll();

      res.json({
        success: true,
        data: positions
      });
    } catch (error) {
      console.error('Error fetching positions:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch positions'
      });
    }
  }

  // Get position by ID
  static async getPositionById(req, res) {
    try {
      const positionId = parseInt(req.params.id);

      const position = await Position.getById(positionId);

      if (!position) {
        return res.status(404).json({
          success: false,
          error: 'Position not found'
        });
      }

      res.json({
        success: true,
        data: position
      });
    } catch (error) {
      console.error('Error fetching position:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch position'
      });
    }
  }

  // Get position by name
  static async getPositionByName(req, res) {
    try {
      const { name } = req.params;

      const position = await Position.getByName(name);

      if (!position) {
        return res.status(404).json({
          success: false,
          error: 'Position not found'
        });
      }

      res.json({
        success: true,
        data: position
      });
    } catch (error) {
      console.error('Error fetching position by name:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch position'
      });
    }
  }

  // Get positions by category
  static async getPositionsByCategory(req, res) {
    try {
      const { category } = req.params;

      const positions = await Position.getByCategory(category);

      res.json({
        success: true,
        data: positions
      });
    } catch (error) {
      console.error('Error fetching positions by category:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch positions by category'
      });
    }
  }

  // Get positions with exercise counts
  static async getPositionsWithExerciseCounts(req, res) {
    try {
      const positions = await Position.getWithExerciseCounts();

      res.json({
        success: true,
        data: positions
      });
    } catch (error) {
      console.error('Error fetching positions with exercise counts:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch positions with exercise counts'
      });
    }
  }

  // Get position statistics
  static async getPositionStats(req, res) {
    try {
      const stats = await Position.getStats();

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Error fetching position statistics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch position statistics'
      });
    }
  }

  // Search positions
  static async searchPositions(req, res) {
    try {
      const { q, category, difficulty } = req.query;

      if (!q && !category && !difficulty) {
        return res.status(400).json({
          success: false,
          error: 'At least one search parameter is required'
        });
      }

      const filters = {
        query: q,
        category,
        difficulty: difficulty ? difficulty.split(',') : undefined
      };

      const positions = await Position.search(filters);

      res.json({
        success: true,
        data: positions
      });
    } catch (error) {
      console.error('Error searching positions:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to search positions'
      });
    }
  }

  // Get complementary positions
  static async getComplementaryPositions(req, res) {
    try {
      const positionId = parseInt(req.params.id);

      const complementaryPositions = await Position.getComplementaryPositions(positionId);

      res.json({
        success: true,
        data: complementaryPositions
      });
    } catch (error) {
      console.error('Error fetching complementary positions:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch complementary positions'
      });
    }
  }

  // Create new position (admin only)
  static async createPosition(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      // Check if user is admin (you can implement your own admin check)
      if (!req.user.isAdmin) {
        return res.status(403).json({
          success: false,
          error: 'Admin access required'
        });
      }

      const positionData = req.body;

      // Check if position name already exists
      const existingPosition = await Position.getByName(positionData.name);
      if (existingPosition) {
        return res.status(400).json({
          success: false,
          error: 'Position with this name already exists'
        });
      }

      const newPosition = await Position.create(positionData);

      res.status(201).json({
        success: true,
        message: 'Position created successfully',
        data: newPosition
      });
    } catch (error) {
      console.error('Error creating position:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create position'
      });
    }
  }

  // Update position (admin only)
  static async updatePosition(req, res) {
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

      const positionId = parseInt(req.params.id);
      const updateData = req.body;

      // Check if position exists
      const existingPosition = await Position.getById(positionId);
      if (!existingPosition) {
        return res.status(404).json({
          success: false,
          error: 'Position not found'
        });
      }

      // Check if new name conflicts with existing position
      if (updateData.name && updateData.name !== existingPosition.name) {
        const nameConflict = await Position.getByName(updateData.name);
        if (nameConflict) {
          return res.status(400).json({
            success: false,
            error: 'Position with this name already exists'
          });
        }
      }

      const updatedPosition = await Position.update(positionId, updateData);

      res.json({
        success: true,
        message: 'Position updated successfully',
        data: updatedPosition
      });
    } catch (error) {
      console.error('Error updating position:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update position'
      });
    }
  }

  // Delete position (admin only)
  static async deletePosition(req, res) {
    try {
      // Check if user is admin
      if (!req.user.isAdmin) {
        return res.status(403).json({
          success: false,
          error: 'Admin access required'
        });
      }

      const positionId = parseInt(req.params.id);

      // Check if position exists
      const existingPosition = await Position.getById(positionId);
      if (!existingPosition) {
        return res.status(404).json({
          success: false,
          error: 'Position not found'
        });
      }

      // Check if position is being used by exercises
      const exerciseCount = await Position.getExerciseCount(positionId);
      if (exerciseCount > 0) {
        return res.status(400).json({
          success: false,
          error: `Cannot delete position. It is used by ${exerciseCount} exercise(s).`
        });
      }

      // Check if position is being used by workouts
      const workoutCount = await Position.getWorkoutCount(positionId);
      if (workoutCount > 0) {
        return res.status(400).json({
          success: false,
          error: `Cannot delete position. It is used by ${workoutCount} workout(s).`
        });
      }

      await Position.delete(positionId);

      res.json({
        success: true,
        message: 'Position deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting position:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete position'
      });
    }
  }

  // Get position difficulty levels
  static async getDifficultyLevels(req, res) {
    try {
      const difficultyLevels = await Position.getDifficultyLevels();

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

  // Get position categories
  static async getCategories(req, res) {
    try {
      const categories = await Position.getCategories();

      res.json({
        success: true,
        data: categories
      });
    } catch (error) {
      console.error('Error fetching position categories:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch position categories'
      });
    }
  }

  // Get positions by difficulty range
  static async getPositionsByDifficultyRange(req, res) {
    try {
      const { min_difficulty, max_difficulty } = req.query;

      if (!min_difficulty || !max_difficulty) {
        return res.status(400).json({
          success: false,
          error: 'Both min_difficulty and max_difficulty are required'
        });
      }

      const positions = await Position.getByDifficultyRange(
        parseInt(min_difficulty),
        parseInt(max_difficulty)
      );

      res.json({
        success: true,
        data: positions
      });
    } catch (error) {
      console.error('Error fetching positions by difficulty range:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch positions by difficulty range'
      });
    }
  }

  // Bulk create positions (admin only)
  static async bulkCreatePositions(req, res) {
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

      const { positions } = req.body;

      if (!Array.isArray(positions) || positions.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Positions array is required and must not be empty'
        });
      }

      if (positions.length > 50) {
        return res.status(400).json({
          success: false,
          error: 'Cannot create more than 50 positions at once'
        });
      }

      const createdPositions = [];
      const errors_ = [];

      for (let i = 0; i < positions.length; i++) {
        try {
          const positionData = positions[i];

          // Check if position name already exists
          const existingPosition = await Position.getByName(positionData.name);
          if (existingPosition) {
            errors_.push({
              index: i,
              error: 'Position with this name already exists',
              data: positionData
            });
            continue;
          }

          const newPosition = await Position.create(positionData);
          createdPositions.push(newPosition);
        } catch (positionError) {
          errors_.push({
            index: i,
            error: positionError.message,
            data: positions[i]
          });
        }
      }

      const response = {
        success: true,
        message: `Created ${createdPositions.length} positions successfully`,
        data: {
          created: createdPositions,
          total_requested: positions.length,
          total_created: createdPositions.length
        }
      };

      if (errors_.length > 0) {
        response.data.errors = errors_;
        response.data.partial_success = true;
      }

      res.status(201).json(response);
    } catch (error) {
      console.error('Error bulk creating positions:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to bulk create positions'
      });
    }
  }
}

module.exports = PositionController;
