const express = require('express');
const router = express.Router();
const { queryAll, queryOne, runStatement } = require('../db/database');

/**
 * GET /api/history
 * Get analysis history with optional pagination
 */
router.get('/', (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 100);
    const offset = parseInt(req.query.offset) || 0;
    const type = req.query.type;
    
    let query = 'SELECT * FROM analyses';
    const params = [];
    
    if (type && ['text', 'image', 'video'].includes(type)) {
      query += ' WHERE type = ?';
      params.push(type);
    }
    
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    
    const rows = queryAll(query, params);
    
    // Parse JSON fields
    const results = rows.map(row => ({
      ...row,
      references: JSON.parse(row.references_json || '[]'),
      metadata: JSON.parse(row.metadata_json || '{}'),
      references_json: undefined,
      metadata_json: undefined
    }));
    
    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM analyses';
    const countParams = [];
    if (type && ['text', 'image', 'video'].includes(type)) {
      countQuery += ' WHERE type = ?';
      countParams.push(type);
    }
    const countRow = queryOne(countQuery, countParams);
    const total = countRow ? countRow.total : 0;
    
    res.json({
      results,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total
      }
    });
    
  } catch (err) {
    console.error('History fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch history', message: err.message });
  }
});

/**
 * GET /api/history/:id
 * Get a single analysis by ID
 */
router.get('/:id', (req, res) => {
  try {
    const row = queryOne('SELECT * FROM analyses WHERE id = ?', [req.params.id]);
    
    if (!row) {
      return res.status(404).json({ error: 'Analysis not found' });
    }
    
    res.json({
      ...row,
      references: JSON.parse(row.references_json || '[]'),
      metadata: JSON.parse(row.metadata_json || '{}'),
      references_json: undefined,
      metadata_json: undefined
    });
    
  } catch (err) {
    console.error('History item fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch analysis', message: err.message });
  }
});

/**
 * DELETE /api/history/:id
 * Delete a single analysis
 */
router.delete('/:id', (req, res) => {
  try {
    runStatement('DELETE FROM analyses WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Analysis deleted' });
  } catch (err) {
    console.error('History delete error:', err);
    res.status(500).json({ error: 'Failed to delete analysis', message: err.message });
  }
});

/**
 * DELETE /api/history
 * Clear all history
 */
router.delete('/', (req, res) => {
  try {
    runStatement('DELETE FROM analyses');
    res.json({ success: true, message: 'All analyses deleted' });
  } catch (err) {
    console.error('History clear error:', err);
    res.status(500).json({ error: 'Failed to clear history', message: err.message });
  }
});

module.exports = router;
