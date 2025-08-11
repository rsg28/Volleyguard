const express = require('express');
const { body, param, query } = require('express-validator');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// All performance routes require authentication
router.use(authMiddleware);

// Validation rules
const performanceEntryValidation = [
  body('metric_id').isInt({ min: 1 }).withMessage('Metric ID must be a positive integer'),
  body('value').isFloat({ min: 0 }).withMessage('Value must be a positive number'),
  body('unit').isLength({ min: 1, max: 20 }).withMessage('Unit must be between 1 and 20 characters'),
  body('notes').optional().isLength({ max: 500 }).withMessage('Notes must be less than 500 characters'),
  body('date').optional().isISO8601().withMessage('Date must be a valid ISO date')
];

const performanceIdValidation = [
  param('id').isInt({ min: 1 }).withMessage('Performance entry ID must be a positive integer')
];

const queryValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('metric_id').optional().isInt({ min: 1 }).withMessage('Metric ID must be a positive integer'),
  query('start_date').optional().isISO8601().withMessage('Start date must be a valid ISO date'),
  query('end_date').optional().isISO8601().withMessage('End date must be a valid ISO date'),
  query('sort_by').optional().isIn(['date', 'value', 'metric_name']).withMessage('Invalid sort field'),
  query('sort_order').optional().isIn(['asc', 'desc']).withMessage('Sort order must be asc or desc')
];

// Get all performance metrics (available metrics)
router.get('/metrics', async (req, res) => {
  try {
    const [rows] = await db.promise().execute(`
      SELECT 
        id,
        name,
        description,
        unit,
        category,
        target_ranges,
        created_at
      FROM performance_metrics
      ORDER BY category, name
    `);
    
    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching performance metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch performance metrics'
    });
  }
});

// Get performance metric by ID
router.get('/metrics/:id', [
  param('id').isInt({ min: 1 }).withMessage('Metric ID must be a positive integer')
], async (req, res) => {
  try {
    const metricId = parseInt(req.params.id);
    
    const [rows] = await db.promise().execute(`
      SELECT 
        id,
        name,
        description,
        unit,
        category,
        target_ranges,
        created_at,
        updated_at
      FROM performance_metrics
      WHERE id = ?
    `, [metricId]);
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Performance metric not found'
      });
    }
    
    res.json({
      success: true,
      data: rows[0]
    });
  } catch (error) {
    console.error('Error fetching performance metric:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch performance metric'
    });
  }
});

// Get user's performance entries
router.get('/', queryValidation, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { 
      page = 1, 
      limit = 20, 
      metric_id, 
      start_date, 
      end_date,
      sort_by = 'date',
      sort_order = 'desc'
    } = req.query;
    
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT 
        pe.id,
        pe.metric_id,
        pe.value,
        pe.unit,
        pe.notes,
        pe.date,
        pe.created_at,
        pm.name as metric_name,
        pm.description as metric_description,
        pm.category as metric_category
      FROM performance_entries pe
      INNER JOIN performance_metrics pm ON pe.metric_id = pm.id
      WHERE pe.user_id = ?
    `;
    
    const queryParams = [userId];
    
    if (metric_id) {
      query += ' AND pe.metric_id = ?';
      queryParams.push(parseInt(metric_id));
    }
    
    if (start_date) {
      query += ' AND pe.date >= ?';
      queryParams.push(start_date);
    }
    
    if (end_date) {
      query += ' AND pe.date <= ?';
      queryParams.push(end_date);
    }
    
    // Add sorting
    const sortField = sort_by === 'metric_name' ? 'pm.name' : 
                     sort_by === 'value' ? 'pe.value' : 'pe.date';
    query += ` ORDER BY ${sortField} ${sort_order.toUpperCase()}`;
    
    query += ' LIMIT ? OFFSET ?';
    queryParams.push(parseInt(limit), offset);
    
    const [rows] = await db.promise().execute(query, queryParams);
    
    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM performance_entries pe
      WHERE pe.user_id = ?
    `;
    
    const countParams = [userId];
    
    if (metric_id) {
      countQuery += ' AND pe.metric_id = ?';
      countParams.push(parseInt(metric_id));
    }
    
    if (start_date) {
      countQuery += ' AND pe.date >= ?';
      countParams.push(start_date);
    }
    
    if (end_date) {
      countQuery += ' AND pe.date <= ?';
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
    console.error('Error fetching performance entries:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch performance entries'
    });
  }
});

// Create new performance entry
router.post('/', performanceEntryValidation, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { metric_id, value, unit, notes, date } = req.body;
    
    // Check if metric exists
    const [metricRows] = await db.promise().execute(
      'SELECT id, name FROM performance_metrics WHERE id = ?',
      [metric_id]
    );
    
    if (metricRows.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid performance metric'
      });
    }
    
    // Insert performance entry
    const [result] = await db.promise().execute(`
      INSERT INTO performance_entries (user_id, metric_id, value, unit, notes, date)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [userId, metric_id, value, unit, notes || null, date || new Date().toISOString().split('T')[0]]);
    
    // Get the created entry
    const [entryRows] = await db.promise().execute(`
      SELECT 
        pe.id,
        pe.metric_id,
        pe.value,
        pe.unit,
        pe.notes,
        pe.date,
        pe.created_at,
        pm.name as metric_name,
        pm.description as metric_description,
        pm.category as metric_category
      FROM performance_entries pe
      INNER JOIN performance_metrics pm ON pe.metric_id = pm.id
      WHERE pe.id = ?
    `, [result.insertId]);
    
    res.status(201).json({
      success: true,
      message: 'Performance entry created successfully',
      data: entryRows[0]
    });
  } catch (error) {
    console.error('Error creating performance entry:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create performance entry'
    });
  }
});

// Update performance entry
router.put('/:id', performanceIdValidation, performanceEntryValidation, async (req, res) => {
  try {
    const entryId = parseInt(req.params.id);
    const userId = req.user.userId;
    const { metric_id, value, unit, notes, date } = req.body;
    
    // Check if entry exists and belongs to user
    const [entryRows] = await db.promise().execute(`
      SELECT id FROM performance_entries WHERE id = ? AND user_id = ?
    `, [entryId, userId]);
    
    if (entryRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Performance entry not found or access denied'
      });
    }
    
    // Check if metric exists
    const [metricRows] = await db.promise().execute(
      'SELECT id, name FROM performance_metrics WHERE id = ?',
      [metric_id]
    );
    
    if (metricRows.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid performance metric'
      });
    }
    
    // Update entry
    await db.promise().execute(`
      UPDATE performance_entries 
      SET metric_id = ?, value = ?, unit = ?, notes = ?, date = ?, updated_at = NOW()
      WHERE id = ?
    `, [metric_id, value, unit, notes || null, date || new Date().toISOString().split('T')[0], entryId]);
    
    // Get the updated entry
    const [updatedRows] = await db.promise().execute(`
      SELECT 
        pe.id,
        pe.metric_id,
        pe.value,
        pe.unit,
        pe.notes,
        pe.date,
        pe.created_at,
        pe.updated_at,
        pm.name as metric_name,
        pm.description as metric_description,
        pm.category as metric_category
      FROM performance_entries pe
      INNER JOIN performance_metrics pm ON pe.metric_id = pm.id
      WHERE pe.id = ?
    `, [entryId]);
    
    res.json({
      success: true,
      message: 'Performance entry updated successfully',
      data: updatedRows[0]
    });
  } catch (error) {
    console.error('Error updating performance entry:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update performance entry'
    });
  }
});

// Delete performance entry
router.delete('/:id', performanceIdValidation, async (req, res) => {
  try {
    const entryId = parseInt(req.params.id);
    const userId = req.user.userId;
    
    // Check if entry exists and belongs to user
    const [entryRows] = await db.promise().execute(`
      SELECT id FROM performance_entries WHERE id = ? AND user_id = ?
    `, [entryId, userId]);
    
    if (entryRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Performance entry not found or access denied'
      });
    }
    
    // Delete entry
    await db.promise().execute(
      'DELETE FROM performance_entries WHERE id = ?',
      [entryId]
    );
    
    res.json({
      success: true,
      message: 'Performance entry deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting performance entry:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete performance entry'
    });
  }
});

// Get performance analytics/summary
router.get('/analytics', queryValidation, async (req, res) => {
  try {
      const userId = req.user.userId;
    const { start_date, end_date, metric_id } = req.query;
    
    let whereClause = 'WHERE pe.user_id = ?';
    const queryParams = [userId];
    
    if (start_date) {
      whereClause += ' AND pe.date >= ?';
      queryParams.push(start_date);
    }
    
    if (end_date) {
      whereClause += ' AND pe.date <= ?';
      queryParams.push(end_date);
    }
    
    if (metric_id) {
      whereClause += ' AND pe.metric_id = ?';
      queryParams.push(parseInt(metric_id));
    }
    
    // Get performance summary by metric
    const [summaryRows] = await db.promise().execute(`
      SELECT 
        pm.id as metric_id,
        pm.name as metric_name,
        pm.unit as metric_unit,
        pm.category as metric_category,
        COUNT(pe.id) as entry_count,
        MIN(pe.value) as min_value,
        MAX(pe.value) as max_value,
        AVG(pe.value) as avg_value,
        MIN(pe.date) as first_entry,
        MAX(pe.date) as last_entry
      FROM performance_metrics pm
      LEFT JOIN performance_entries pe ON pm.id = pe.metric_id AND pe.user_id = ?
      ${metric_id ? 'WHERE pm.id = ?' : ''}
      GROUP BY pm.id
      ORDER BY pm.category, pm.name
    `, metric_id ? [userId, parseInt(metric_id)] : [userId]);
    
    // Get trend data (last 30 days if no date range specified)
    const trendStartDate = start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const trendEndDate = end_date || new Date().toISOString().split('T')[0];
    
    const [trendRows] = await db.promise().execute(`
      SELECT 
        pe.metric_id,
        pm.name as metric_name,
        pe.date,
        pe.value,
        pe.unit
      FROM performance_entries pe
      INNER JOIN performance_metrics pm ON pe.metric_id = pm.id
      WHERE pe.user_id = ? AND pe.date BETWEEN ? AND ?
      ORDER BY pe.metric_id, pe.date
    `, [userId, trendStartDate, trendEndDate]);
    
    res.json({
      success: true,
      data: {
        summary: summaryRows,
        trends: trendRows,
        date_range: {
          start: trendStartDate,
          end: trendEndDate
        }
      }
    });
  } catch (error) {
    console.error('Error fetching performance analytics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch performance analytics'
    });
  }
});

module.exports = router;
