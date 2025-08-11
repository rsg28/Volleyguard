const db = require('../config/database');

class Exercise {
  static async create(exerciseData) {
    const { name, description, category, equipment, difficulty_level, estimated_duration_minutes, video_url, instructions } = exerciseData;
    
    const query = `
      INSERT INTO exercises (name, description, category, equipment, difficulty_level, estimated_duration_minutes, video_url, instructions)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    return new Promise((resolve, reject) => {
      db.query(query, [name, description, category, equipment, difficulty_level, estimated_duration_minutes, video_url, instructions], (err, result) => {
        if (err) reject(err);
        else resolve(result.insertId);
      });
    });
  }

  static async findById(id) {
    const query = `
      SELECT e.*, 
             GROUP_CONCAT(DISTINCT mg.name ORDER BY em.is_primary DESC, mg.name SEPARATOR ', ') as muscle_groups,
             GROUP_CONCAT(DISTINCT mg.category ORDER BY mg.category SEPARATOR ', ') as muscle_categories
      FROM exercises e
      LEFT JOIN exercise_muscles em ON e.id = em.exercise_id
      LEFT JOIN muscle_groups mg ON em.muscle_group_id = mg.id
      WHERE e.id = ?
      GROUP BY e.id
    `;
    
    return new Promise((resolve, reject) => {
      db.query(query, [id], (err, results) => {
        if (err) reject(err);
        else resolve(results[0]);
      });
    });
  }

  static async getAll(filters = {}) {
    let query = `
      SELECT e.*, 
             GROUP_CONCAT(DISTINCT mg.name ORDER BY em.is_primary DESC, mg.name SEPARATOR ', ') as muscle_groups
      FROM exercises e
      LEFT JOIN exercise_muscles em ON e.id = em.exercise_id
      LEFT JOIN muscle_groups mg ON em.muscle_group_id = mg.id
    `;
    
    const whereConditions = [];
    const values = [];
    
    if (filters.category) {
      whereConditions.push('e.category = ?');
      values.push(filters.category);
    }
    
    if (filters.difficulty_level) {
      whereConditions.push('e.difficulty_level = ?');
      values.push(filters.difficulty_level);
    }
    
    if (filters.muscle_group) {
      whereConditions.push('mg.name LIKE ?');
      values.push(`%${filters.muscle_group}%`);
    }
    
    if (whereConditions.length > 0) {
      query += ' WHERE ' + whereConditions.join(' AND ');
    }
    
    query += ' GROUP BY e.id ORDER BY e.name';
    
    return new Promise((resolve, reject) => {
      db.query(query, values, (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });
  }

  static async getByPosition(positionId) {
    const query = `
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
      GROUP BY e.id
      ORDER BY e.category, e.difficulty_level
    `;
    
    return new Promise((resolve, reject) => {
      db.query(query, [positionId], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });
  }

  static async update(id, updateData) {
    const allowedFields = ['name', 'description', 'category', 'equipment', 'difficulty_level', 'estimated_duration_minutes', 'video_url', 'instructions'];
    const updates = [];
    const values = [];
    
    for (const [key, value] of Object.entries(updateData)) {
      if (allowedFields.includes(key) && value !== undefined) {
        updates.push(`${key} = ?`);
        values.push(value);
      }
    }
    
    if (updates.length === 0) return false;
    
    values.push(id);
    const query = `UPDATE exercises SET ${updates.join(', ')} WHERE id = ?`;
    
    return new Promise((resolve, reject) => {
      db.query(query, values, (err, result) => {
        if (err) reject(err);
        else resolve(result.affectedRows > 0);
      });
    });
  }

  static async delete(id) {
    const query = 'DELETE FROM exercises WHERE id = ?';
    
    return new Promise((resolve, reject) => {
      db.query(query, [id], (err, result) => {
        if (err) reject(err);
        else resolve(result.affectedRows > 0);
      });
    });
  }

  static async addMuscleGroup(exerciseId, muscleGroupId, isPrimary = false) {
    const query = `
      INSERT INTO exercise_muscles (exercise_id, muscle_group_id, is_primary)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE is_primary = VALUES(is_primary)
    `;
    
    return new Promise((resolve, reject) => {
      db.query(query, [exerciseId, muscleGroupId, isPrimary], (err, result) => {
        if (err) reject(err);
        else resolve(result.insertId || result.affectedRows > 0);
      });
    });
  }

  static async removeMuscleGroup(exerciseId, muscleGroupId) {
    const query = 'DELETE FROM exercise_muscles WHERE exercise_id = ? AND muscle_group_id = ?';
    
    return new Promise((resolve, reject) => {
      db.query(query, [exerciseId, muscleGroupId], (err, result) => {
        if (err) reject(err);
        else resolve(result.affectedRows > 0);
      });
    });
  }

  static async getMuscleGroups(exerciseId) {
    const query = `
      SELECT mg.*, em.is_primary
      FROM muscle_groups mg
      JOIN exercise_muscles em ON mg.id = em.muscle_group_id
      WHERE em.exercise_id = ?
      ORDER BY em.is_primary DESC, mg.name
    `;
    
    return new Promise((resolve, reject) => {
      db.query(query, [exerciseId], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });
  }

  static async getByCategory(category) {
    const query = `
      SELECT e.*, 
             GROUP_CONCAT(DISTINCT mg.name ORDER BY em.is_primary DESC, mg.name SEPARATOR ', ') as muscle_groups
      FROM exercises e
      LEFT JOIN exercise_muscles em ON e.id = em.exercise_id
      LEFT JOIN muscle_groups mg ON em.muscle_group_id = mg.id
      WHERE e.category = ?
      GROUP BY e.id
      ORDER BY e.name
    `;
    
    return new Promise((resolve, reject) => {
      db.query(query, [category], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });
  }

  static async getByDifficulty(difficulty) {
    const query = `
      SELECT e.*, 
             GROUP_CONCAT(DISTINCT mg.name ORDER BY em.is_primary DESC, mg.name SEPARATOR ', ') as muscle_groups
      FROM exercises e
      LEFT JOIN exercise_muscles em ON e.id = em.exercise_id
      LEFT JOIN muscle_groups mg ON em.muscle_group_id = mg.id
      WHERE e.difficulty_level = ?
      GROUP BY e.id
      ORDER BY e.name
    `;
    
    return new Promise((resolve, reject) => {
      db.query(query, [difficulty], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });
  }
}

module.exports = Exercise;
