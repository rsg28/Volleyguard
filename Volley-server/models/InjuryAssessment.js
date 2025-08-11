const db = require('../config/database');

class InjuryAssessment {
  // Get all injury assessments for a user
  static async getUserAssessments(userId, filters = {}) {
    try {
      const {
        status,
        injury_type,
        severity,
        start_date,
        end_date,
        limit = 20,
        offset = 0
      } = filters;

      let query = `
        SELECT
          id,
          user_id,
          injury_type,
          severity,
          body_part,
          description,
          symptoms,
          date_occurred,
          estimated_recovery_time,
          treatment_plan,
          restrictions,
          status,
          recovery_date,
          created_at,
          updated_at
        FROM injury_assessments
        WHERE user_id = ?
      `;

      const queryParams = [userId];

      if (status) {
        query += ' AND status = ?';
        queryParams.push(status);
      }

      if (injury_type) {
        query += ' AND injury_type = ?';
        queryParams.push(injury_type);
      }

      if (severity) {
        query += ' AND severity = ?';
        queryParams.push(severity);
      }

      if (start_date) {
        query += ' AND date_occurred >= ?';
        queryParams.push(start_date);
      }

      if (end_date) {
        query += ' AND date_occurred <= ?';
        queryParams.push(end_date);
      }

      query += ' ORDER BY date_occurred DESC LIMIT ? OFFSET ?';
      queryParams.push(limit, offset);

      const [rows] = await db.promise().execute(query, queryParams);

      // Get total count for pagination
      let countQuery = 'SELECT COUNT(*) as total FROM injury_assessments WHERE user_id = ?';
      const countParams = [userId];

      if (status) {
        countQuery += ' AND status = ?';
        countParams.push(status);
      }

      if (injury_type) {
        countQuery += ' AND injury_type = ?';
        countParams.push(injury_type);
      }

      if (severity) {
        countQuery += ' AND severity = ?';
        countParams.push(severity);
      }

      if (start_date) {
        countQuery += ' AND date_occurred >= ?';
        countParams.push(start_date);
      }

      if (end_date) {
        countQuery += ' AND date_occurred <= ?';
        countParams.push(end_date);
      }

      const [countRows] = await db.promise().execute(countQuery, countParams);
      const total = countRows[0].total;

      return {
        assessments: rows,
        total,
        pagination: {
          limit,
          offset,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      throw new Error(`Error fetching injury assessments: ${error.message}`);
    }
  }

  // Get injury assessment by ID
  static async getById(assessmentId, userId) {
    try {
      const [rows] = await db.promise().execute(`
        SELECT
          id,
          user_id,
          injury_type,
          severity,
          body_part,
          description,
          symptoms,
          date_occurred,
          estimated_recovery_time,
          treatment_plan,
          restrictions,
          status,
          recovery_date,
          created_at,
          updated_at
        FROM injury_assessments
        WHERE id = ? AND user_id = ?
      `, [assessmentId, userId]);

      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      throw new Error(`Error fetching injury assessment: ${error.message}`);
    }
  }

  // Create new injury assessment
  static async create(assessmentData) {
    try {
      const {
        user_id,
        injury_type,
        severity,
        body_part,
        description,
        symptoms,
        date_occurred,
        estimated_recovery_time,
        treatment_plan,
        restrictions
      } = assessmentData;

      const [result] = await db.promise().execute(`
        INSERT INTO injury_assessments (
          user_id, injury_type, severity, body_part, description, symptoms,
          date_occurred, estimated_recovery_time, treatment_plan, restrictions, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
      `, [
        user_id, injury_type, severity, body_part, description, symptoms,
        date_occurred, estimated_recovery_time || null, treatment_plan || null, restrictions || null
      ]);

      return this.getById(result.insertId, user_id);
    } catch (error) {
      throw new Error(`Error creating injury assessment: ${error.message}`);
    }
  }

  // Update injury assessment
  static async update(assessmentId, userId, updateData) {
    try {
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
      } = updateData;

      await db.promise().execute(`
        UPDATE injury_assessments
        SET
          injury_type = ?, severity = ?, body_part = ?, description = ?, symptoms = ?,
          date_occurred = ?, estimated_recovery_time = ?, treatment_plan = ?, restrictions = ?,
          updated_at = NOW()
        WHERE id = ? AND user_id = ?
      `, [
        injury_type, severity, body_part, description, symptoms,
        date_occurred, estimated_recovery_time || null, treatment_plan || null, restrictions || null,
        assessmentId, userId
      ]);

      return this.getById(assessmentId, userId);
    } catch (error) {
      throw new Error(`Error updating injury assessment: ${error.message}`);
    }
  }

  // Update injury status
  static async updateStatus(assessmentId, userId, statusData) {
    try {
      const { status, recovery_date, notes } = statusData;

      await db.promise().execute(`
        UPDATE injury_assessments
        SET
          status = ?,
          recovery_date = ?,
          updated_at = NOW()
        WHERE id = ? AND user_id = ?
      `, [status, recovery_date || null, assessmentId, userId]);

      return this.getById(assessmentId, userId);
    } catch (error) {
      throw new Error(`Error updating injury status: ${error.message}`);
    }
  }

  // Delete injury assessment
  static async delete(assessmentId, userId) {
    try {
      const [result] = await db.promise().execute(`
        DELETE FROM injury_assessments
        WHERE id = ? AND user_id = ?
      `, [assessmentId, userId]);

      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Error deleting injury assessment: ${error.message}`);
    }
  }

  // Get injury statistics and analytics
  static async getUserAnalytics(userId, filters = {}) {
    try {
      const { start_date, end_date } = filters;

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

      return {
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
      };
    } catch (error) {
      throw new Error(`Error fetching injury analytics: ${error.message}`);
    }
  }

  // Get recovery timeline for an injury
  static async getRecoveryTimeline(assessmentId, userId) {
    try {
      const assessment = await this.getById(assessmentId, userId);
      if (!assessment) {
        throw new Error('Injury assessment not found');
      }

      if (!assessment.estimated_recovery_time) {
        return {
          assessment,
          timeline: null,
          message: 'No recovery time estimated for this injury'
        };
      }

      const injuryDate = new Date(assessment.date_occurred);
      const estimatedRecoveryDate = new Date(injuryDate.getTime() + (assessment.estimated_recovery_time * 24 * 60 * 60 * 1000));
      const today = new Date();

      const daysSinceInjury = Math.floor((today - injuryDate) / (24 * 60 * 60 * 1000));
      const daysUntilRecovery = Math.floor((estimatedRecoveryDate - today) / (24 * 60 * 60 * 1000));
      const recoveryProgress = Math.min(100, Math.max(0, (daysSinceInjury / assessment.estimated_recovery_time) * 100));

      return {
        assessment,
        timeline: {
          injury_date: injuryDate,
          estimated_recovery_date: estimatedRecoveryDate,
          days_since_injury: daysSinceInjury,
          days_until_recovery: daysUntilRecovery,
          recovery_progress: recoveryProgress.toFixed(1),
          is_overdue: daysUntilRecovery < 0,
          status: assessment.status
        }
      };
    } catch (error) {
      throw new Error(`Error getting recovery timeline: ${error.message}`);
    }
  }

  // Get similar injuries for comparison
  static async getSimilarInjuries(assessmentId, userId, limit = 5) {
    try {
      const assessment = await this.getById(assessmentId, userId);
      if (!assessment) {
        throw new Error('Injury assessment not found');
      }

      const [rows] = await db.promise().execute(`
        SELECT
          id,
          injury_type,
          severity,
          body_part,
          description,
          symptoms,
          date_occurred,
          estimated_recovery_time,
          status,
          recovery_date
        FROM injury_assessments
        WHERE user_id = ? 
        AND id != ?
        AND (
          body_part = ? OR 
          injury_type = ? OR 
          severity = ?
        )
        ORDER BY 
          CASE 
            WHEN body_part = ? AND injury_type = ? AND severity = ? THEN 1
            WHEN body_part = ? AND injury_type = ? THEN 2
            WHEN body_part = ? THEN 3
            ELSE 4
          END,
          date_occurred DESC
        LIMIT ?
      `, [
        userId, assessmentId,
        assessment.body_part, assessment.injury_type, assessment.severity,
        assessment.body_part, assessment.injury_type, assessment.severity,
        assessment.body_part, assessment.injury_type,
        assessment.body_part,
        limit
      ]);

      return rows;
    } catch (error) {
      throw new Error(`Error fetching similar injuries: ${error.message}`);
    }
  }

  // Get injury prevention recommendations
  static async getPreventionRecommendations(assessmentId, userId) {
    try {
      const assessment = await this.getById(assessmentId, userId);
      if (!assessment) {
        throw new Error('Injury assessment not found');
      }

      // This is a simplified approach - in a real app, you might have a separate table
      // with injury-specific prevention recommendations
      const recommendations = {
        general: [
          'Always warm up properly before exercise',
          'Use proper form and technique',
          'Gradually increase intensity and duration',
          'Listen to your body and rest when needed',
          'Maintain good flexibility and mobility'
        ],
        body_part_specific: {},
        injury_type_specific: {}
      };

      // Add body part specific recommendations
      if (assessment.body_part.toLowerCase().includes('knee')) {
        recommendations.body_part_specific.knee = [
          'Strengthen quadriceps and hamstrings',
          'Improve hip mobility',
          'Use proper footwear',
          'Avoid sudden direction changes'
        ];
      } else if (assessment.body_part.toLowerCase().includes('shoulder')) {
        recommendations.body_part_specific.shoulder = [
          'Strengthen rotator cuff muscles',
          'Improve scapular stability',
          'Maintain good posture',
          'Avoid overhead movements if painful'
        ];
      }

      // Add injury type specific recommendations
      if (assessment.injury_type === 'overuse') {
        recommendations.injury_type_specific.overuse = [
          'Implement progressive overload gradually',
          'Include rest days in your routine',
          'Cross-train to avoid repetitive stress',
          'Address muscle imbalances'
        ];
      }

      return {
        assessment,
        recommendations
      };
    } catch (error) {
      throw new Error(`Error getting prevention recommendations: ${error.message}`);
    }
  }
}

module.exports = InjuryAssessment;
