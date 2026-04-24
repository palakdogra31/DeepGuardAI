const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { v4: uuidv4 } = require('uuid');
const { analyzeText } = require('../services/textAnalyzer');
const { analyzeImage } = require('../services/imageAnalyzer');
const { analyzeVideo } = require('../services/videoAnalyzer');
const { checkFacts } = require('../services/factChecker');
const { detectAndTranslate, translateResults } = require('../services/translator');
const { truncate } = require('../utils/helpers');
const { runStatement } = require('../db/database');

/**
 * POST /api/analyze/text
 * Analyze text content for fake news
 */
router.post('/text', async (req, res) => {
  try {
    const { text, language } = req.body;
    
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text content is required' });
    }
    
    console.log(`📝 Analyzing text (${text.length} chars)...`);
    
    // Step 1: Detect language and translate if Hindi
    const { translatedText, originalLang, wasTranslated } = await detectAndTranslate(text);
    
    // Step 2: Run AI text analysis and fact-checking in parallel
    const [analysisResult, factCheckResult] = await Promise.all([
      analyzeText(translatedText),
      checkFacts(translatedText)
    ]);
    
    // Step 3: Adjust score based on fact-check results
    let adjustedScore = analysisResult.score;
    if (factCheckResult.factChecks.length > 0) {
      const hasDebunked = factCheckResult.factChecks.some(fc => 
        fc.rating?.toLowerCase().includes('false') || 
        fc.rating?.toLowerCase().includes('fake') ||
        fc.rating?.toLowerCase().includes('misleading')
      );
      if (hasDebunked) {
        adjustedScore = Math.max(adjustedScore - 20, 0);
      }
      
      const hasVerified = factCheckResult.factChecks.some(fc => 
        fc.rating?.toLowerCase().includes('true') || 
        fc.rating?.toLowerCase().includes('correct')
      );
      if (hasVerified) {
        adjustedScore = Math.min(adjustedScore + 15, 100);
      }
    }
    
    // Step 4: Translate results back if needed
    let finalResult = {
      ...analysisResult,
      score: adjustedScore,
      classification: adjustedScore >= 70 ? 'Real' : adjustedScore >= 40 ? 'Misleading' : 'Fake',
      references: factCheckResult.sources,
      factChecks: factCheckResult.factChecks,
      relatedNews: factCheckResult.relatedNews,
      language: originalLang,
      wasTranslated
    };
    
    if (wasTranslated) {
      finalResult = await translateResults(finalResult, originalLang);
    }
    
    // Step 5: Save to history
    const id = uuidv4();
    try {
      runStatement(
        `INSERT INTO analyses (id, type, input_preview, language, score, classification, explanation, references_json, metadata_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, 'text', truncate(text), originalLang,
         finalResult.score, finalResult.classification, finalResult.explanation,
         JSON.stringify(finalResult.references || []),
         JSON.stringify({ method: finalResult.method, model: finalResult.model, wasTranslated })]
      );
    } catch (dbErr) {
      console.warn('Failed to save to history:', dbErr.message);
    }
    
    res.json({ id, ...finalResult });
    
  } catch (err) {
    console.error('Text analysis route error:', err);
    res.status(500).json({ error: 'Failed to analyze text', message: err.message });
  }
});

/**
 * POST /api/analyze/image
 * Analyze an image for manipulation/deepfakes
 */
router.post('/image', upload.single('image'), async (req, res) => {
  try {
    let input = {};
    
    if (req.file) {
      input.filePath = req.file.path;
    } else if (req.body.url) {
      input.url = req.body.url;
    } else if (req.body.base64) {
      input.base64 = req.body.base64;
    } else {
      return res.status(400).json({ error: 'Image file, URL, or base64 data is required' });
    }
    
    console.log(`🖼️  Analyzing image...`);
    
    const analysisResult = await analyzeImage(input);
    
    let factCheckResult = { sources: [], factChecks: [], relatedNews: [] };
    if (req.body.caption) {
      factCheckResult = await checkFacts(req.body.caption);
    }
    
    const finalResult = {
      ...analysisResult,
      references: factCheckResult.sources,
      factChecks: factCheckResult.factChecks
    };
    
    // Save to history
    const id = uuidv4();
    try {
      runStatement(
        `INSERT INTO analyses (id, type, input_preview, language, score, classification, explanation, references_json, metadata_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, 'image', truncate(req.body.url || req.file?.originalname || 'uploaded image'), 'en',
         finalResult.score, finalResult.classification, finalResult.explanation,
         JSON.stringify(finalResult.references || []),
         JSON.stringify({ method: finalResult.method, model: finalResult.model })]
      );
    } catch (dbErr) {
      console.warn('Failed to save to history:', dbErr.message);
    }
    
    res.json({ id, ...finalResult });
    
  } catch (err) {
    console.error('Image analysis route error:', err);
    res.status(500).json({ error: 'Failed to analyze image', message: err.message });
  }
});

/**
 * POST /api/analyze/video
 * Analyze a video for deepfakes/manipulation
 */
router.post('/video', upload.single('video'), async (req, res) => {
  try {
    let input = {};
    
    if (req.file) {
      input.filePath = req.file.path;
    } else if (req.body.url) {
      input.url = req.body.url;
    } else {
      return res.status(400).json({ error: 'Video file or URL is required' });
    }
    
    console.log(`🎬 Analyzing video...`);
    
    const analysisResult = await analyzeVideo(input);
    
    const finalResult = {
      ...analysisResult,
      references: []
    };
    
    // Save to history
    const id = uuidv4();
    try {
      runStatement(
        `INSERT INTO analyses (id, type, input_preview, language, score, classification, explanation, references_json, metadata_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, 'video', truncate(req.body.url || req.file?.originalname || 'uploaded video'), 'en',
         finalResult.score, finalResult.classification, finalResult.explanation,
         JSON.stringify(finalResult.references || []),
         JSON.stringify({ method: finalResult.method, model: finalResult.model })]
      );
    } catch (dbErr) {
      console.warn('Failed to save to history:', dbErr.message);
    }
    
    res.json({ id, ...finalResult });
    
  } catch (err) {
    console.error('Video analysis route error:', err);
    res.status(500).json({ error: 'Failed to analyze video', message: err.message });
  }
});

module.exports = router;
