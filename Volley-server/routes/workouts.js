const express = require('express');
const { body, param, query } = require('express-validator');
const WorkoutController = require('../controllers/workoutController');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// All workout routes require authentication
router.use(authMiddleware);

// Validation rules
const generateWorkoutValidation = [
  body('position_id')
    .isInt({ min: 1 })
    .withMessage('Position ID must be a positive integer'),
  body('difficulty')
    .isIn(['Beginner', 'Intermediate', 'Advanced'])
    .withMessage('Difficulty must be Beginner, Intermediate, or Advanced'),
  body('duration')
    .isInt({ min: 15, max: 120 })
    .withMessage('Duration must be between 15 and 120 minutes')
];

const createCustomWorkoutValidation = [
  body('workout_name')
    .isLength({ min: 1, max: 200 })
    .withMessage('Workout name must be between 1 and 200 characters'),
  body('position_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Position ID must be a positive integer'),
  body('difficulty_level')
    .optional()
    .isIn(['Beginner', 'Intermediate', 'Advanced'])
    .withMessage('Difficulty level must be Beginner, Intermediate, or Advanced'),
  body('exercises')
    .isArray({ min: 1 })
    .withMessage('At least one exercise is required'),
  body('exercises.*.exercise_id')
    .isInt({ min: 1 })
    .withMessage('Each exercise must have a valid exercise ID'),
  body('exercises.*.sets')
    .optional()
    .isInt({ min: 1, max: 10 })
    .withMessage('Sets must be between 1 and 10'),
  body('exercises.*.reps')
    .optional()
    .isLength({ min: 1, max: 50 })
    .withMessage('Reps must be between 1 and 50 characters'),
  body('exercises.*.rest_seconds')
    .optional()
    .isInt({ min: 15, max: 300 })
    .withMessage('Rest time must be between 15 and 300 seconds')
];



const workoutIdValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Workout ID must be a positive integer')
];





const queryValidation = [
  query('completed')
    .optional()
    .isIn(['true', 'false'])
    .withMessage('Completed must be true or false'),
  query('workout_type')
    .optional()
    .isIn(['Generated', 'Custom', 'Quick'])
    .withMessage('Workout type must be Generated, Custom, or Quick'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Offset must be a non-negative integer'),
  query('timeframe')
    .optional()
    .isInt({ min: 1, max: 365 })
    .withMessage('Timeframe must be between 1 and 365 days'),
  query('difficulty')
    .optional()
    .isIn(['Beginner', 'Intermediate', 'Advanced'])
    .withMessage('Difficulty must be Beginner, Intermediate, or Advanced'),
  query('category')
    .optional()
    .isIn(['Agility', 'Technique', 'Core', 'Plyometric', 'Power', 'Strength', 'Reaction', 'Cardio'])
    .withMessage('Invalid exercise category'),
  query('muscle_group')
    .optional()
    .isLength({ min: 1, max: 100 })
    .withMessage('Muscle group must be between 1 and 100 characters')
];

// Workout generation and management
router.post('/generate', generateWorkoutValidation, WorkoutController.generateWorkout);
router.post('/custom', createCustomWorkoutValidation, WorkoutController.createCustomWorkout);

// Workout retrieval
router.get('/', queryValidation, WorkoutController.getUserWorkouts);
router.get('/analytics', queryValidation, WorkoutController.getWorkoutAnalytics);
router.get('/:id', workoutIdValidation, WorkoutController.getWorkoutById);

// Workout progress tracking
router.put('/:id', workoutIdValidation, WorkoutController.updateWorkout);
router.put('/:id/complete', workoutIdValidation, WorkoutController.completeWorkout);

// Workout deletion
router.delete('/:id', workoutIdValidation, WorkoutController.deleteWorkout);

// Workout templates and recommendations
router.get('/templates', WorkoutController.getWorkoutTemplates);
router.get('/recommendations', queryValidation, WorkoutController.getWorkoutRecommendations);
router.post('/templates', WorkoutController.saveAsTemplate);

module.exports = router;
