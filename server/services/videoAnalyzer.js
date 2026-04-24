const path = require('path');
const fs = require('fs');
const { clamp, classify } = require('../utils/helpers');
const { analyzeImage } = require('./imageAnalyzer');

/**
 * Analyze video by extracting frames and analyzing them
 * Uses fluent-ffmpeg for frame extraction if available
 */
async function analyzeVideo(input) {
  const framesDir = path.join(__dirname, '..', 'uploads', 'frames');
  
  // Ensure frames directory exists
  if (!fs.existsSync(framesDir)) {
    fs.mkdirSync(framesDir, { recursive: true });
  }
  
  let videoPath;
  
  if (input.filePath) {
    videoPath = input.filePath;
  } else if (input.url) {
    // For URL-based videos, we'll do URL-based analysis
    return analyzeVideoByUrl(input.url);
  } else {
    return fallbackVideoResult('No video input provided');
  }
  
  // Try to use ffmpeg for frame extraction
  try {
    const ffmpeg = require('fluent-ffmpeg');
    const frames = await extractFrames(ffmpeg, videoPath, framesDir);
    
    if (frames.length === 0) {
      return fallbackVideoResult('Could not extract frames from video');
    }
    
    // Analyze each extracted frame
    const frameResults = [];
    for (const framePath of frames.slice(0, 5)) { // Analyze up to 5 frames
      const result = await analyzeImage({ filePath: framePath });
      frameResults.push(result);
    }
    
    // Aggregate frame results
    const avgScore = Math.round(frameResults.reduce((sum, r) => sum + r.score, 0) / frameResults.length);
    const score = clamp(avgScore, 0, 100);
    const classification = classify(score);
    
    // Clean up frames
    for (const framePath of frames) {
      try { fs.unlinkSync(framePath); } catch (e) { /* ignore */ }
    }
    
    return {
      score,
      classification,
      explanation: generateVideoExplanation(score, classification, frameResults),
      confidence: frameResults.reduce((sum, r) => sum + r.confidence, 0) / frameResults.length,
      method: 'frame-analysis',
      model: 'multi-frame-analysis',
      details: {
        framesAnalyzed: frameResults.length,
        frameScores: frameResults.map((r, i) => ({
          frame: i + 1,
          score: r.score,
          classification: r.classification
        }))
      }
    };
  } catch (err) {
    console.warn('ffmpeg not available or error:', err.message);
    return fallbackVideoResult('Video frame extraction requires ffmpeg. Install ffmpeg for full video analysis.');
  }
}

function extractFrames(ffmpeg, videoPath, outputDir) {
  return new Promise((resolve, reject) => {
    const frames = [];
    const timestamp = Date.now();
    
    ffmpeg(videoPath)
      .on('filenames', (filenames) => {
        filenames.forEach(name => {
          frames.push(path.join(outputDir, name));
        });
      })
      .on('end', () => resolve(frames))
      .on('error', (err) => reject(err))
      .screenshots({
        count: 5,
        folder: outputDir,
        filename: `frame_${timestamp}_%i.png`
      });
  });
}

async function analyzeVideoByUrl(url) {
  // For URLs, we can try to analyze the thumbnail or the URL itself
  const score = 50;
  return {
    score,
    classification: 'Misleading',
    explanation: `Video URL analysis has limited capabilities without downloading the full video. The video at the provided URL requires further verification. For full analysis, please upload the video file directly.`,
    confidence: 0.3,
    method: 'url-analysis',
    model: 'url-heuristic',
    details: {
      url,
      note: 'Full video analysis requires file upload and ffmpeg installation.'
    }
  };
}

function fallbackVideoResult(reason) {
  return {
    score: 50,
    classification: 'Misleading',
    explanation: `Video analysis could not be completed. ${reason}. The content should be verified manually.`,
    confidence: 0.2,
    method: 'fallback',
    model: 'none',
    details: { reason }
  };
}

function generateVideoExplanation(score, classification, frameResults) {
  const parts = [];
  
  if (classification === 'Fake') {
    parts.push(`Video analysis across ${frameResults.length} extracted frames indicates a high probability of manipulation or AI generation (${score}% credibility).`);
    parts.push('Multiple frames showed signs of digital manipulation or AI-generated content.');
  } else if (classification === 'Misleading') {
    parts.push(`Video analysis across ${frameResults.length} frames returned mixed results (${score}% credibility).`);
    parts.push('Some frames appear authentic while others show potential signs of editing.');
  } else {
    parts.push(`Video analysis across ${frameResults.length} frames suggests the content is likely authentic (${score}% credibility).`);
    parts.push('Frames showed consistent patterns typical of genuine video recordings.');
  }
  
  // Check for inconsistencies between frames
  const scores = frameResults.map(r => r.score);
  const maxDiff = Math.max(...scores) - Math.min(...scores);
  if (maxDiff > 30) {
    parts.push(`Notable inconsistency detected between frames (score variation: ${maxDiff} points), which may indicate selective editing.`);
  }
  
  return parts.join(' ');
}

module.exports = { analyzeVideo };
