const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');
const { clamp, classify } = require('../utils/helpers');

const HF_API_URL = 'https://router.huggingface.co/hf-inference/models';
const IMAGE_MODEL = 'dima806/deepfake_vs_real_image_detection';

/**
 * Analyze an image for manipulation/AI-generation
 * Supports both file upload and URL input
 */
async function analyzeImage(input) {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  
  let imageData;
  let inputType;
  
  // Determine input type
  if (input.filePath) {
    imageData = fs.readFileSync(input.filePath);
    inputType = 'upload';
  } else if (input.url) {
    try {
      const resp = await fetch(input.url);
      if (!resp.ok) throw new Error(`Failed to fetch image: ${resp.status}`);
      imageData = await resp.buffer();
      inputType = 'url';
    } catch (err) {
      return heuristicImageFallback(input.url, 'url', `Could not fetch image: ${err.message}`);
    }
  } else if (input.base64) {
    imageData = Buffer.from(input.base64, 'base64');
    inputType = 'base64';
  } else {
    return heuristicImageFallback(null, 'none', 'No image input provided');
  }
  
  // If no API key, use heuristic
  if (!apiKey || apiKey.startsWith('hf_your')) {
    console.log('⚠️  No Hugging Face API key — using heuristic image analysis');
    return heuristicImageFallback(input.url || input.filePath, inputType);
  }
  
  try {
    const response = await fetch(`${HF_API_URL}/${IMAGE_MODEL}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/octet-stream',
        'x-wait-for-model': 'true'
      },
      body: imageData
    });
    
    if (!response.ok) {
      const errText = await response.text();
      console.warn('HF Image API error:', response.status, errText);
      if (response.status === 503) {
        return heuristicImageFallback(input.url || input.filePath, inputType, 'AI model is loading. Please hold on and try again in 15 seconds.');
      }
      return heuristicImageFallback(input.url || input.filePath, inputType, `API Error ${response.status}`);
    }
    
    const data = await response.json();
    
    // Parse model output
    let humanProb = 0;
    let aiProb = 0;
    
    if (Array.isArray(data)) {
      for (const item of data) {
        const label = (item.label || '').toLowerCase();
        if (label.includes('human') || label.includes('real') || label === 'label_0') {
          humanProb = item.score;
        } else if (label.includes('ai') || label.includes('fake') || label.includes('artificial') || label === 'label_1') {
          aiProb = item.score;
        }
      }
    }
    
    const score = clamp(Math.round(humanProb * 100), 0, 100);
    const classification = classify(score);
    
    const explanationParts = [];
    if (classification === 'Fake') {
      explanationParts.push(`The AI model detected a ${Math.round(aiProb * 100)}% probability that this image is AI-generated or digitally manipulated.`);
      explanationParts.push('Signs of artificial generation patterns were detected in the image.');
    } else if (classification === 'Misleading') {
      explanationParts.push(`The image analysis returned mixed results (${score}% authenticity score).`);
      explanationParts.push('Some patterns suggest this image may have been partially edited or enhanced.');
    } else {
      explanationParts.push(`The AI model determined with ${Math.round(humanProb * 100)}% confidence that this image is authentic.`);
      explanationParts.push('No significant signs of digital manipulation were detected.');
    }
    
    return {
      score,
      classification,
      explanation: explanationParts.join(' '),
      confidence: Math.max(humanProb, aiProb),
      method: 'ai-model',
      model: IMAGE_MODEL,
      details: {
        humanProbability: Math.round(humanProb * 1000) / 10,
        aiProbability: Math.round(aiProb * 1000) / 10,
        inputType
      }
    };
  } catch (err) {
    console.error('Image analysis error:', err.message);
    return heuristicImageFallback(input.url || input.filePath, inputType, err.message);
  }
}

function heuristicImageFallback(source, inputType, errorNote) {
  const score = 50; // Neutral when we can't analyze
  return {
    score,
    classification: 'Misleading',
    explanation: `Image analysis could not be performed with full AI capabilities. ${errorNote || ''} The image requires manual verification. Add a Hugging Face API key for AI-powered image analysis.`.trim(),
    confidence: 0.3,
    method: 'heuristic',
    model: 'metadata-check',
    details: {
      inputType,
      note: errorNote || 'AI image analysis unavailable — configure Hugging Face API key for full analysis.'
    }
  };
}

module.exports = { analyzeImage };
