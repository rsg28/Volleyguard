const express = require('express');
const { param, query } = require('express-validator');
const db = require('../config/database');

const router = express.Router();

// Validation rules
const muscleIdValidation = [
  param('id').isInt({ min: 1 }).withMessage('Muscle ID must be a positive integer')
];

const queryValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('category').optional().isIn(['upper_body', 'lower_body', 'core', 'full_body']).withMessage('Invalid muscle category')
];

// Get all muscle groups
router.get('/', queryValidation, async (req, res) => {
  try {
    const { page = 1, limit = 20, category } = req.query;
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT 
        mg.id,
        mg.name,
        mg.category,
        mg.description,
        mg.function,
        COUNT(DISTINCT em.exercise_id) as exercise_count
      FROM muscle_groups mg
      LEFT JOIN exercise_muscles em ON mg.id = em.muscle_group_id
    `;
    
    const queryParams = [];
    
    if (category) {
      query += ' WHERE mg.category = ?';
      queryParams.push(category);
    }
    
    query += `
      GROUP BY mg.id
      ORDER BY mg.name
      LIMIT ? OFFSET ?
    `;
    
    queryParams.push(parseInt(limit), offset);
    
    const [rows] = await db.promise().execute(query, queryParams);
    
    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM muscle_groups';
    if (category) {
      countQuery += ' WHERE category = ?';
    }
    
    const [countRows] = await db.promise().execute(countQuery, category ? [category] : []);
    const total = countRows[0].total;
    
    res.json({
      success: true,
      data: rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching muscle groups:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch muscle groups'
    });
  }
});

// Get muscle group by ID
router.get('/:id', muscleIdValidation, async (req, res) => {
  try {
    const muscleId = parseInt(req.params.id);
    
    const [rows] = await db.promise().execute(`
      SELECT 
        mg.id,
        mg.name,
        mg.category,
        mg.description,
        mg.function,
        mg.created_at,
        mg.updated_at
      FROM muscle_groups mg
      WHERE mg.id = ?
    `, [muscleId]);
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Muscle group not found'
      });
    }
    
    const muscle = rows[0];
    
    res.json({
      success: true,
      data: muscle
    });
  } catch (error) {
    console.error('Error fetching muscle group:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch muscle group'
    });
  }
});

// Get exercises for a specific muscle group
router.get('/:id/exercises', muscleIdValidation, queryValidation, async (req, res) => {
  try {
    const muscleId = parseInt(req.params.id);
    const { page = 1, limit = 20, difficulty, category } = req.query;
    const offset = (page - 1) * limit;
    
    // Check if muscle group exists
    const [muscleRows] = await db.promise().execute(
      'SELECT id, name FROM muscle_groups WHERE id = ?',
      [muscleId]
    );
    
    if (muscleRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Muscle group not found'
      });
    }
    
    let query = `
      SELECT 
        e.id,
        e.name,
        e.description,
        e.category,
        e.difficulty,
        e.equipment_needed,
        e.instructions,
        e.created_at,
        p.name as position_name
      FROM exercises e
      INNER JOIN exercise_muscles em ON e.id = em.exercise_id
      LEFT JOIN positions p ON e.position_id = p.id
      WHERE em.muscle_group_id = ?
    `;
    
    const queryParams = [muscleId];
    
    if (difficulty) {
      query += ' AND e.difficulty = ?';
      queryParams.push(difficulty);
    }
    
    if (category) {
      query += ' AND e.category = ?';
      queryParams.push(category);
    }
    
    query += `
      ORDER BY e.name
      LIMIT ? OFFSET ?
    `;
    
    queryParams.push(parseInt(limit), offset);
    
    const [rows] = await db.promise().execute(query, queryParams);
    
    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM exercises e
      INNER JOIN exercise_muscles em ON e.id = em.exercise_id
      WHERE em.muscle_group_id = ?
    `;
    
    const countParams = [muscleId];
    
    if (difficulty) {
      countQuery += ' AND e.difficulty = ?';
      countParams.push(difficulty);
    }
    
    if (category) {
      countQuery += ' AND e.category = ?';
      countParams.push(category);
    }
    
    const [countRows] = await db.promise().execute(countQuery, countParams);
    const total = countRows[0].total;
    
    res.json({
      success: true,
      data: {
        muscle_group: {
          id: muscleRows[0].id,
          name: muscleRows[0].name
        },
        exercises: rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching exercises for muscle group:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch exercises for muscle group'
    });
  }
});

// Get muscle groups by category
router.get('/category/:category', async (req, res) => {
  try {
    const { category } = req.params;
    
    if (!['upper_body', 'lower_body', 'core', 'full_body'].includes(category)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid muscle category. Must be one of: upper_body, lower_body, core, full_body'
      });
    }
    
    const [rows] = await db.promise().execute(`
      SELECT 
        id,
        name,
        description,
        function
      FROM muscle_groups
      WHERE category = ?
      ORDER BY name
    `, [category]);
    
    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching muscle groups by category:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch muscle groups by category'
    });
  }
});

// Get muscle group statistics
router.get('/:id/stats', muscleIdValidation, async (req, res) => {
  try {
    const muscleId = parseInt(req.params.id);
    
    // Check if muscle group exists
    const [muscleRows] = await db.promise().execute(
      'SELECT id, name FROM muscle_groups WHERE id = ?',
      [muscleId]
    );
    
    if (muscleRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Muscle group not found'
      });
    }
    
    // Get statistics
    const [statsRows] = await db.promise().execute(`
      SELECT 
        COUNT(DISTINCT em.exercise_id) as total_exercises,
        COUNT(DISTINCT CASE WHEN e.difficulty = 'beginner' THEN e.id END) as beginner_exercises,
        COUNT(DISTINCT CASE WHEN e.difficulty = 'intermediate' THEN e.id END) as intermediate_exercises,
        COUNT(DISTINCT CASE WHEN e.difficulty = 'advanced' THEN e.id END) as advanced_exercises,
        COUNT(DISTINCT e.category) as exercise_categories,
        COUNT(DISTINCT e.position_id) as positions_covered
      FROM muscle_groups mg
      LEFT JOIN exercise_muscles em ON mg.id = em.muscle_group_id
      LEFT JOIN exercises e ON em.exercise_id = e.id
      WHERE mg.id = ?
    `, [muscleId]);
    
    const stats = statsRows[0];
    
    res.json({
      success: true,
      data: {
        muscle_group: {
          id: muscleRows[0].id,
          name: muscleRows[0].name
        },
        statistics: {
          total_exercises: stats.total_exercises || 0,
          beginner_exercises: stats.beginner_exercises || 0,
          intermediate_exercises: stats.intermediate_exercises || 0,
          advanced_exercises: stats.advanced_exercises || 0,
          exercise_categories: stats.exercise_categories || 0,
          positions_covered: stats.positions_covered || 0
        }
      }
    });
  } catch (error) {
    console.error('Error fetching muscle group stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch muscle group statistics'
    });
  }
});

module.exports = router;
