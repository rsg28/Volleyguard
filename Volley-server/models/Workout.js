const db = require('../config/database');

class Workout {
  static async create(workoutData) {
    const { user_id, position_id, workout_name, workout_type, total_duration_minutes, difficulty_level, notes } = workoutData;
    
    const query = `
      INSERT INTO workout_sessions (user_id, position_id, workout_name, workout_type, total_duration_minutes, difficulty_level, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    
    return new Promise((resolve, reject) => {
      db.query(query, [user_id, position_id, workout_name, workout_type, total_duration_minutes, difficulty_level, notes], (err, result) => {
        if (err) reject(err);
        else resolve(result.insertId);
      });
    });
  }

  static async findById(id) {
    const query = `
      SELECT ws.*, p.name as position_name, p.icon as position_icon, p.color as position_color,
             COUNT(we.id) as total_exercises,
             SUM(we.sets) as total_sets,
             AVG(we.rest_seconds) as avg_rest_seconds
      FROM workout_sessions ws
      LEFT JOIN positions p ON ws.position_id = p.id
      LEFT JOIN workout_exercises we ON ws.id = we.workout_session_id
      WHERE ws.id = ?
      GROUP BY ws.id
    `;
    
    return new Promise((resolve, reject) => {
      db.query(query, [id], (err, results) => {
        if (err) reject(err);
        else resolve(results[0]);
      });
    });
  }

  static async getByUserId(userId, filters = {}) {
    let query = `
      SELECT ws.*, p.name as position_name, p.icon as position_icon, p.color as position_color,
             COUNT(we.id) as total_exercises,
             SUM(we.sets) as total_sets
      FROM workout_sessions ws
      LEFT JOIN positions p ON ws.position_id = p.id
      LEFT JOIN workout_exercises we ON ws.id = we.workout_session_id
      WHERE ws.user_id = ?
    `;
    
    const values = [userId];
    
    if (filters.completed !== undefined) {
      query += ' AND ws.completed = ?';
      values.push(filters.completed);
    }
    
    if (filters.workout_type) {
      query += ' AND ws.workout_type = ?';
      values.push(filters.workout_type);
    }
    
    query += ' GROUP BY ws.id ORDER BY ws.created_at DESC';
    
    return new Promise((resolve, reject) => {
      db.query(query, values, (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });
  }

  static async getByPosition(positionId, difficulty = null) {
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
    
    query += ' GROUP BY e.id ORDER BY e.category, e.difficulty_level LIMIT 20';
    
    return new Promise((resolve, reject) => {
      db.query(query, values, (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });
  }

  static async generateWorkout(userId, positionId, difficulty = 'Intermediate', duration = 30) {
    try {
      // Get exercises suitable for the position and difficulty
      const exercises = await this.getByPosition(positionId, difficulty);
      
      if (exercises.length === 0) {
        throw new Error('No exercises found for the specified criteria');
      }
      
      // Calculate exercises per category based on duration
      const exercisesPerCategory = Math.ceil(duration / 5); // Assume 5 min per exercise
      const categories = ['Agility', 'Strength', 'Core', 'Plyometric'];
      
      let selectedExercises = [];
      let totalDuration = 0;
      
      for (const category of categories) {
        const categoryExercises = exercises.filter(ex => ex.category === category);
        if (categoryExercises.length > 0) {
          const selected = categoryExercises.slice(0, Math.ceil(exercisesPerCategory / categories.length));
          selectedExercises.push(...selected);
          totalDuration += selected.reduce((sum, ex) => sum + ex.estimated_duration_minutes, 0);
        }
      }
      
      // If we don't have enough exercises, add more from any category
      if (selectedExercises.length < exercisesPerCategory) {
        const remaining = exercises.filter(ex => !selectedExercises.find(selected => selected.id === ex.id));
        const additional = remaining.slice(0, exercisesPerCategory - selectedExercises.length);
        selectedExercises.push(...additional);
        totalDuration += additional.reduce((sum, ex) => sum + ex.estimated_duration_minutes, 0);
      }
      
      // Create workout session
      const workoutName = `${difficulty} ${duration}min Workout`;
      const workoutId = await this.create({
        user_id: userId,
        position_id: positionId,
        workout_name: workoutName,
        workout_type: 'Generated',
        total_duration_minutes: totalDuration,
        difficulty_level: difficulty,
        notes: `Auto-generated workout for ${duration} minutes`
      });
      
      // Add exercises to workout
      for (let i = 0; i < selectedExercises.length; i++) {
        const exercise = selectedExercises[i];
        const sets = exercise.difficulty_level === 'Advanced' ? 4 : 3;
        const reps = exercise.category === 'Agility' ? '30 seconds' : 
                    exercise.category === 'Core' ? '45 seconds' : '12-15 reps';
        const rest = exercise.difficulty_level === 'Advanced' ? 90 : 60;
        
        await this.addExerciseToWorkout(workoutId, exercise.id, sets, reps, rest, i + 1);
      }
      
      return workoutId;
    } catch (error) {
      throw error;
    }
  }

  static async addExerciseToWorkout(workoutId, exerciseId, sets, reps, restSeconds, orderIndex) {
    const query = `
      INSERT INTO workout_exercises (workout_session_id, exercise_id, sets, reps, rest_seconds, order_index)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    
    return new Promise((resolve, reject) => {
      db.query(query, [workoutId, exerciseId, sets, reps, restSeconds, orderIndex], (err, result) => {
        if (err) reject(err);
        else resolve(result.insertId);
      });
    });
  }

  static async getWorkoutExercises(workoutId) {
    const query = `
      SELECT we.*, e.name, e.description, e.category, e.equipment, e.instructions,
             GROUP_CONCAT(DISTINCT mg.name ORDER BY em.is_primary DESC, mg.name SEPARATOR ', ') as muscle_groups
      FROM workout_exercises we
      JOIN exercises e ON we.exercise_id = e.id
      LEFT JOIN exercise_muscles em ON e.id = em.exercise_id
      LEFT JOIN muscle_groups mg ON em.muscle_group_id = mg.id
      WHERE we.workout_session_id = ?
      GROUP BY we.id
      ORDER BY we.order_index
    `;
    
    return new Promise((resolve, reject) => {
      db.query(query, [workoutId], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });
  }

  static async updateWorkoutExercise(workoutExerciseId, updateData) {
    const allowedFields = ['sets', 'reps', 'rest_seconds', 'order_index', 'completed'];
    const updates = [];
    const values = [];
    
    for (const [key, value] of Object.entries(updateData)) {
      if (allowedFields.includes(key) && value !== undefined) {
        updates.push(`${key} = ?`);
        values.push(value);
      }
    }
    
    if (updates.length === 0) return false;
    
    values.push(workoutExerciseId);
    const query = `UPDATE workout_exercises SET ${updates.join(', ')} WHERE id = ?`;
    
    return new Promise((resolve, reject) => {
      db.query(query, values, (err, result) => {
        if (err) reject(err);
        else resolve(result.affectedRows > 0);
      });
    });
  }

  static async markWorkoutCompleted(workoutId) {
    const query = 'UPDATE workout_sessions SET completed = TRUE, completed_at = CURRENT_TIMESTAMP WHERE id = ?';
    
    return new Promise((resolve, reject) => {
      db.query(query, [workoutId], (err, result) => {
        if (err) reject(err);
        else resolve(result.affectedRows > 0);
      });
    });
  }

  static async deleteWorkout(workoutId) {
    // Delete workout exercises first (due to foreign key constraint)
    const deleteExercisesQuery = 'DELETE FROM workout_exercises WHERE workout_session_id = ?';
    const deleteWorkoutQuery = 'DELETE FROM workout_sessions WHERE id = ?';
    
    return new Promise((resolve, reject) => {
      db.query(deleteExercisesQuery, [workoutId], (err) => {
        if (err) {
          reject(err);
          return;
        }
        
        db.query(deleteWorkoutQuery, [workoutId], (err, result) => {
          if (err) reject(err);
          else resolve(result.affectedRows > 0);
        });
      });
    });
  }

  static async getWorkoutStats(userId, timeframe = '30') {
    const query = `
      SELECT 
        COUNT(*) as total_workouts,
        COUNT(CASE WHEN completed = TRUE THEN 1 END) as completed_workouts,
        AVG(total_duration_minutes) as avg_duration,
        SUM(total_duration_minutes) as total_time
      FROM workout_sessions 
      WHERE user_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
    `;
    
    return new Promise((resolve, reject) => {
      db.query(query, [userId, timeframe], (err, results) => {
        if (err) reject(err);
        else resolve(results[0]);
      });
    });
  }
}

module.exports = Workout;
