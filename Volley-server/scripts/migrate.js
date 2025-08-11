require('dotenv').config();
const mysql = require('mysql2/promise');

async function migrate() {
  let connection;
  
  try {
    // Create connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306
    });

    console.log('🔌 Connected to MySQL server');

    // Create database if it doesn't exist
    const dbName = process.env.DB_NAME || 'volleyguard_db';
    await connection.execute(`CREATE DATABASE IF NOT EXISTS ${dbName}`);
    await connection.execute(`USE ${dbName}`);
    console.log(`✅ Database '${dbName}' ready`);

    // Create tables
    const tables = [
      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        first_name VARCHAR(50),
        last_name VARCHAR(50),
        date_of_birth DATE,
        height_cm INT,
        weight_kg DECIMAL(5,2),
        position_id INT,
        experience_level ENUM('Beginner', 'Intermediate', 'Advanced', 'Professional') DEFAULT 'Beginner',
        goals TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email),
        INDEX idx_username (username),
        INDEX idx_position (position_id)
      )`,

      // Positions table
      `CREATE TABLE IF NOT EXISTS positions (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(50) UNIQUE NOT NULL,
        description TEXT,
        category ENUM('Setter', 'Outside Hitter', 'Middle Blocker', 'Opposite Hitter', 'Libero', 'Defensive Specialist') NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_category (category)
      )`,

      // Muscle groups table
      `CREATE TABLE IF NOT EXISTS muscle_groups (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        category ENUM('Upper Body', 'Lower Body', 'Core', 'Full Body') NOT NULL,
        body_region ENUM('Arms', 'Shoulders', 'Chest', 'Back', 'Legs', 'Core', 'Full Body') NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_category (category),
        INDEX idx_body_region (body_region)
      )`,

      // Exercises table
      `CREATE TABLE IF NOT EXISTS exercises (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        instructions TEXT,
        difficulty ENUM('Beginner', 'Intermediate', 'Advanced') DEFAULT 'Intermediate',
        category ENUM('Strength', 'Cardio', 'Flexibility', 'Plyometric', 'Balance', 'Agility') NOT NULL,
        equipment_needed TEXT,
        video_url VARCHAR(255),
        image_url VARCHAR(255),
        estimated_duration_minutes INT DEFAULT 10,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_difficulty (difficulty),
        INDEX idx_category (category),
        INDEX idx_name (name)
      )`,

      // Exercise muscle groups relationship table
      `CREATE TABLE IF NOT EXISTS exercise_muscles (
        id INT PRIMARY KEY AUTO_INCREMENT,
        exercise_id INT NOT NULL,
        muscle_group_id INT NOT NULL,
        is_primary BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE,
        FOREIGN KEY (muscle_group_id) REFERENCES muscle_groups(id) ON DELETE CASCADE,
        UNIQUE KEY unique_exercise_muscle (exercise_id, muscle_group_id),
        INDEX idx_exercise (exercise_id),
        INDEX idx_muscle (muscle_group_id)
      )`,

      // Workout sessions table
      `CREATE TABLE IF NOT EXISTS workout_sessions (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        name VARCHAR(100),
        description TEXT,
        position_id INT,
        difficulty ENUM('Beginner', 'Intermediate', 'Advanced') DEFAULT 'Intermediate',
        estimated_duration_minutes INT DEFAULT 30,
        status ENUM('Planned', 'In Progress', 'Completed', 'Cancelled') DEFAULT 'Planned',
        started_at TIMESTAMP NULL,
        completed_at TIMESTAMP NULL,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE SET NULL,
        INDEX idx_user (user_id),
        INDEX idx_position (position_id),
        INDEX idx_status (status),
        INDEX idx_created (created_at)
      )`,

      // Workout exercises table
      `CREATE TABLE IF NOT EXISTS workout_exercises (
        id INT PRIMARY KEY AUTO_INCREMENT,
        workout_id INT NOT NULL,
        exercise_id INT NOT NULL,
        sets INT DEFAULT 3,
        reps INT DEFAULT 10,
        rest_seconds INT DEFAULT 60,
        order_index INT DEFAULT 0,
        completed_sets INT DEFAULT 0,
        completed_reps INT DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (workout_id) REFERENCES workout_sessions(id) ON DELETE CASCADE,
        FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE,
        INDEX idx_workout (workout_id),
        INDEX idx_exercise (exercise_id),
        INDEX idx_order (workout_id, order_index)
      )`,

      // Performance metrics table
      `CREATE TABLE IF NOT EXISTS performance_metrics (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        unit VARCHAR(20) NOT NULL,
        category ENUM('Strength', 'Speed', 'Endurance', 'Flexibility', 'Skill') NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_category (category)
      )`,

      // Performance entries table
      `CREATE TABLE IF NOT EXISTS performance_entries (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        metric_id INT NOT NULL,
        value DECIMAL(10,3) NOT NULL,
        date DATE NOT NULL,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (metric_id) REFERENCES performance_metrics(id) ON DELETE CASCADE,
        INDEX idx_user (user_id),
        INDEX idx_metric (metric_id),
        INDEX idx_date (date),
        UNIQUE KEY unique_user_metric_date (user_id, metric_id, date)
      )`,

      // Injury assessments table
      `CREATE TABLE IF NOT EXISTS injury_assessments (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        injury_type VARCHAR(100) NOT NULL,
        body_part VARCHAR(100) NOT NULL,
        severity ENUM('Mild', 'Moderate', 'Severe') NOT NULL,
        description TEXT,
        symptoms TEXT,
        date_occurred DATE,
        date_assessed DATE DEFAULT (CURRENT_DATE),
        status ENUM('Active', 'Recovering', 'Recovered', 'Chronic') DEFAULT 'Active',
        treatment_plan TEXT,
        restrictions TEXT,
        recovery_timeline_days INT,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user (user_id),
        INDEX idx_status (status),
        INDEX idx_body_part (body_part),
        INDEX idx_date_occurred (date_occurred)
      )`,

      // User preferences table
      `CREATE TABLE IF NOT EXISTS user_preferences (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        workout_duration_preference ENUM('15', '30', '45', '60', '90') DEFAULT '30',
        difficulty_preference ENUM('Beginner', 'Intermediate', 'Advanced') DEFAULT 'Intermediate',
        focus_areas TEXT,
        equipment_available TEXT,
        injury_restrictions TEXT,
        notification_preferences JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user (user_id)
      )`
    ];

    // Execute table creation
    for (const table of tables) {
      await connection.execute(table);
    }
    console.log('✅ All tables created successfully');

    // Add foreign key constraint for users.position_id
    try {
      await connection.execute(`
        ALTER TABLE users 
        ADD CONSTRAINT fk_users_position 
        FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE SET NULL
      `);
      console.log('✅ Foreign key constraints added');
    } catch (error) {
      if (error.code === 'ER_DUP_KEYNAME') {
        console.log('ℹ️ Foreign key constraints already exist');
      } else {
        throw error;
      }
    }

    console.log('🎉 Database migration completed successfully!');

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Database connection closed');
    }
  }
}

// Run migration if this file is executed directly
if (require.main === module) {
  migrate();
}

module.exports = migrate;
