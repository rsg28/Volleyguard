const Performance = require('../models/Performance');
const { validationResult } = require('express-validator');

class PerformanceController {
  // Get all performance metrics
  static async getAllMetrics(req, res) {
    try {
      const metrics = await Performance.getAllMetrics();
      
      res.json({
        success: true,
        data: metrics
      });
    } catch (error) {
      console.error('Error fetching performance metrics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch performance metrics'
      });
    }
  }

  // Get performance metric by ID
  static async getMetricById(req, res) {
    try {
      const metricId = parseInt(req.params.id);
      
      const metric = await Performance.getMetricById(metricId);
      
      if (!metric) {
        return res.status(404).json({
          success: false,
          error: 'Performance metric not found'
        });
      }

      res.json({
        success: true,
        data: metric
      });
    } catch (error) {
      console.error('Error fetching performance metric:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch performance metric'
      });
    }
  }

  // Get user's performance entries
  static async getUserEntries(req, res) {
    try {
      const userId = req.user.userId;
      const {
        page = 1,
        limit = 20,
        metric_id,
        start_date,
        end_date
      } = req.query;

      const offset = (page - 1) * limit;
      
      const filters = {
        metric_id: metric_id ? parseInt(metric_id) : undefined,
        start_date,
        end_date,
        limit: parseInt(limit),
        offset
      };

      const result = await Performance.getUserEntries(userId, filters);
      
      res.json({
        success: true,
        data: result.entries,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: result.pagination.pages
        }
      });
    } catch (error) {
      console.error('Error fetching performance entries:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch performance entries'
      });
    }
  }

  // Get performance entry by ID
  static async getEntryById(req, res) {
    try {
      const entryId = parseInt(req.params.id);
      const userId = req.user.userId;
      
      const entry = await Performance.getEntryById(entryId, userId);
      
      if (!entry) {
        return res.status(404).json({
          success: false,
          error: 'Performance entry not found or access denied'
        });
      }

      res.json({
        success: true,
        data: entry
      });
    } catch (error) {
      console.error('Error fetching performance entry:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch performance entry'
      });
    }
  }

  // Create new performance entry
  static async createEntry(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const userId = req.user.userId;
      const entryData = {
        ...req.body,
        user_id: userId
      };

      const newEntry = await Performance.createEntry(entryData);
      
      res.status(201).json({
        success: true,
        message: 'Performance entry created successfully',
        data: newEntry
      });
    } catch (error) {
      console.error('Error creating performance entry:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create performance entry'
      });
    }
  }

  // Update performance entry
  static async updateEntry(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const entryId = parseInt(req.params.id);
      const userId = req.user.userId;
      const updateData = req.body;

      const updatedEntry = await Performance.updateEntry(entryId, userId, updateData);
      
      if (!updatedEntry) {
        return res.status(404).json({
          success: false,
          error: 'Performance entry not found or access denied'
        });
      }

      res.json({
        success: true,
        message: 'Performance entry updated successfully',
        data: updatedEntry
      });
    } catch (error) {
      console.error('Error updating performance entry:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update performance entry'
      });
    }
  }

  // Delete performance entry
  static async deleteEntry(req, res) {
    try {
      const entryId = parseInt(req.params.id);
      const userId = req.user.userId;

      const deleted = await Performance.deleteEntry(entryId, userId);
      
      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: 'Performance entry not found or access denied'
        });
      }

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
  }

  // Get user's performance analytics
  static async getUserAnalytics(req, res) {
    try {
      const userId = req.user.userId;
      const { start_date, end_date, metric_id } = req.query;
      
      const filters = {
        start_date,
        end_date,
        metric_id: metric_id ? parseInt(metric_id) : undefined
      };

      const analytics = await Performance.getUserAnalytics(userId, filters);
      
      res.json({
        success: true,
        data: analytics
      });
    } catch (error) {
      console.error('Error fetching performance analytics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch performance analytics'
      });
    }
  }

  // Get performance comparison between two dates
  static async getComparison(req, res) {
    try {
      const userId = req.user.userId;
      const metricId = parseInt(req.params.metricId);
      const { date1, date2 } = req.query;

      if (!date1 || !date2) {
        return res.status(400).json({
          success: false,
          error: 'Both date1 and date2 are required'
        });
      }

      const comparison = await Performance.getComparison(userId, metricId, date1, date2);
      
      res.json({
        success: true,
        data: comparison
      });
    } catch (error) {
      console.error('Error getting performance comparison:', error);
      
      if (error.message.includes('Not enough data')) {
        return res.status(400).json({
          success: false,
          error: 'Not enough data for comparison'
        });
      }
      
      res.status(500).json({
        success: false,
        error: 'Failed to get performance comparison'
      });
    }
  }

  // Get user's personal bests
  static async getPersonalBests(req, res) {
    try {
      const userId = req.user.userId;
      const { metric_id } = req.query;
      
      const personalBests = await Performance.getPersonalBests(userId, metric_id ? parseInt(metric_id) : null);
      
      res.json({
        success: true,
        data: personalBests
      });
    } catch (error) {
      console.error('Error fetching personal bests:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch personal bests'
      });
    }
  }

  // Get goals progress
  static async getGoalsProgress(req, res) {
    try {
      const userId = req.user.userId;
      
      const goalsProgress = await Performance.getGoalsProgress(userId);
      
      res.json({
        success: true,
        data: goalsProgress
      });
    } catch (error) {
      console.error('Error fetching goals progress:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch goals progress'
      });
    }
  }

  // Bulk create performance entries
  static async bulkCreateEntries(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const userId = req.user.userId;
      const { entries } = req.body;

      if (!Array.isArray(entries) || entries.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Entries array is required and must not be empty'
        });
      }

      if (entries.length > 50) {
        return res.status(400).json({
          success: false,
          error: 'Cannot create more than 50 entries at once'
        });
      }

      const createdEntries = [];
      const errors_ = [];

      for (let i = 0; i < entries.length; i++) {
        try {
          const entryData = {
            ...entries[i],
            user_id: userId
          };
          
          const newEntry = await Performance.createEntry(entryData);
          createdEntries.push(newEntry);
        } catch (entryError) {
          errors_.push({
            index: i,
            error: entryError.message,
            data: entries[i]
          });
        }
      }

      const response = {
        success: true,
        message: `Created ${createdEntries.length} entries successfully`,
        data: {
          created: createdEntries,
          total_requested: entries.length,
          total_created: createdEntries.length
        }
      };

      if (errors_.length > 0) {
        response.data.errors = errors_;
        response.data.partial_success = true;
      }

      res.status(201).json(response);
    } catch (error) {
      console.error('Error bulk creating performance entries:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to bulk create performance entries'
      });
    }
  }

  // Get performance trends
  static async getPerformanceTrends(req, res) {
    try {
      const userId = req.user.userId;
      const { metric_id, days = 30 } = req.query;
      
      // Get analytics for the specified period
      const endDate = new Date().toISOString().split('T')[0];
      const startDate = new Date(Date.now() - (parseInt(days) * 24 * 60 * 60 * 1000)).toISOString().split('T')[0];
      
      const filters = {
        start_date: startDate,
        end_date: endDate,
        metric_id: metric_id ? parseInt(metric_id) : undefined
      };

      const analytics = await Performance.getUserAnalytics(userId, filters);
      
      // Process trends data
      const trends = {};
      if (analytics.trends) {
        Object.keys(analytics.trends).forEach(metricId => {
          const metricTrends = analytics.trends[metricId];
          if (metricTrends.length > 1) {
            // Calculate trend direction and slope
            const firstValue = parseFloat(metricTrends[0].value);
            const lastValue = parseFloat(metricTrends[metricTrends.length - 1].value);
            const change = lastValue - firstValue;
            const percentChange = ((change / firstValue) * 100).toFixed(2);
            
            trends[metricId] = {
              direction: change > 0 ? 'improving' : change < 0 ? 'declining' : 'stable',
              change: change,
              percent_change: percentChange,
              trend_data: metricTrends
            };
          }
        });
      }

      res.json({
        success: true,
        data: {
          trends,
          date_range: {
            start: startDate,
            end: endDate,
            days: parseInt(days)
          }
        }
      });
    } catch (error) {
      console.error('Error fetching performance trends:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch performance trends'
      });
    }
  }

  // Export performance data
  static async exportPerformanceData(req, res) {
    try {
      const userId = req.user.userId;
      const { format = 'json', start_date, end_date } = req.query;
      
      const filters = {
        start_date,
        end_date,
        limit: 10000 // Large limit for export
      };

      const result = await Performance.getUserEntries(userId, filters);
      
      if (format === 'csv') {
        // Convert to CSV format
        const csvData = this.convertToCSV(result.entries);
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="performance_data_${userId}.csv"`);
        
        return res.send(csvData);
      }

      // Default JSON format
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="performance_data_${userId}.json"`);
      
      res.json({
        success: true,
        data: result.entries,
        export_info: {
          user_id: userId,
          total_entries: result.total,
          date_range: { start_date, end_date },
          exported_at: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error exporting performance data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to export performance data'
      });
    }
  }

  // Helper method to convert data to CSV
  static convertToCSV(data) {
    if (!data || data.length === 0) {
      return '';
    }

    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(',')];

    for (const row of data) {
      const values = headers.map(header => {
        const value = row[header];
        // Escape commas and quotes in CSV
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      });
      csvRows.push(values.join(','));
    }

    return csvRows.join('\n');
  }
}

module.exports = PerformanceController;
