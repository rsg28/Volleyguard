const request = require('supertest');
const app = require('../server');

describe('VolleyGuard Server', () => {
  describe('Health Check', () => {
    it('should return 200 for health check endpoint', async () => {
      const response = await request(app).get('/health');
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'OK');
    });
  });

  describe('API Routes', () => {
    it('should return 404 for non-existent routes', async () => {
      const response = await request(app).get('/api/nonexistent');
      expect(response.status).toBe(404);
    });

    it('should have CORS headers', async () => {
      const response = await request(app).get('/health');
      expect(response.headers).toHaveProperty('access-control-allow-origin');
    });
  });

  describe('Authentication', () => {
    it('should allow access to public routes', async () => {
      const response = await request(app).get('/api/positions');
      expect(response.status).toBe(200);
    });

    it('should require authentication for protected routes', async () => {
      const response = await request(app).get('/api/workouts');
      expect(response.status).toBe(401);
    });
  });
});
