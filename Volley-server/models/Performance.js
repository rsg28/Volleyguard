const db = require('../config/database');

class Performance {
  // Get all performance metrics
  static async getAllMetrics() {
    try {
      const [rows] = await db.promise().execute(`
        SELECT
          id,
          name,
          description,
          unit,
          category,
          is_numeric,
          min_value,
          max_value,
          created_at
        FROM performance_metrics
        ORDER BY category, name
      `);

      return rows;
    } catch (error) {
      throw new Error(`Error fetching performance metrics: ${error.message}`);
    }
  }

  // Get performance metric by ID
  static async getMetricById(id) {
    try {
      const [rows] = await db.promise().execute(`
        SELECT
          id,
          name,
          description,
          unit,
          category,
          is_numeric,
          min_value,
          max_value,
          created_at
        FROM performance_metrics
        WHERE id = ?
      `, [id]);

      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      throw new Error(`Error fetching performance metric: ${error.message}`);
    }
  }

  // Get performance entries for a user
  static async getUserEntries(userId, filters = {}) {
    try {
      const {
        metric_id,
        start_date,
        end_date,
        limit = 20,
        offset = 0
      } = filters;

      let query = `
        SELECT
          pe.id,
          pe.user_id,
          pe.metric_id,
          pe.value,
          pe.notes,
          pe.entry_date,
          pe.created_at,
          pm.name as metric_name,
          pm.unit,
          pm.category
        FROM performance_entries pe
        INNER JOIN performance_metrics pm ON pe.metric_id = pm.id
        WHERE pe.user_id = ?
      `;

      const queryParams = [userId];

      if (metric_id) {
        query += ' AND pe.metric_id = ?';
        queryParams.push(metric_id);
      }

      if (start_date) {
        query += ' AND pe.entry_date >= ?';
        queryParams.push(start_date);
      }

      if (end_date) {
        query += ' AND pe.entry_date <= ?';
        queryParams.push(end_date);
      }

      query += ' ORDER BY pe.entry_date DESC LIMIT ? OFFSET ?';
      queryParams.push(limit, offset);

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
        countParams.push(metric_id);
      }

      if (start_date) {
        countQuery += ' AND pe.entry_date >= ?';
        countParams.push(start_date);
      }

      if (end_date) {
        countQuery += ' AND pe.entry_date <= ?';
        countParams.push(end_date);
      }

      const [countRows] = await db.promise().execute(countQuery, countParams);
      const total = countRows[0].total;

      return {
        entries: rows,
        total,
        pagination: {
          limit,
          offset,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      throw new Error(`Error fetching performance entries: ${error.message}`);
    }
  }

  // Get performance entry by ID
  static async getEntryById(entryId, userId) {
    try {
      const [rows] = await db.promise().execute(`
        SELECT
          pe.id,
          pe.user_id,
          pe.metric_id,
          pe.value,
          pe.notes,
          pe.entry_date,
          pe.created_at,
          pm.name as metric_name,
          pm.unit,
          pm.category
        FROM performance_entries pe
        INNER JOIN performance_metrics pm ON pe.metric_id = pm.id
        WHERE pe.id = ? AND pe.user_id = ?
      `, [entryId, userId]);

      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      throw new Error(`Error fetching performance entry: ${error.message}`);
    }
  }

  // Create new performance entry
  static async createEntry(entryData) {
    try {
      const { user_id, metric_id, value, notes, entry_date } = entryData;

      const [result] = await db.promise().execute(`
        INSERT INTO performance_entries (user_id, metric_id, value, notes, entry_date)
        VALUES (?, ?, ?, ?, ?)
      `, [user_id, metric_id, value, notes, entry_date || new Date()]);

      return this.getEntryById(result.insertId, user_id);
    } catch (error) {
      throw new Error(`Error creating performance entry: ${error.message}`);
    }
  }

  // Update performance entry
  static async updateEntry(entryId, userId, updateData) {
    try {
      const { value, notes, entry_date } = updateData;

      await db.promise().execute(`
        UPDATE performance_entries
        SET value = ?, notes = ?, entry_date = ?, updated_at = NOW()
        WHERE id = ? AND user_id = ?
      `, [value, notes, entry_date, entryId, userId]);

      return this.getEntryById(entryId, userId);
    } catch (error) {
      throw new Error(`Error updating performance entry: ${error.message}`);
    }
  }

  // Delete performance entry
  static async deleteEntry(entryId, userId) {
    try {
      const [result] = await db.promise().execute(`
        DELETE FROM performance_entries
        WHERE id = ? AND user_id = ?
      `, [entryId, userId]);

      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Error deleting performance entry: ${error.message}`);
    }
  }

  // Get performance analytics for a user
  static async getUserAnalytics(userId, filters = {}) {
    try {
      const { start_date, end_date, metric_id } = filters;

      let whereClause = 'WHERE pe.user_id = ?';
      const queryParams = [userId];

      if (start_date) {
        whereClause += ' AND pe.entry_date >= ?';
        queryParams.push(start_date);
      }

      if (end_date) {
        whereClause += ' AND pe.entry_date <= ?';
        queryParams.push(end_date);
      }

      if (metric_id) {
        whereClause += ' AND pe.metric_id = ?';
        queryParams.push(metric_id);
      }

      // Get summary statistics
      const [summaryRows] = await db.promise().execute(`
        SELECT
          pm.id as metric_id,
          pm.name as metric_name,
          pm.unit,
          pm.category,
          COUNT(pe.id) as total_entries,
          MIN(pe.value) as min_value,
          MAX(pe.value) as max_value,
          AVG(pe.value) as avg_value,
          MIN(pe.entry_date) as first_entry,
          MAX(pe.entry_date) as last_entry
        FROM performance_metrics pm
        LEFT JOIN performance_entries pe ON pm.id = pe.metric_id AND pe.user_id = ?
        ${metric_id ? 'WHERE pm.id = ?' : ''}
        GROUP BY pm.id
        ORDER BY pm.category, pm.name
      `, metric_id ? [userId, metric_id] : [userId]);

      // Get trend data (last 30 entries per metric)
      const [trendRows] = await db.promise().execute(`
        SELECT
          pe.metric_id,
          pm.name as metric_name,
          pe.value,
          pe.entry_date
        FROM performance_entries pe
        INNER JOIN performance_metrics pm ON pe.metric_id = pm.id
        WHERE pe.user_id = ?
        ${start_date ? 'AND pe.entry_date >= ?' : ''}
        ${end_date ? 'AND pe.entry_date <= ?' : ''}
        ${metric_id ? 'AND pe.metric_id = ?' : ''}
        ORDER BY pe.metric_id, pe.entry_date DESC
      `, [
        userId,
        ...(start_date ? [start_date] : []),
        ...(end_date ? [end_date] : []),
        ...(metric_id ? [metric_id] : [])
      ]);

      // Group trend data by metric
      const trendsByMetric = {};
      trendRows.forEach(row => {
        if (!trendsByMetric[row.metric_id]) {
          trendsByMetric[row.metric_id] = [];
        }
        trendsByMetric[row.metric_id].push({
          value: row.value,
          entry_date: row.entry_date
        });
      });

      // Limit to last 30 entries per metric
      Object.keys(trendsByMetric).forEach(metricId => {
        trendsByMetric[metricId] = trendsByMetric[metricId].slice(0, 30);
      });

      return {
        summary: summaryRows,
        trends: trendsByMetric,
        date_range: {
          start: start_date,
          end: end_date
        }
      };
    } catch (error) {
      throw new Error(`Error fetching performance analytics: ${error.message}`);
    }
  }

  // Get performance comparison between two dates
  static async getComparison(userId, metricId, date1, date2) {
    try {
      const [rows] = await db.promise().execute(`
        SELECT
          pe.value,
          pe.entry_date,
          pe.notes
        FROM performance_entries pe
        WHERE pe.user_id = ? AND pe.metric_id = ?
        AND pe.entry_date IN (?, ?)
        ORDER BY pe.entry_date
      `, [userId, metricId, date1, date2]);

      if (rows.length < 2) {
        throw new Error('Not enough data for comparison');
      }

      const value1 = rows[0].value;
      const value2 = rows[1].value;
      const change = value2 - value1;
      const percentChange = ((change / value1) * 100).toFixed(2);

      return {
        date1: {
          date: rows[0].entry_date,
          value: value1,
          notes: rows[0].notes
        },
        date2: {
          date: rows[1].entry_date,
          value: value2,
          notes: rows[1].notes
        },
        comparison: {
          absolute_change: change,
          percent_change: percentChange,
          improved: change > 0
        }
      };
    } catch (error) {
      throw new Error(`Error getting performance comparison: ${error.message}`);
    }
  }

  // Get personal bests for a user
  static async getPersonalBests(userId, metricId = null) {
    try {
      let query = `
        SELECT
          pm.id as metric_id,
          pm.name as metric_name,
          pm.unit,
          pm.category,
          pe.value as best_value,
          pe.entry_date as best_date,
          pe.notes
        FROM performance_metrics pm
        LEFT JOIN performance_entries pe ON pm.id = pe.metric_id
        WHERE pe.user_id = ?
        AND pe.value = (
          SELECT MAX(value) 
          FROM performance_entries 
          WHERE metric_id = pm.id AND user_id = ?
        )
      `;

      const queryParams = [userId, userId];

      if (metricId) {
        query += ' AND pm.id = ?';
        queryParams.push(metricId);
      }

      query += ' ORDER BY pm.category, pm.name';

      const [rows] = await db.promise().execute(query, queryParams);

      return rows;
    } catch (error) {
      throw new Error(`Error fetching personal bests: ${error.message}`);
    }
  }

  // Get performance goals progress
  static async getGoalsProgress(userId) {
    try {
      // This would require a goals table - for now return empty
      // In a full implementation, you'd track goals and progress
      return {
        goals: [],
        progress: []
      };
    } catch (error) {
      throw new Error(`Error fetching goals progress: ${error.message}`);
    }
  }
}

module.exports = Performance;
