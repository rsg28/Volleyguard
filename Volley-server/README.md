# VolleyGuard Server

Backend server for the VolleyGuard volleyball training application, built with Node.js, Express, and MySQL.

## Features

- **User Management**: Registration, authentication, profile management
- **Workout Generation**: AI-powered workout creation based on position, difficulty, and goals
- **Exercise Database**: Comprehensive exercise library with muscle group targeting
- **Performance Tracking**: Monitor progress across various fitness metrics
- **Injury Assessment**: Track and manage injury status and recovery
- **Position-Specific Training**: Tailored workouts for different volleyball positions
- **RESTful API**: Clean, documented API endpoints

## Tech Stack

- **Runtime**: Node.js 16+
- **Framework**: Express.js
- **Database**: MySQL 8.0+
- **Authentication**: JWT + bcrypt
- **Validation**: express-validator
- **Security**: Helmet, CORS, rate limiting

## Prerequisites

- Node.js 16.0.0 or higher
- MySQL 8.0 or higher
- npm or yarn package manager

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Volley-server
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your database credentials:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=volleyguard_db
   DB_PORT=3306
   JWT_SECRET=your_jwt_secret_key
   PORT=3000
   NODE_ENV=development
   ```

4. **Database Setup**
   ```bash
   # Create database and tables
   npm run migrate
   
   # Populate with initial data
   npm run seed
   ```

5. **Start the server**
   ```bash
   # Development mode with auto-reload
   npm run dev
   
   # Production mode
   npm start
   ```

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/change-password` - Change password

### Workouts
- `POST /api/workouts/generate` - Generate AI workout
- `POST /api/workouts/custom` - Create custom workout
- `GET /api/workouts` - Get user workouts
- `GET /api/workouts/:id` - Get specific workout
- `PUT /api/workouts/:id/complete` - Complete workout
- `DELETE /api/workouts/:id` - Delete workout

### Exercises
- `GET /api/exercises` - Get all exercises
- `GET /api/exercises/:id` - Get exercise by ID
- `GET /api/exercises/category/:category` - Get exercises by category
- `GET /api/exercises/difficulty/:difficulty` - Get exercises by difficulty

### Positions
- `GET /api/positions` - Get all positions
- `GET /api/positions/:id` - Get position by ID
- `GET /api/positions/:id/exercises` - Get position exercises

### Muscle Groups
- `GET /api/muscles` - Get all muscle groups
- `GET /api/muscles/:id` - Get muscle group by ID
- `GET /api/muscles/:id/exercises` - Get exercises for muscle group

### Performance
- `GET /api/performance/metrics` - Get performance metrics
- `GET /api/performance` - Get user performance entries
- `POST /api/performance` - Create performance entry
- `PUT /api/performance/:id` - Update performance entry
- `GET /api/performance/analytics` - Get performance analytics

### Injuries
- `GET /api/injuries` - Get user injury assessments
- `POST /api/injuries` - Create injury assessment
- `PUT /api/injuries/:id` - Update injury assessment
- `PATCH /api/injuries/:id/status` - Update injury status
- `GET /api/injuries/analytics/summary` - Get injury analytics

## Database Schema

The application uses a relational database with the following main tables:

- **users** - User accounts and profiles
- **positions** - Volleyball positions
- **muscle_groups** - Muscle groups and body regions
- **exercises** - Exercise library
- **exercise_muscles** - Exercise-muscle group relationships
- **workout_sessions** - Workout plans and sessions
- **workout_exercises** - Exercises within workouts
- **performance_metrics** - Available performance measurements
- **performance_entries** - User performance records
- **injury_assessments** - Injury tracking and management
- **user_preferences** - User workout preferences

## Development

### Project Structure
```
Volley-server/
├── config/          # Database and app configuration
├── controllers/     # Request handlers (MVC)
├── middleware/      # Custom middleware functions
├── models/          # Data access layer (MVC)
├── routes/          # API route definitions
├── scripts/         # Database migration and seeding
├── server.js        # Main application entry point
├── package.json     # Dependencies and scripts
└── README.md        # This file
```

### Available Scripts
- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm test` - Run test suite
- `npm run lint` - Run ESLint
- `npm run migrate` - Run database migrations
- `npm run seed` - Seed database with initial data

### Code Style
- Follow ESLint configuration
- Use async/await for asynchronous operations
- Implement proper error handling
- Add input validation for all endpoints
- Use meaningful variable and function names

## Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run specific test file
npm test -- --testNamePattern="User Model"
```

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Input validation and sanitization
- CORS protection
- Rate limiting
- Helmet security headers
- SQL injection prevention

## Error Handling

The API uses standard HTTP status codes and returns consistent error responses:

```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For questions or issues, please create an issue in the repository or contact the development team.

## Changelog

### v1.0.0
- Initial release
- Complete MVC architecture
- User authentication system
- Workout generation engine
- Exercise and muscle group management
- Performance tracking
- Injury assessment system
- Comprehensive API endpoints
