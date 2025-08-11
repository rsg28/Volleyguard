const InjuryAssessment = require('../models/InjuryAssessment');
const { validationResult } = require('express-validator');

class InjuryController {
  // Get all injury assessments for the authenticated user
  static async getUserAssessments(req, res) {
    try {
      const userId = req.user.id;
      const {
        page = 1,
        limit = 20,
        status,
        injury_type,
        severity,
        start_date,
        end_date
      } = req.query;

      const filters = {
        status,
        injury_type,
        severity,
        start_date,
        end_date,
        limit: parseInt(limit),
        offset: (page - 1) * limit
      };

      const result = await InjuryAssessment.getUserAssessments(userId, filters);

      res.json({
        success: true,
        data: result.assessments,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: result.pagination.pages
        }
      });
    } catch (error) {
      console.error('Error fetching injury assessments:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch injury assessments'
      });
    }
  }

  // Get injury assessment by ID
  static async getAssessmentById(req, res) {
    try {
      const assessmentId = parseInt(req.params.id);
      const userId = req.user.id;

      const assessment = await InjuryAssessment.getById(assessmentId, userId);

      if (!assessment) {
        return res.status(404).json({
          success: false,
          error: 'Injury assessment not found or access denied'
        });
      }

      res.json({
        success: true,
        data: assessment
      });
    } catch (error) {
      console.error('Error fetching injury assessment:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch injury assessment'
      });
    }
  }

  // Create new injury assessment
  static async createAssessment(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const userId = req.user.id;
      const assessmentData = {
        ...req.body,
        user_id: userId
      };

      const newAssessment = await InjuryAssessment.create(assessmentData);

      res.status(201).json({
        success: true,
        message: 'Injury assessment created successfully',
        data: newAssessment
      });
    } catch (error) {
      console.error('Error creating injury assessment:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create injury assessment'
      });
    }
  }

  // Update injury assessment
  static async updateAssessment(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const assessmentId = parseInt(req.params.id);
      const userId = req.user.id;
      const updateData = req.body;

      const updatedAssessment = await InjuryAssessment.update(assessmentId, userId, updateData);

      if (!updatedAssessment) {
        return res.status(404).json({
          success: false,
          error: 'Injury assessment not found or access denied'
        });
      }

      res.json({
        success: true,
        message: 'Injury assessment updated successfully',
        data: updatedAssessment
      });
    } catch (error) {
      console.error('Error updating injury assessment:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update injury assessment'
      });
    }
  }

  // Update injury status
  static async updateStatus(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const assessmentId = parseInt(req.params.id);
      const userId = req.user.id;
      const { status, recovery_date, notes } = req.body;

      const updatedAssessment = await InjuryAssessment.updateStatus(
        assessmentId,
        userId,
        status,
        recovery_date,
        notes
      );

      if (!updatedAssessment) {
        return res.status(404).json({
          success: false,
          error: 'Injury assessment not found or access denied'
        });
      }

      res.json({
        success: true,
        message: 'Injury status updated successfully',
        data: updatedAssessment
      });
    } catch (error) {
      console.error('Error updating injury status:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update injury status'
      });
    }
  }

  // Delete injury assessment
  static async deleteAssessment(req, res) {
    try {
      const assessmentId = parseInt(req.params.id);
      const userId = req.user.id;

      const deleted = await InjuryAssessment.delete(assessmentId, userId);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: 'Injury assessment not found or access denied'
        });
      }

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
  }

  // Get injury analytics and summary
  static async getAnalytics(req, res) {
    try {
      const userId = req.user.id;
      const { start_date, end_date } = req.query;

      const filters = {
        start_date,
        end_date
      };

      const analytics = await InjuryAssessment.getUserAnalytics(userId, filters);

      res.json({
        success: true,
        data: analytics
      });
    } catch (error) {
      console.error('Error fetching injury analytics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch injury analytics'
      });
    }
  }

  // Get recovery timeline
  static async getRecoveryTimeline(req, res) {
    try {
      const userId = req.user.id;
      const assessmentId = parseInt(req.params.id);

      const timeline = await InjuryAssessment.getRecoveryTimeline(assessmentId, userId);

      if (!timeline) {
        return res.status(404).json({
          success: false,
          error: 'Injury assessment not found or access denied'
        });
      }

      res.json({
        success: true,
        data: timeline
      });
    } catch (error) {
      console.error('Error fetching recovery timeline:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch recovery timeline'
      });
    }
  }

  // Find similar injuries
  static async findSimilarInjuries(req, res) {
    try {
      const userId = req.user.id;
      const assessmentId = parseInt(req.params.id);

      const similarInjuries = await InjuryAssessment.findSimilarInjuries(assessmentId, userId);

      res.json({
        success: true,
        data: similarInjuries
      });
    } catch (error) {
      console.error('Error finding similar injuries:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to find similar injuries'
      });
    }
  }

  // Get injury prevention recommendations
  static async getPreventionRecommendations(req, res) {
    try {
      const userId = req.user.id;
      const { body_part, injury_type } = req.query;

      if (!body_part) {
        return res.status(400).json({
          success: false,
          error: 'Body part is required'
        });
      }

      const recommendations = await InjuryAssessment.getPreventionRecommendations(
        userId,
        body_part,
        injury_type
      );

      res.json({
        success: true,
        data: recommendations
      });
    } catch (error) {
      console.error('Error fetching prevention recommendations:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch prevention recommendations'
      });
    }
  }

  // Bulk update injury assessments
  static async bulkUpdateAssessments(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const userId = req.user.id;
      const { updates } = req.body;

      if (!Array.isArray(updates) || updates.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Updates array is required and must not be empty'
        });
      }

      if (updates.length > 20) {
        return res.status(400).json({
          success: false,
          error: 'Cannot update more than 20 assessments at once'
        });
      }

      const results = [];
      const errors_ = [];

      for (let i = 0; i < updates.length; i++) {
        try {
          const { id, ...updateData } = updates[i];
          
          if (!id) {
            errors_.push({
              index: i,
              error: 'Assessment ID is required',
              data: updates[i]
            });
            continue;
          }

          const updatedAssessment = await InjuryAssessment.update(
            parseInt(id),
            userId,
            updateData
          );

          if (updatedAssessment) {
            results.push(updatedAssessment);
          } else {
            errors_.push({
              index: i,
              error: 'Assessment not found or access denied',
              data: updates[i]
            });
          }
        } catch (updateError) {
          errors_.push({
            index: i,
            error: updateError.message,
            data: updates[i]
          });
        }
      }

      const response = {
        success: true,
        message: `Updated ${results.length} assessments successfully`,
        data: {
          updated: results,
          total_requested: updates.length,
          total_updated: results.length
        }
      };

      if (errors_.length > 0) {
        response.data.errors = errors_;
        response.data.partial_success = true;
      }

      res.json(response);
    } catch (error) {
      console.error('Error bulk updating injury assessments:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to bulk update injury assessments'
      });
    }
  }

  // Export injury data
  static async exportInjuryData(req, res) {
    try {
      const userId = req.user.id;
      const { format = 'json', start_date, end_date } = req.query;

      const filters = {
        start_date,
        end_date,
        limit: 10000 // Large limit for export
      };

      const result = await InjuryAssessment.getUserAssessments(userId, filters);

      if (format === 'csv') {
        // Convert to CSV format
        const csvData = this.convertToCSV(result.assessments);

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="injury_data_${userId}.csv"`);

        return res.send(csvData);
      }

      // Default JSON format
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="injury_data_${userId}.json"`);

      res.json({
        success: true,
        data: result.assessments,
        export_info: {
          user_id: userId,
          total_assessments: result.total,
          date_range: { start_date, end_date },
          exported_at: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error exporting injury data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to export injury data'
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

module.exports = InjuryController;
