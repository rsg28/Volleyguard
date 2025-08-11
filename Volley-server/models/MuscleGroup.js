const db = require('../config/database');

class MuscleGroup {
  // Get all muscle groups
  static async getAll(filters = {}) {
    try {
      const { category, limit = 100, offset = 0 } = filters;
      
      let query = `
        SELECT 
          id,
          name,
          category,
          description,
          function,
          created_at,
          updated_at
        FROM muscle_groups
      `;
      
      const queryParams = [];
      
      if (category) {
        query += ' WHERE category = ?';
        queryParams.push(category);
      }
      
      query += ' ORDER BY category, name LIMIT ? OFFSET ?';
      queryParams.push(limit, offset);
      
      const [rows] = await db.promise().execute(query, queryParams);
      
      // Get total count for pagination
      let countQuery = 'SELECT COUNT(*) as total FROM muscle_groups';
      const countParams = category ? [category] : [];
      
      if (category) {
        countQuery += ' WHERE category = ?';
      }
      
      const [countRows] = await db.promise().execute(countQuery, countParams);
      const total = countRows[0].total;
      
      return {
        muscle_groups: rows,
        total,
        pagination: {
          limit,
          offset,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      throw new Error(`Error fetching muscle groups: ${error.message}`);
    }
  }

  // Get muscle group by ID
  static async findById(id) {
    try {
      const [rows] = await db.promise().execute(`
        SELECT 
          id,
          name,
          category,
          description,
          function,
          created_at,
          updated_at
        FROM muscle_groups
        WHERE id = ?
      `, [id]);
      
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      throw new Error(`Error fetching muscle group: ${error.message}`);
    }
  }

  // Get muscle group by name
  static async findByName(name) {
    try {
      const [rows] = await db.promise().execute(`
        SELECT 
          id,
          name,
          category,
          description,
          function,
          created_at,
          updated_at
        FROM muscle_groups
        WHERE name = ?
      `, [name]);
      
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      throw new Error(`Error fetching muscle group by name: ${error.message}`);
    }
  }

  // Get muscle groups by category
  static async getByCategory(category) {
    try {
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
      
      return rows;
    } catch (error) {
      throw new Error(`Error fetching muscle groups by category: ${error.message}`);
    }
  }

  // Create new muscle group
  static async create(muscleData) {
    try {
      const { name, category, description, function: muscleFunction } = muscleData;
      
      const [result] = await db.promise().execute(`
        INSERT INTO muscle_groups (name, category, description, function)
        VALUES (?, ?, ?, ?)
      `, [name, category, description, muscleFunction]);
      
      return this.findById(result.insertId);
    } catch (error) {
      throw new Error(`Error creating muscle group: ${error.message}`);
    }
  }

  // Update muscle group
  static async update(id, updateData) {
    try {
      const { name, category, description, function: muscleFunction } = updateData;
      
      await db.promise().execute(`
        UPDATE muscle_groups 
        SET name = ?, category = ?, description = ?, function = ?, updated_at = NOW()
        WHERE id = ?
      `, [name, category, description, muscleFunction, id]);
      
      return this.findById(id);
    } catch (error) {
      throw new Error(`Error updating muscle group: ${error.message}`);
    }
  }

  // Delete muscle group
  static async delete(id) {
    try {
      // Check if muscle group is being used by exercises
      const [exerciseRows] = await db.promise().execute(
        'SELECT COUNT(*) as count FROM exercise_muscles WHERE muscle_group_id = ?',
        [id]
      );
      
      if (exerciseRows[0].count > 0) {
        throw new Error('Cannot delete muscle group: it is being used by exercises');
      }
      
      await db.promise().execute('DELETE FROM muscle_groups WHERE id = ?', [id]);
      return true;
    } catch (error) {
      throw new Error(`Error deleting muscle group: ${error.message}`);
    }
  }

  // Get exercises that target a specific muscle group
  static async getTargetingExercises(muscleGroupId, filters = {}) {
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
        INNER JOIN exercise_muscles em ON e.id = em.exercise_id
        LEFT JOIN positions p ON e.position_id = p.id
        WHERE em.muscle_group_id = ?
      `;
      
      const queryParams = [muscleGroupId];
      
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
      let countQuery = `
        SELECT COUNT(*) as total
        FROM exercises e
        INNER JOIN exercise_muscles em ON e.id = em.exercise_id
        WHERE em.muscle_group_id = ?
      `;
      
      const countParams = [muscleGroupId];
      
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
      throw new Error(`Error fetching targeting exercises: ${error.message}`);
    }
  }

  // Get muscle group statistics
  static async getStats(muscleGroupId) {
    try {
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
      `, [muscleGroupId]);
      
      return statsRows[0];
    } catch (error) {
      throw new Error(`Error fetching muscle group stats: ${error.message}`);
    }
  }

  // Get muscle groups with exercise counts
  static async getAllWithExerciseCounts() {
    try {
      const [rows] = await db.promise().execute(`
        SELECT 
          mg.id,
          mg.name,
          mg.category,
          mg.description,
          COUNT(DISTINCT em.exercise_id) as exercise_count
        FROM muscle_groups mg
        LEFT JOIN exercise_muscles em ON mg.id = em.muscle_group_id
        GROUP BY mg.id
        ORDER BY mg.category, mg.name
      `);
      
      return rows;
    } catch (error) {
      throw new Error(`Error fetching muscle groups with counts: ${error.message}`);
    }
  }

  // Search muscle groups by name or description
  static async search(query, limit = 10) {
    try {
      const searchQuery = `%${query}%`;
      
      const [rows] = await db.promise().execute(`
        SELECT 
          id,
          name,
          category,
          description,
          function
        FROM muscle_groups
        WHERE name LIKE ? OR description LIKE ? OR function LIKE ?
        ORDER BY category, name
        LIMIT ?
      `, [searchQuery, searchQuery, searchQuery, limit]);
      
      return rows;
    } catch (error) {
      throw new Error(`Error searching muscle groups: ${error.message}`);
    }
  }

  // Get muscle groups by body region (category)
  static async getByBodyRegion(region) {
    try {
      const validRegions = ['upper_body', 'lower_body', 'core', 'full_body'];
      
      if (!validRegions.includes(region)) {
        throw new Error('Invalid body region. Must be one of: upper_body, lower_body, core, full_body');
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
      `, [region]);
      
      return rows;
    } catch (error) {
      throw new Error(`Error fetching muscle groups by body region: ${error.message}`);
    }
  }

  // Get complementary muscle groups (often worked together)
  static async getComplementaryMuscles(muscleGroupId) {
    try {
      // This is a simplified approach - in a real app, you might have a separate table
      // mapping complementary muscle relationships
      const [rows] = await db.promise().execute(`
        SELECT DISTINCT
          mg2.id,
          mg2.name,
          mg2.category,
          mg2.description
        FROM muscle_groups mg1
        INNER JOIN exercise_muscles em1 ON mg1.id = em1.muscle_group_id
        INNER JOIN exercise_muscles em2 ON em1.exercise_id = em2.exercise_id
        INNER JOIN muscle_groups mg2 ON em2.muscle_group_id = mg2.id
        WHERE mg1.id = ? AND mg2.id != mg1.id
        GROUP BY mg2.id
        ORDER BY COUNT(*) DESC
        LIMIT 5
      `, [muscleGroupId]);
      
      return rows;
    } catch (error) {
      throw new Error(`Error fetching complementary muscles: ${error.message}`);
    }
  }
}

module.exports = MuscleGroup;
