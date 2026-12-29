const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { generateLetterPdf } = require('../services/letterPdfGenerator');
const { getExecutiveSignatories, resolveContactPhone, resolveClientUrl } = require('../services/signatoryService');

const PREFIX_MAP = {
  offer_training: 'RT-OFR',
  offer_stipend: 'RT-STIP',
  experience: 'RT-EXP'
};

async function generateUniqueLetterNumber(letterType) {
  const currentYear = new Date().getFullYear();
  const prefix = PREFIX_MAP[letterType] || 'RT-LTR';
  let unique = false;
  let letterNum = '';

  while (!unique) {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    letterNum = `${prefix}-${currentYear}-${randomSuffix}`;
    const check = await db.query('SELECT id FROM letters WHERE letter_number = $1', [letterNum]);
    if (check.rows.length === 0) {
      unique = true;
    }
  }
  return letterNum;
}

// GET /api/letters/durations (Dynamic list from DB)
router.get('/durations', authenticate, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, label, sort_order, is_active FROM program_durations WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC'
    );
    res.json({ durations: result.rows });
  } catch (err) {
    console.error('Get durations error:', err);
    res.status(500).json({ error: 'Failed to retrieve durations' });
  }
});

// POST /api/letters/durations (Add new dynamic duration)
router.post('/durations', authenticate, async (req, res) => {
  try {
    const { label } = req.body;
    if (!label || !label.trim()) {
      return res.status(400).json({ error: 'Duration label is required' });
    }

    const cleanLabel = label.trim();
    const existing = await db.query('SELECT id FROM program_durations WHERE LOWER(label) = LOWER($1)', [cleanLabel]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'This duration already exists' });
    }

    const maxOrderRes = await db.query('SELECT COALESCE(MAX(sort_order), 0) as max_order FROM program_durations');
    const nextOrder = parseInt(maxOrderRes.rows[0].max_order, 10) + 1;

    const inserted = await db.query(
      'INSERT INTO program_durations (label, sort_order) VALUES ($1, $2) RETURNING id, label, sort_order, is_active',
      [cleanLabel, nextOrder]
    );

    res.status(201).json({ message: 'Duration added successfully', duration: inserted.rows[0] });
  } catch (err) {
    console.error('Add duration error:', err);
    res.status(500).json({ error: 'Failed to add duration' });
  }
});

// DELETE /api/letters/durations/:id (SuperAdmin only)
router.delete('/durations/:id', authenticate, requireRole(['superadmin']), async (req, res) => {
  try {
    await db.query('DELETE FROM program_durations WHERE id = $1', [req.params.id]);
    res.json({ message: 'Duration removed' });
  } catch (err) {
    console.error('Delete duration error:', err);
    res.status(500).json({ error: 'Failed to delete duration' });
  }
});

// GET /api/letters/stats
router.get('/stats', authenticate, async (req, res) => {
  try {
    const countsRes = await db.query(
      `SELECT letter_type, COUNT(*) as count
       FROM letters
       GROUP BY letter_type`
    );

    const byType = {
      offer_training: 0,
      offer_stipend: 0,
      experience: 0
    };
    let total = 0;
    for (const row of countsRes.rows) {
      const c = parseInt(row.count, 10);
      byType[row.letter_type] = c;
      total += c;
    }

    res.json({
      total,
      ...byType
    });
  } catch (err) {
    console.error('Letter stats error:', err);
    res.status(500).json({ error: 'Failed to load letter stats' });
  }
});

// GET /api/letters (List letters filtered by type, search, duration, instructor, status)
router.get('/', authenticate, async (req, res) => {
  try {
    const {
      letter_type = '',
      search = '',
      duration = '',
      instructor = '',
      status = '',
      limit = 100,
      offset = 0
    } = req.query;

    let whereClause = ' WHERE 1=1';
    const params = [];

    if (letter_type.trim()) {
      params.push(letter_type.trim());
      whereClause += ` AND l.letter_type = $${params.length}`;
    }

    if (search.trim()) {
      params.push(`%${search.trim()}%`);
      whereClause += ` AND (l.student_name ILIKE $${params.length} OR l.letter_number ILIKE $${params.length} OR l.program_name ILIKE $${params.length} OR l.student_email ILIKE $${params.length} OR l.college_name ILIKE $${params.length} OR l.instructor_name ILIKE $${params.length})`;
    }

    if (duration.trim()) {
      params.push(duration.trim());
      whereClause += ` AND l.duration_label = $${params.length}`;
    }

    if (instructor.trim()) {
      params.push(instructor.trim());
      whereClause += ` AND l.instructor_name = $${params.length}`;
    }

    if (status.trim()) {
      params.push(status.trim());
      whereClause += ` AND l.status = $${params.length}`;
    }

    const countResult = await db.query(`SELECT COUNT(*) FROM letters l ${whereClause}`, params);
    const listParams = [...params, parseInt(limit, 10), parseInt(offset, 10)];

    const result = await db.query(
      `SELECT l.*, u.name as issued_by_name, u.role as issued_by_role
       FROM letters l
       LEFT JOIN users u ON l.issued_by = u.id
       ${whereClause}
       ORDER BY l.created_at DESC
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    res.json({
      letters: result.rows,
      total: parseInt(countResult.rows[0].count, 10)
    });
  } catch (err) {
    console.error('List letters error:', err);
    res.status(500).json({ error: 'Failed to fetch letters' });
  }
});

// POST /api/letters (Create Offer Letter / Stipend Offer Letter / Experience Letter)
router.post('/', authenticate, async (req, res) => {
  try {
    const {
      letter_type,
      student_name,
      student_email = '',
      college_name = '',
      program_name,
      duration_label,
      start_date,
      end_date = null,
      issue_date,
      stipend_amount = '',
      stipend_cycle = '',
      instructor_name = '',
      performance_summary = ''
    } = req.body;

    const validTypes = ['offer_training', 'offer_stipend', 'experience'];
    if (!validTypes.includes(letter_type)) {
      return res.status(400).json({ error: `Invalid letter_type. Must be one of: ${validTypes.join(', ')}` });
    }

    if (!student_name || !program_name || !duration_label || !start_date || !issue_date) {
      return res.status(400).json({
        error: 'Missing required fields: student_name, program_name, duration_label, start_date, issue_date'
      });
    }

    if (letter_type === 'offer_stipend' && (!stipend_amount || !stipend_amount.trim())) {
      return res.status(400).json({ error: 'Stipend amount is required for Stipend Offer Letters' });
    }

    if (letter_type === 'experience' && !end_date) {
      return res.status(400).json({ error: 'End / Completion date is required for Experience Letters' });
    }

    const letterNumber = await generateUniqueLetterNumber(letter_type);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    // Enforce zero stipend fields on non-stipend letters
    const finalStipendAmount = letter_type === 'offer_stipend' ? stipend_amount.trim() : null;
    const finalStipendCycle = letter_type === 'offer_stipend' ? (stipend_cycle.trim() || 'Monthly') : null;

    const inserted = await db.query(
      `INSERT INTO letters (
        letter_number,
        verification_token,
        letter_type,
        student_name,
        student_email,
        college_name,
        program_name,
        duration_label,
        start_date,
        end_date,
        issue_date,
        stipend_amount,
        stipend_cycle,
        instructor_name,
        performance_summary,
        status,
        issued_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 'valid', $16)
      RETURNING *`,
      [
        letterNumber,
        verificationToken,
        letter_type,
        student_name.trim(),
        student_email.trim(),
        college_name.trim(),
        program_name.trim(),
        duration_label.trim(),
        start_date,
        end_date || null,
        issue_date,
        finalStipendAmount,
        finalStipendCycle,
        instructor_name ? instructor_name.trim() : null,
        performance_summary ? performance_summary.trim() : null,
        req.user.id
      ]
    );

    res.status(201).json({
      message: 'Letter generated successfully',
      letter: inserted.rows[0]
    });
  } catch (err) {
    console.error('Create letter error:', err);
    res.status(500).json({ error: 'Failed to generate letter' });
  }
});

// PUT /api/letters/:id (Update status or details)
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, performance_summary, stipend_amount, stipend_cycle } = req.body;

    const updated = await db.query(
      `UPDATE letters
       SET status = COALESCE($1, status),
           performance_summary = COALESCE($2, performance_summary),
           stipend_amount = COALESCE($3, stipend_amount),
           stipend_cycle = COALESCE($4, stipend_cycle),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING *`,
      [status, performance_summary, stipend_amount, stipend_cycle, id]
    );

    if (updated.rows.length === 0) {
      return res.status(404).json({ error: 'Letter not found' });
    }

    res.json({ message: 'Letter updated successfully', letter: updated.rows[0] });
  } catch (err) {
    console.error('Update letter error:', err);
    res.status(500).json({ error: 'Failed to update letter' });
  }
});

// GET /api/letters/:id/pdf (Admin & SuperAdmin PDF download)
router.get('/:id/pdf', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const letterQuery = await db.query('SELECT * FROM letters WHERE id = $1', [id]);
    if (letterQuery.rows.length === 0) {
      return res.status(404).json({ error: 'Letter not found' });
    }

    const letter = letterQuery.rows[0];
    const clientUrl = resolveClientUrl(req);
    const verifyUrl = `${clientUrl}/verify/${letter.verification_token}`;
    const signatories = await getExecutiveSignatories();
    const contactPhone = await resolveContactPhone(letter, signatories);

    const pdfBuffer = await generateLetterPdf(letter, verifyUrl, signatories, contactPhone);

    const safeName = letter.student_name.replace(/[^a-zA-Z0-9_-]/g, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Raventiq-${letter.letter_number}-${safeName}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    console.error('Letter PDF error:', err);
    res.status(500).json({ error: 'Failed to generate letter PDF' });
  }
});

// DELETE /api/letters/:id (SuperAdmin only)
router.delete('/:id', authenticate, requireRole(['superadmin']), async (req, res) => {
  try {
    await db.query('DELETE FROM letters WHERE id = $1', [req.params.id]);
    res.json({ message: 'Letter permanently deleted' });
  } catch (err) {
    console.error('Delete letter error:', err);
    res.status(500).json({ error: 'Failed to delete letter' });
  }
});

module.exports = router;
