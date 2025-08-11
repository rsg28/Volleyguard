const express = require('express');
const { body, param, query } = require('express-validator');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// All injury routes require authentication
router.use(authMiddleware);

// Validation rules
const injuryAssessmentValidation = [
  body('injury_type').isIn(['acute', 'chronic', 'overuse', 'trauma']).withMessage('Invalid injury type'),
  body('severity').isIn(['mild', 'moderate', 'severe']).withMessage('Invalid severity level'),
  body('body_part').isLength({ min: 1, max: 100 }).withMessage('Body part must be between 1 and 100 characters'),
  body('description').isLength({ min: 10, max: 1000 }).withMessage('Description must be between 10 and 1000 characters'),
  body('symptoms').isLength({ min: 1, max: 500 }).withMessage('Symptoms must be between 1 and 500 characters'),
  body('date_occurred').isISO8601().withMessage('Date occurred must be a valid ISO date'),
  body('estimated_recovery_time').optional().isInt({ min: 1, max: 365 }).withMessage('Recovery time must be between 1 and 365 days'),
  body('treatment_plan').optional().isLength({ max: 1000 }).withMessage('Treatment plan must be less than 1000 characters'),
  body('restrictions').optional().isLength({ max: 500 }).withMessage('Restrictions must be less than 500 characters')
];

const injuryIdValidation = [
  param('id').isInt({ min: 1 }).withMessage('Injury ID must be a positive integer')
];

const queryValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('status').optional().isIn(['active', 'recovered', 'monitoring']).withMessage('Invalid status'),
  query('injury_type').optional().isIn(['acute', 'chronic', 'overuse', 'trauma']).withMessage('Invalid injury type'),
  query('severity').optional().isIn(['mild', 'moderate', 'severe']).withMessage('Invalid severity level'),
  query('start_date').optional().isISO8601().withMessage('Start date must be a valid ISO date'),
  query('end_date').optional().isISO8601().withMessage('End date must be a valid ISO date')
];

// Get all injury assessments for the authenticated user
router.get('/', queryValidation, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { 
      page = 1, 
      limit = 20, 
      status, 
      injury_type, 
      severity,
      start_date,
      end_date
    } = req.query;
    
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT 
        ia.id,
        ia.injury_type,
        ia.severity,
        ia.body_part,
        ia.description,
        ia.symptoms,
        ia.date_occurred,
        ia.estimated_recovery_time,
        ia.treatment_plan,
        ia.restrictions,
        ia.status,
        ia.recovery_date,
        ia.created_at,
        ia.updated_at
      FROM injury_assessments ia
      WHERE ia.user_id = ?
    `;
    
    const queryParams = [userId];
    
    if (status) {
      query += ' AND ia.status = ?';
      queryParams.push(status);
    }
    
    if (injury_type) {
      query += ' AND ia.injury_type = ?';
      queryParams.push(injury_type);
    }
    
    if (severity) {
      query += ' AND ia.severity = ?';
      queryParams.push(severity);
    }
    
    if (start_date) {
      query += ' AND ia.date_occurred >= ?';
      queryParams.push(start_date);
    }
    
    if (end_date) {
      query += ' AND ia.date_occurred <= ?';
      queryParams.push(end_date);
    }
    
    query += ' ORDER BY ia.date_occurred DESC LIMIT ? OFFSET ?';
    queryParams.push(parseInt(limit), offset);
    
    const [rows] = await db.promise().execute(query, queryParams);
    
    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM injury_assessments ia WHERE ia.user_id = ?';
    const countParams = [userId];
    
    if (status) {
      countQuery += ' AND ia.status = ?';
      countParams.push(status);
    }
    
    if (injury_type) {
      countQuery += ' AND ia.injury_type = ?';
      countParams.push(injury_type);
    }
    
    if (severity) {
      countQuery += ' AND ia.severity = ?';
      countParams.push(severity);
    }
    
    if (start_date) {
      countQuery += ' AND ia.date_occurred >= ?';
      countParams.push(start_date);
    }
    
    if (end_date) {
      countQuery += ' AND ia.date_occurred <= ?';
      countParams.push(end_date);
    }
    
    const [countRows] = await db.promise().execute(countQuery, countParams);
    const total = countRows[0].total;
    
    res.json({
      success: true,
      data: rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching injury assessments:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch injury assessments'
    });
  }
});

// Get injury assessment by ID
router.get('/:id', injuryIdValidation, async (req, res) => {
  try {
    const injuryId = parseInt(req.params.id);
    const userId = req.user.userId;
    
    const [rows] = await db.promise().execute(`
      SELECT 
        ia.id,
        ia.injury_type,
        ia.severity,
        ia.body_part,
        ia.description,
        ia.symptoms,
        ia.date_occurred,
        ia.estimated_recovery_time,
        ia.treatment_plan,
        ia.restrictions,
        ia.status,
        ia.recovery_date,
        ia.created_at,
        ia.updated_at
      FROM injury_assessments ia
      WHERE ia.id = ? AND ia.user_id = ?
    `, [injuryId, userId]);
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Injury assessment not found or access denied'
      });
    }
    
    res.json({
      success: true,
      data: rows[0]
    });
  } catch (error) {
    console.error('Error fetching injury assessment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch injury assessment'
    });
  }
});

// Create new injury assessment
router.post('/', injuryAssessmentValidation, async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      injury_type,
      severity,
      body_part,
      description,
      symptoms,
      date_occurred,
      estimated_recovery_time,
      treatment_plan,
      restrictions
    } = req.body;
    
    // Insert injury assessment
    const [result] = await db.promise().execute(`
      INSERT INTO injury_assessments (
        user_id, injury_type, severity, body_part, description, symptoms,
        date_occurred, estimated_recovery_time, treatment_plan, restrictions, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
    `, [
      userId, injury_type, severity, body_part, description, symptoms,
      date_occurred, estimated_recovery_time || null, treatment_plan || null, restrictions || null
    ]);
    
    // Get the created assessment
    const [assessmentRows] = await db.promise().execute(`
      SELECT 
        id, injury_type, severity, body_part, description, symptoms,
        date_occurred, estimated_recovery_time, treatment_plan, restrictions,
        status, created_at
      FROM injury_assessments
      WHERE id = ?
    `, [result.insertId]);
    
    res.status(201).json({
      success: true,
      message: 'Injury assessment created successfully',
      data: assessmentRows[0]
    });
  } catch (error) {
    console.error('Error creating injury assessment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create injury assessment'
    });
  }
});

// Update injury assessment
router.put('/:id', injuryIdValidation, injuryAssessmentValidation, async (req, res) => {
  try {
    const injuryId = parseInt(req.params.id);
    const userId = req.user.userId;
    const {
      injury_type,
      severity,
      body_part,
      description,
      symptoms,
      date_occurred,
      estimated_recovery_time,
      treatment_plan,
      restrictions
    } = req.body;
    
    // Check if assessment exists and belongs to user
    const [existingRows] = await db.promise().execute(`
      SELECT id FROM injury_assessments WHERE id = ? AND user_id = ?
    `, [injuryId, userId]);
    
    if (existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Injury assessment not found or access denied'
      });
    }
    
    // Update assessment
    await db.promise().execute(`
      UPDATE injury_assessments 
      SET 
        injury_type = ?, severity = ?, body_part = ?, description = ?, symptoms = ?,
        date_occurred = ?, estimated_recovery_time = ?, treatment_plan = ?, restrictions = ?,
        updated_at = NOW()
      WHERE id = ?
    `, [
      injury_type, severity, body_part, description, symptoms,
      date_occurred, estimated_recovery_time || null, treatment_plan || null, restrictions || null,
      injuryId
    ]);
    
    // Get the updated assessment
    const [updatedRows] = await db.promise().execute(`
      SELECT 
        id, injury_type, severity, body_part, description, symptoms,
        date_occurred, estimated_recovery_time, treatment_plan, restrictions,
        status, created_at, updated_at
      FROM injury_assessments
      WHERE id = ?
    `, [injuryId]);
    
    res.json({
      success: true,
      message: 'Injury assessment updated successfully',
      data: updatedRows[0]
    });
  } catch (error) {
    console.error('Error updating injury assessment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update injury assessment'
    });
  }
});

// Update injury status
router.patch('/:id/status', [
  injuryIdValidation,
  body('status').isIn(['active', 'recovered', 'monitoring']).withMessage('Invalid status'),
  body('recovery_date').optional().isISO8601().withMessage('Recovery date must be a valid ISO date'),
  body('notes').optional().isLength({ max: 500 }).withMessage('Notes must be less than 500 characters')
], async (req, res) => {
  try {
    const injuryId = parseInt(req.params.id);
    const userId = req.user.userId;
    const { status, recovery_date, notes } = req.body;
    
    // Check if assessment exists and belongs to user
    const [existingRows] = await db.promise().execute(`
      SELECT id FROM injury_assessments WHERE id = ? AND user_id = ?
    `, [injuryId, userId]);
    
    if (existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Injury assessment not found or access denied'
      });
    }
    
    // Update status
    await db.promise().execute(`
      UPDATE injury_assessments 
      SET 
        status = ?, 
        recovery_date = ?, 
        updated_at = NOW()
      WHERE id = ?
    `, [status, recovery_date || null, injuryId]);
    
    // Get the updated assessment
    const [updatedRows] = await db.promise().execute(`
      SELECT 
        id, injury_type, severity, body_part, description, symptoms,
        date_occurred, estimated_recovery_time, treatment_plan, restrictions,
        status, recovery_date, created_at, updated_at
      FROM injury_assessments
      WHERE id = ?
    `, [injuryId]);
    
    res.json({
      success: true,
      message: 'Injury status updated successfully',
      data: updatedRows[0]
    });
  } catch (error) {
    console.error('Error updating injury status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update injury status'
    });
  }
});

// Delete injury assessment
router.delete('/:id', injuryIdValidation, async (req, res) => {
  try {
    const injuryId = parseInt(req.params.id);
    const userId = req.user.userId;
    
    // Check if assessment exists and belongs to user
    const [existingRows] = await db.promise().execute(`
      SELECT id FROM injury_assessments WHERE id = ? AND user_id = ?
    `, [injuryId, userId]);
    
    if (existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Injury assessment not found or access denied'
      });
    }
    
    // Delete assessment
    await db.promise().execute(
      'DELETE FROM injury_assessments WHERE id = ?',
      [injuryId]
    );
    
    res.json({
      success: true,
      message: 'Injury assessment deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting injury assessment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete injury assessment'
    });
  }
});

// Get injury statistics and analytics
router.get('/analytics/summary', queryValidation, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { start_date, end_date } = req.query;
    
    let whereClause = 'WHERE ia.user_id = ?';
    const queryParams = [userId];
    
    if (start_date) {
      whereClause += ' AND ia.date_occurred >= ?';
      queryParams.push(start_date);
    }
    
    if (end_date) {
      whereClause += ' AND ia.date_occurred <= ?';
      queryParams.push(end_date);
    }
    
    // Get injury summary statistics
    const [summaryRows] = await db.promise().execute(`
      SELECT 
        COUNT(*) as total_injuries,
        COUNT(CASE WHEN ia.status = 'active' THEN 1 END) as active_injuries,
        COUNT(CASE WHEN ia.status = 'recovered' THEN 1 END) as recovered_injuries,
        COUNT(CASE WHEN ia.status = 'monitoring' THEN 1 END) as monitoring_injuries,
        COUNT(CASE WHEN ia.severity = 'mild' THEN 1 END) as mild_injuries,
        COUNT(CASE WHEN ia.severity = 'moderate' THEN 1 END) as moderate_injuries,
        COUNT(CASE WHEN ia.severity = 'severe' THEN 1 END) as severe_injuries,
        COUNT(CASE WHEN ia.injury_type = 'acute' THEN 1 END) as acute_injuries,
        COUNT(CASE WHEN ia.injury_type = 'chronic' THEN 1 END) as chronic_injuries,
        COUNT(CASE WHEN ia.injury_type = 'overuse' THEN 1 END) as overuse_injuries,
        COUNT(CASE WHEN ia.injury_type = 'trauma' THEN 1 END) as trauma_injuries,
        AVG(ia.estimated_recovery_time) as avg_recovery_time,
        MIN(ia.date_occurred) as first_injury,
        MAX(ia.date_occurred) as last_injury
      FROM injury_assessments ia
      ${whereClause}
    `, queryParams);
    
    // Get body part distribution
    const [bodyPartRows] = await db.promise().execute(`
      SELECT 
        ia.body_part,
        COUNT(*) as injury_count,
        AVG(ia.estimated_recovery_time) as avg_recovery_time
      FROM injury_assessments ia
      ${whereClause}
      GROUP BY ia.body_part
      ORDER BY injury_count DESC
    `, queryParams);
    
    // Get monthly injury trend (last 12 months)
    const trendStartDate = start_date || new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const trendEndDate = end_date || new Date().toISOString().split('T')[0];
    
    const [trendRows] = await db.promise().execute(`
      SELECT 
        DATE_FORMAT(ia.date_occurred, '%Y-%m') as month,
        COUNT(*) as injury_count
      FROM injury_assessments ia
      WHERE ia.user_id = ? AND ia.date_occurred BETWEEN ? AND ?
      GROUP BY DATE_FORMAT(ia.date_occurred, '%Y-%m')
      ORDER BY month
    `, [userId, trendStartDate, trendEndDate]);
    
    const summary = summaryRows[0];
    
    res.json({
      success: true,
      data: {
        summary: {
          total_injuries: summary.total_injuries || 0,
          active_injuries: summary.active_injuries || 0,
          recovered_injuries: summary.recovered_injuries || 0,
          monitoring_injuries: summary.monitoring_injuries || 0,
          severity_breakdown: {
            mild: summary.mild_injuries || 0,
            moderate: summary.moderate_injuries || 0,
            severe: summary.severe_injuries || 0
          },
          type_breakdown: {
            acute: summary.acute_injuries || 0,
            chronic: summary.chronic_injuries || 0,
            overuse: summary.overuse_injuries || 0,
            trauma: summary.trauma_injuries || 0
          },
          avg_recovery_time: summary.avg_recovery_time || 0,
          first_injury: summary.first_injury,
          last_injury: summary.last_injury
        },
        body_part_distribution: bodyPartRows,
        monthly_trends: trendRows,
        date_range: {
          start: trendStartDate,
          end: trendEndDate
        }
      }
    });
  } catch (error) {
    console.error('Error fetching injury analytics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch injury analytics'
    });
  }
});

module.exports = router;
