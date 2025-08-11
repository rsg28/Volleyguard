const express = require('express');
const { query, param } = require('express-validator');
const Exercise = require('../models/Exercise');

const router = express.Router();

// Validation rules
const queryValidation = [
  query('category')
    .optional()
    .isIn(['Agility', 'Technique', 'Core', 'Plyometric', 'Power', 'Strength', 'Reaction', 'Cardio'])
    .withMessage('Invalid exercise category'),
  query('difficulty_level')
    .optional()
    .isIn(['Beginner', 'Intermediate', 'Advanced'])
    .withMessage('Invalid difficulty level'),
  query('muscle_group')
    .optional()
    .isLength({ min: 1, max: 100 })
    .withMessage('Muscle group must be between 1 and 100 characters'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Offset must be a non-negative integer')
];

const idValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Exercise ID must be a positive integer')
];

// Get all exercises with filters
router.get('/', queryValidation, async (req, res) => {
  try {
    const { category, difficulty_level, muscle_group, limit = 50, offset = 0 } = req.query;
    
    const filters = {};
    if (category) filters.category = category;
    if (difficulty_level) filters.difficulty_level = difficulty_level;
    if (muscle_group) filters.muscle_group = muscle_group;

    const exercises = await Exercise.getAll(filters);

    // Apply pagination
    const paginatedExercises = exercises.slice(offset, offset + parseInt(limit));

    res.json({
      exercises: paginatedExercises.map(ex => ({
        id: ex.id,
        name: ex.name,
        description: ex.description,
        category: ex.category,
        equipment: ex.equipment,
        difficulty_level: ex.difficulty_level,
        estimated_duration_minutes: ex.estimated_duration_minutes,
        muscle_groups: ex.muscle_groups
      })),
      pagination: {
        total: exercises.length,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: offset + parseInt(limit) < exercises.length
      }
    });

  } catch (error) {
    console.error('Get exercises error:', error);
    res.status(500).json({ 
      error: 'Internal server error while fetching exercises' 
    });
  }
});

// Get exercise by ID
router.get('/:id', idValidation, async (req, res) => {
  try {
    const { id } = req.params;
    
    const exercise = await Exercise.findById(id);
    
    if (!exercise) {
      return res.status(404).json({ 
        error: 'Exercise not found' 
      });
    }

    res.json({
      exercise: {
        id: exercise.id,
        name: exercise.name,
        description: exercise.description,
        category: exercise.category,
        equipment: exercise.equipment,
        difficulty_level: exercise.difficulty_level,
        estimated_duration_minutes: exercise.estimated_duration_minutes,
        video_url: exercise.video_url,
        instructions: exercise.instructions,
        muscle_groups: exercise.muscle_groups,
        muscle_categories: exercise.muscle_categories,
        created_at: exercise.created_at,
        updated_at: exercise.updated_at
      }
    });

  } catch (error) {
    console.error('Get exercise error:', error);
    res.status(500).json({ 
      error: 'Internal server error while fetching exercise' 
    });
  }
});

// Get exercises by category
router.get('/category/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const { limit = 50, offset = 0 } = req.query;
    
    if (!['Agility', 'Technique', 'Core', 'Plyometric', 'Power', 'Strength', 'Reaction', 'Cardio'].includes(category)) {
      return res.status(400).json({ 
        error: 'Invalid exercise category' 
      });
    }

    const exercises = await Exercise.getByCategory(category);

    // Apply pagination
    const paginatedExercises = exercises.slice(offset, offset + parseInt(limit));

    res.json({
      category,
      exercises: paginatedExercises.map(ex => ({
        id: ex.id,
        name: ex.name,
        description: ex.description,
        equipment: ex.equipment,
        difficulty_level: ex.difficulty_level,
        estimated_duration_minutes: ex.estimated_duration_minutes,
        muscle_groups: ex.muscle_groups
      })),
      pagination: {
        total: exercises.length,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: offset + parseInt(limit) < exercises.length
      }
    });

  } catch (error) {
    console.error('Get exercises by category error:', error);
    res.status(500).json({ 
      error: 'Internal server error while fetching exercises by category' 
    });
  }
});

// Get exercises by difficulty level
router.get('/difficulty/:difficulty', async (req, res) => {
  try {
    const { difficulty } = req.params;
    const { limit = 50, offset = 0 } = req.query;
    
    if (!['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)) {
      return res.status(400).json({ 
        error: 'Invalid difficulty level' 
      });
    }

    const exercises = await Exercise.getByDifficulty(difficulty);

    // Apply pagination
    const paginatedExercises = exercises.slice(offset, offset + parseInt(limit));

    res.json({
      difficulty_level: difficulty,
      exercises: paginatedExercises.map(ex => ({
        id: ex.id,
        name: ex.name,
        description: ex.description,
        category: ex.category,
        equipment: ex.equipment,
        estimated_duration_minutes: ex.estimated_duration_minutes,
        muscle_groups: ex.muscle_groups
      })),
      pagination: {
        total: exercises.length,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: offset + parseInt(limit) < exercises.length
      }
    });

  } catch (error) {
    console.error('Get exercises by difficulty error:', error);
    res.status(500).json({ 
      error: 'Internal server error while fetching exercises by difficulty' 
    });
  }
});

// Get muscle groups for an exercise
router.get('/:id/muscle-groups', idValidation, async (req, res) => {
  try {
    const { id } = req.params;
    
    const muscleGroups = await Exercise.getMuscleGroups(id);
    
    res.json({
      exercise_id: parseInt(id),
      muscle_groups: muscleGroups.map(mg => ({
        id: mg.id,
        name: mg.name,
        category: mg.category,
        description: mg.description,
        is_primary: mg.is_primary
      }))
    });

  } catch (error) {
    console.error('Get exercise muscle groups error:', error);
    res.status(500).json({ 
      error: 'Internal server error while fetching exercise muscle groups' 
    });
  }
});

// Search exercises by name
router.get('/search/:query', async (req, res) => {
  try {
    const { query: searchQuery } = req.params;
    const { limit = 20, offset = 0 } = req.query;
    
    if (!searchQuery || searchQuery.length < 2) {
      return res.status(400).json({ 
        error: 'Search query must be at least 2 characters long' 
      });
    }

    // Use a simple LIKE search for now
    const searchTerm = `%${searchQuery}%`;
    const query = `
      SELECT e.*, 
             GROUP_CONCAT(DISTINCT mg.name ORDER BY em.is_primary DESC, mg.name SEPARATOR ', ') as muscle_groups
      FROM exercises e
      LEFT JOIN exercise_muscles em ON e.id = em.exercise_id
      LEFT JOIN muscle_groups mg ON em.muscle_group_id = mg.id
      WHERE e.name LIKE ? OR e.description LIKE ?
      GROUP BY e.id
      ORDER BY e.name
      LIMIT ? OFFSET ?
    `;
    
    const db = require('../config/database');
    
    db.query(query, [searchTerm, searchTerm, parseInt(limit), parseInt(offset)], (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ 
          error: 'Internal server error while searching exercises' 
        });
      }
      
      res.json({
        query: searchQuery,
        exercises: results.map(ex => ({
          id: ex.id,
          name: ex.name,
          description: ex.description,
          category: ex.category,
          equipment: ex.equipment,
          difficulty_level: ex.difficulty_level,
          estimated_duration_minutes: ex.estimated_duration_minutes,
          muscle_groups: ex.muscle_groups
        })),
        pagination: {
          total: results.length,
          limit: parseInt(limit),
          offset: parseInt(offset),
          hasMore: results.length === parseInt(limit)
        }
      });
    });

  } catch (error) {
    console.error('Search exercises error:', error);
    res.status(500).json({ 
      error: 'Internal server error while searching exercises' 
    });
  }
});

module.exports = router;
