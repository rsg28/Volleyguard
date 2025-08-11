const db = require('../config/database');

class Position {
  // Get all positions
  static async getAll() {
    try {
      const [rows] = await db.promise().execute(`
        SELECT 
          id,
          name,
          description,
          responsibilities,
          key_skills,
          created_at,
          updated_at
        FROM positions
        ORDER BY name
      `);
      return rows;
    } catch (error) {
      throw new Error(`Error fetching positions: ${error.message}`);
    }
  }

  // Get position by ID
  static async findById(id) {
    try {
      const [rows] = await db.promise().execute(`
        SELECT 
          id,
          name,
          description,
          responsibilities,
          key_skills,
          created_at,
          updated_at
        FROM positions
        WHERE id = ?
      `, [id]);
      
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      throw new Error(`Error fetching position: ${error.message}`);
    }
  }

  // Get position by name
  static async findByName(name) {
    try {
      const [rows] = await db.promise().execute(`
        SELECT 
          id,
          name,
          description,
          responsibilities,
          key_skills,
          created_at,
          updated_at
        FROM positions
        WHERE name = ?
      `, [name]);
      
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      throw new Error(`Error fetching position by name: ${error.message}`);
    }
  }

  // Create new position
  static async create(positionData) {
    try {
      const { name, description, responsibilities, key_skills } = positionData;
      
      const [result] = await db.promise().execute(`
        INSERT INTO positions (name, description, responsibilities, key_skills)
        VALUES (?, ?, ?, ?)
      `, [name, description, responsibilities, key_skills]);
      
      return this.findById(result.insertId);
    } catch (error) {
      throw new Error(`Error creating position: ${error.message}`);
    }
  }

  // Update position
  static async update(id, updateData) {
    try {
      const { name, description, responsibilities, key_skills } = updateData;
      
      await db.promise().execute(`
        UPDATE positions 
        SET name = ?, description = ?, responsibilities = ?, key_skills = ?, updated_at = NOW()
        WHERE id = ?
      `, [name, description, responsibilities, key_skills, id]);
      
      return this.findById(id);
    } catch (error) {
      throw new Error(`Error updating position: ${error.message}`);
    }
  }

  // Delete position
  static async delete(id) {
    try {
      // Check if position is being used by users or exercises
      const [userRows] = await db.promise().execute(
        'SELECT COUNT(*) as count FROM users WHERE position_id = ?',
        [id]
      );
      
      const [exerciseRows] = await db.promise().execute(
        'SELECT COUNT(*) as count FROM exercises WHERE position_id = ?',
        [id]
      );
      
      if (userRows[0].count > 0 || exerciseRows[0].count > 0) {
        throw new Error('Cannot delete position: it is being used by users or exercises');
      }
      
      await db.promise().execute('DELETE FROM positions WHERE id = ?', [id]);
      return true;
    } catch (error) {
      throw new Error(`Error deleting position: ${error.message}`);
    }
  }

  // Get exercises recommended for a position
  static async getRecommendedExercises(positionId, filters = {}) {
    try {
      const { difficulty, category, limit = 20, offset = 0 } = filters;
      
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
        INNER JOIN positions p ON e.position_id = p.id
        WHERE e.position_id = ?
      `;
      
      const queryParams = [positionId];
      
      if (difficulty) {
        query += ' AND e.difficulty = ?';
        queryParams.push(difficulty);
      }
      
      if (category) {
        query += ' AND e.category = ?';
        queryParams.push(category);
      }
      
      query += ' ORDER BY e.difficulty, e.name LIMIT ? OFFSET ?';
      queryParams.push(limit, offset);
      
      const [rows] = await db.promise().execute(query, queryParams);
      
      // Get total count for pagination
      let countQuery = 'SELECT COUNT(*) as total FROM exercises WHERE position_id = ?';
      const countParams = [positionId];
      
      if (difficulty) {
        countQuery += ' AND difficulty = ?';
        countParams.push(difficulty);
      }
      
      if (category) {
        countQuery += ' AND category = ?';
        countParams.push(category);
      }
      
      const [countRows] = await db.promise().execute(countQuery, countParams);
      const total = countRows[0].total;
      
      return {
        exercises: rows,
        total,
        pagination: {
          limit,
          offset,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      throw new Error(`Error fetching recommended exercises: ${error.message}`);
    }
  }

  // Get position statistics
  static async getStats(positionId) {
    try {
      const [statsRows] = await db.promise().execute(`
        SELECT 
          COUNT(DISTINCT u.id) as total_users,
          COUNT(DISTINCT e.id) as total_exercises,
          COUNT(DISTINCT CASE WHEN e.difficulty = 'beginner' THEN e.id END) as beginner_exercises,
          COUNT(DISTINCT CASE WHEN e.difficulty = 'intermediate' THEN e.id END) as intermediate_exercises,
          COUNT(DISTINCT CASE WHEN e.difficulty = 'advanced' THEN e.id END) as advanced_exercises,
          COUNT(DISTINCT e.category) as exercise_categories
        FROM positions p
        LEFT JOIN users u ON p.id = u.position_id
        LEFT JOIN exercises e ON p.id = e.position_id
        WHERE p.id = ?
      `, [positionId]);
      
      return statsRows[0];
    } catch (error) {
      throw new Error(`Error fetching position stats: ${error.message}`);
    }
  }

  // Get positions with exercise counts
  static async getAllWithExerciseCounts() {
    try {
      const [rows] = await db.promise().execute(`
        SELECT 
          p.id,
          p.name,
          p.description,
          COUNT(DISTINCT e.id) as exercise_count,
          COUNT(DISTINCT u.id) as user_count
        FROM positions p
        LEFT JOIN exercises e ON p.id = e.position_id
        LEFT JOIN users u ON p.id = u.position_id
        GROUP BY p.id
        ORDER BY p.name
      `);
      
      return rows;
    } catch (error) {
      throw new Error(`Error fetching positions with counts: ${error.message}`);
    }
  }

  // Search positions by name or description
  static async search(query, limit = 10) {
    try {
      const searchQuery = `%${query}%`;
      
      const [rows] = await db.promise().execute(`
        SELECT 
          id,
          name,
          description,
          responsibilities,
          key_skills
        FROM positions
        WHERE name LIKE ? OR description LIKE ? OR responsibilities LIKE ?
        ORDER BY name
        LIMIT ?
      `, [searchQuery, searchQuery, searchQuery, limit]);
      
      return rows;
    } catch (error) {
      throw new Error(`Error searching positions: ${error.message}`);
    }
  }
}

module.exports = Position;
