require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function seed() {
  let connection;
  
  try {
    // Create connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'volleyguard_db',
      port: process.env.DB_PORT || 3306
    });

    console.log('🔌 Connected to database');

    // Seed positions
    const positions = [
      { name: 'Setter', description: 'Playmaker who sets up attacks', category: 'Setter' },
      { name: 'Outside Hitter', description: 'Primary attacker from the left side', category: 'Outside Hitter' },
      { name: 'Middle Blocker', description: 'Central blocker and quick attacker', category: 'Middle Blocker' },
      { name: 'Opposite Hitter', description: 'Right-side attacker and blocker', category: 'Opposite Hitter' },
      { name: 'Libero', description: 'Defensive specialist and passer', category: 'Libero' },
      { name: 'Defensive Specialist', description: 'Back-row defensive player', category: 'Defensive Specialist' }
    ];

    for (const position of positions) {
      await connection.execute(
        'INSERT IGNORE INTO positions (name, description, category) VALUES (?, ?, ?)',
        [position.name, position.description, position.category]
      );
    }
    console.log('✅ Positions seeded');

    // Seed muscle groups
    const muscleGroups = [
      { name: 'Quadriceps', description: 'Front thigh muscles', category: 'Lower Body', body_region: 'Legs' },
      { name: 'Hamstrings', description: 'Back thigh muscles', category: 'Lower Body', body_region: 'Legs' },
      { name: 'Calves', description: 'Lower leg muscles', category: 'Lower Body', body_region: 'Legs' },
      { name: 'Glutes', description: 'Buttock muscles', category: 'Lower Body', body_region: 'Legs' },
      { name: 'Core', description: 'Abdominal and lower back muscles', category: 'Core', body_region: 'Core' },
      { name: 'Chest', description: 'Pectoral muscles', category: 'Upper Body', body_region: 'Chest' },
      { name: 'Back', description: 'Latissimus dorsi and trapezius', category: 'Upper Body', body_region: 'Back' },
      { name: 'Shoulders', description: 'Deltoid muscles', category: 'Upper Body', body_region: 'Shoulders' },
      { name: 'Biceps', description: 'Front upper arm muscles', category: 'Upper Body', body_region: 'Arms' },
      { name: 'Triceps', description: 'Back upper arm muscles', category: 'Upper Body', body_region: 'Arms' },
      { name: 'Forearms', description: 'Lower arm muscles', category: 'Upper Body', body_region: 'Arms' }
    ];

    for (const muscle of muscleGroups) {
      await connection.execute(
        'INSERT IGNORE INTO muscle_groups (name, description, category, body_region) VALUES (?, ?, ?, ?)',
        [muscle.name, muscle.description, muscle.category, muscle.body_region]
      );
    }
    console.log('✅ Muscle groups seeded');

    // Seed exercises
    const exercises = [
      {
        name: 'Squats',
        description: 'Basic lower body strength exercise',
        instructions: 'Stand with feet shoulder-width apart, lower body as if sitting back, keep chest up',
        difficulty: 'Beginner',
        category: 'Strength',
        equipment_needed: 'None',
        estimated_duration_minutes: 15
      },
      {
        name: 'Push-ups',
        description: 'Upper body strength exercise',
        instructions: 'Start in plank position, lower body to ground, push back up',
        difficulty: 'Beginner',
        category: 'Strength',
        equipment_needed: 'None',
        estimated_duration_minutes: 10
      },
      {
        name: 'Lunges',
        description: 'Dynamic lower body exercise',
        instructions: 'Step forward with one leg, lower body until both knees are bent',
        difficulty: 'Beginner',
        category: 'Strength',
        equipment_needed: 'None',
        estimated_duration_minutes: 15
      },
      {
        name: 'Plank',
        description: 'Core stability exercise',
        instructions: 'Hold body in straight line from head to heels, engage core',
        difficulty: 'Beginner',
        category: 'Strength',
        equipment_needed: 'None',
        estimated_duration_minutes: 10
      },
      {
        name: 'Jump Rope',
        description: 'Cardiovascular exercise',
        instructions: 'Jump over rope as it passes under feet, maintain rhythm',
        difficulty: 'Intermediate',
        category: 'Cardio',
        equipment_needed: 'Jump rope',
        estimated_duration_minutes: 20
      },
      {
        name: 'Burpees',
        description: 'Full body conditioning exercise',
        instructions: 'Squat, jump back to plank, do push-up, jump forward, jump up',
        difficulty: 'Advanced',
        category: 'Plyometric',
        equipment_needed: 'None',
        estimated_duration_minutes: 15
      },
      {
        name: 'Box Jumps',
        description: 'Explosive lower body exercise',
        instructions: 'Jump onto box or platform, land softly, step back down',
        difficulty: 'Intermediate',
        category: 'Plyometric',
        equipment_needed: 'Box or platform',
        estimated_duration_minutes: 15
      },
      {
        name: 'Pull-ups',
        description: 'Upper body pulling strength',
        instructions: 'Hang from bar, pull body up until chin over bar',
        difficulty: 'Advanced',
        category: 'Strength',
        equipment_needed: 'Pull-up bar',
        estimated_duration_minutes: 15
      },
      {
        name: 'Mountain Climbers',
        description: 'Dynamic core exercise',
        instructions: 'Start in plank, alternate bringing knees to chest',
        difficulty: 'Intermediate',
        category: 'Cardio',
        equipment_needed: 'None',
        estimated_duration_minutes: 15
      },
      {
        name: 'Wall Balls',
        description: 'Full body functional exercise',
        instructions: 'Hold medicine ball, squat, throw ball to wall, catch and repeat',
        difficulty: 'Intermediate',
        category: 'Strength',
        equipment_needed: 'Medicine ball, wall',
        estimated_duration_minutes: 20
      }
    ];

    for (const exercise of exercises) {
      const [result] = await connection.execute(
        'INSERT IGNORE INTO exercises (name, description, instructions, difficulty, category, equipment_needed, estimated_duration_minutes) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [exercise.name, exercise.description, exercise.instructions, exercise.difficulty, exercise.category, exercise.equipment_needed, exercise.estimated_duration_minutes]
      );
      
      if (result.insertId) {
        // Add muscle group relationships
        const muscleMappings = {
          'Squats': ['Quadriceps', 'Glutes', 'Core'],
          'Push-ups': ['Chest', 'Triceps', 'Shoulders', 'Core'],
          'Lunges': ['Quadriceps', 'Glutes', 'Core'],
          'Plank': ['Core', 'Shoulders'],
          'Jump Rope': ['Calves', 'Core'],
          'Burpees': ['Quadriceps', 'Chest', 'Core', 'Shoulders'],
          'Box Jumps': ['Quadriceps', 'Glutes', 'Calves'],
          'Pull-ups': ['Back', 'Biceps', 'Shoulders'],
          'Mountain Climbers': ['Core', 'Shoulders'],
          'Wall Balls': ['Quadriceps', 'Shoulders', 'Core']
        };

        const exerciseMuscles = muscleMappings[exercise.name] || [];
        for (const muscleName of exerciseMuscles) {
          const [muscleResult] = await connection.execute(
            'SELECT id FROM muscle_groups WHERE name = ?',
            [muscleName]
          );
          
          if (muscleResult.length > 0) {
            await connection.execute(
              'INSERT IGNORE INTO exercise_muscles (exercise_id, muscle_group_id, is_primary) VALUES (?, ?, ?)',
              [result.insertId, muscleResult[0].id, muscleName === 'Quadriceps' || muscleName === 'Core']
            );
          }
        }
      }
    }
    console.log('✅ Exercises seeded');

    // Seed performance metrics
    const performanceMetrics = [
      { name: 'Vertical Jump', description: 'Maximum height reached in vertical jump', unit: 'cm', category: 'Power' },
      { name: 'Broad Jump', description: 'Maximum distance in horizontal jump', unit: 'cm', category: 'Power' },
      { name: 'Sprint 20m', description: 'Time to sprint 20 meters', unit: 'seconds', category: 'Speed' },
      { name: 'Bench Press', description: 'Maximum weight for one repetition', unit: 'kg', category: 'Strength' },
      { name: 'Squat', description: 'Maximum weight for one repetition', unit: 'kg', category: 'Strength' },
      { name: 'Pull-ups', description: 'Maximum consecutive pull-ups', unit: 'reps', category: 'Strength' },
      { name: 'Push-ups', description: 'Maximum consecutive push-ups', unit: 'reps', category: 'Strength' },
      { name: 'Plank Hold', description: 'Maximum time holding plank position', unit: 'seconds', category: 'Endurance' },
      { name: 'Sit-ups', description: 'Maximum sit-ups in 1 minute', unit: 'reps', category: 'Endurance' },
      { name: 'Agility Test', description: 'Time to complete agility course', unit: 'seconds', category: 'Agility' }
    ];

    for (const metric of performanceMetrics) {
      await connection.execute(
        'INSERT IGNORE INTO performance_metrics (name, description, unit, category) VALUES (?, ?, ?, ?)',
        [metric.name, metric.description, metric.unit, metric.category]
      );
    }
    console.log('✅ Performance metrics seeded');

    // Create a sample admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await connection.execute(
      'INSERT IGNORE INTO users (username, email, password_hash, first_name, last_name, experience_level) VALUES (?, ?, ?, ?, ?, ?)',
      ['admin', 'admin@volleyguard.com', hashedPassword, 'Admin', 'User', 'Professional']
    );
    console.log('✅ Sample admin user created (username: admin, password: admin123)');

    console.log('🎉 Database seeding completed successfully!');

  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Database connection closed');
    }
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  seed();
}

module.exports = seed;
