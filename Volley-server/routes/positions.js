const express = require('express');
const db = require('../config/database');

const router = express.Router();

// Get all positions
router.get('/', async (req, res) => {
  try {
    const query = 'SELECT * FROM positions ORDER BY name';
    
    db.query(query, (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ 
          error: 'Internal server error while fetching positions' 
        });
      }
      
      res.json({
        positions: results.map(pos => ({
          id: pos.id,
          name: pos.name,
          description: pos.description,
          icon: pos.icon,
          color: pos.color,
          created_at: pos.created_at
        }))
      });
    });
  } catch (error) {
    console.error('Get positions error:', error);
    res.status(500).json({ 
      error: 'Internal server error while fetching positions' 
    });
  }
});

// Get position by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id || isNaN(id)) {
      return res.status(400).json({ 
        error: 'Valid position ID is required' 
      });
    }

    const query = 'SELECT * FROM positions WHERE id = ?';
    
    db.query(query, [id], (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ 
          error: 'Internal server error while fetching position' 
        });
      }
      
      if (results.length === 0) {
        return res.status(404).json({ 
          error: 'Position not found' 
        });
      }
      
      const position = results[0];
      res.json({
        position: {
          id: position.id,
          name: position.name,
          description: position.description,
          icon: position.icon,
          color: position.color,
          created_at: position.created_at
        }
      });
    });
  } catch (error) {
    console.error('Get position error:', error);
    res.status(500).json({ 
      error: 'Internal server error while fetching position' 
    });
  }
});

// Get position with recommended exercises
router.get('/:id/exercises', async (req, res) => {
  try {
    const { id } = req.params;
    const { difficulty, category, limit = 20 } = req.query;
    
    if (!id || isNaN(id)) {
      return res.status(400).json({ 
        error: 'Valid position ID is required' 
      });
    }

    let query = `
      SELECT DISTINCT e.*, 
             GROUP_CONCAT(DISTINCT mg.name ORDER BY em.is_primary DESC, mg.name SEPARATOR ', ') as muscle_groups
      FROM exercises e
      LEFT JOIN exercise_muscles em ON e.id = em.exercise_id
      LEFT JOIN muscle_groups mg ON em.muscle_group_id = mg.id
      WHERE e.id IN (
        SELECT DISTINCT exercise_id 
        FROM exercise_muscles em2
        JOIN muscle_groups mg2 ON em2.muscle_group_id = mg2.id
        WHERE mg2.category IN ('Upper Body', 'Lower Body', 'Core', 'Full Body')
      )
    `;
    
    const values = [];
    
    if (difficulty) {
      query += ' AND e.difficulty_level = ?';
      values.push(difficulty);
    }
    
    if (category) {
      query += ' AND e.category = ?';
      values.push(category);
    }
    
    query += ' GROUP BY e.id ORDER BY e.category, e.difficulty_level LIMIT ?';
    values.push(parseInt(limit));
    
    db.query(query, values, (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ 
          error: 'Internal server error while fetching exercises' 
        });
      }
      
      res.json({
        position_id: parseInt(id),
        exercises: results.map(ex => ({
          id: ex.id,
          name: ex.name,
          description: ex.description,
          category: ex.category,
          equipment: ex.equipment,
          difficulty_level: ex.difficulty_level,
          estimated_duration_minutes: ex.estimated_duration_minutes,
          muscle_groups: ex.muscle_groups
        }))
      });
    });
  } catch (error) {
    console.error('Get position exercises error:', error);
    res.status(500).json({ 
      error: 'Internal server error while fetching position exercises' 
    });
  }
});

module.exports = router;
