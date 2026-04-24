const fetch = require('node-fetch');
const { clamp, classify, heuristicTextAnalysis } = require('../utils/helpers');

const HF_API_URL = process.env.HUGGINGFACE_API_URL || 'https://router.huggingface.co/hf-inference/models';
const TEXT_MODEL = process.env.HUGGINGFACE_TEXT_MODEL || 'hamzab/roberta-fake-news-classification';

/**
 * Analyze text using Hugging Face roberta-base-openai-detector
 * Falls back to heuristic analysis if no API key is configured
 */
async function analyzeText(text) {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  
  // If no API key or placeholder, use heuristic
  if (!apiKey || apiKey.startsWith('hf_your')) {
    console.log('⚠️  No Hugging Face API key — using heuristic text analysis');
    return heuristicFallback(text);
  }
  
  try {
    const response = await fetch(`${HF_API_URL}/${TEXT_MODEL}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'x-wait-for-model': 'true'
      },
      body: JSON.stringify({ inputs: text.substring(0, 1500) }) // Model input limit
    });
    
    if (!response.ok) {
      const errText = await response.text();
      console.warn('HF Text API error:', response.status, errText);
      
      // Model loading — retry after wait
      if (response.status === 503) {
        console.log('Model is loading, using heuristic fallback...');
        return heuristicFallback(text, 'AI model is loading...');
      }
      
      return heuristicFallback(text, `API Error ${response.status}`);
    }
    
    const data = await response.json();
    
    // roberta-base-openai-detector returns [[{label, score}, ...]]
    const results = Array.isArray(data[0]) ? data[0] : data;
    
    let realProb = 0;
    let fakeProb = 0;
    
    for (const item of results) {
      const lbl = (item.label || '').toUpperCase();
      if (lbl === 'REAL' || lbl === 'TRUE' || lbl === 'LABEL_0') {
        realProb = item.score;
      } else if (lbl === 'FAKE' || lbl === 'FALSE' || lbl === 'LABEL_1') {
        fakeProb = item.score;
      }
    }
    
    const score = clamp(Math.round(realProb * 100), 0, 100);
    const classification = classify(score);
    
    // Generate explanation
    const explanation = generateExplanation(text, score, classification, realProb, fakeProb);
    
    return {
      score,
      classification,
      explanation,
      confidence: Math.max(realProb, fakeProb),
      method: 'ai-model',
      model: TEXT_MODEL,
      details: {
        realProbability: Math.round(realProb * 1000) / 10,
        fakeProbability: Math.round(fakeProb * 1000) / 10
      }
    };
  } catch (err) {
    console.error('Text analysis error:', err.message);
    return heuristicFallback(text);
  }
}

function heuristicFallback(text, errorNote) {
  const result = heuristicTextAnalysis(text);
  const explanation = generateExplanation(text, result.score, result.classification, result.score / 100, 1 - result.score / 100);
  
  return {
    score: result.score,
    classification: result.classification,
    explanation,
    confidence: Math.abs(result.score - 50) / 50,
    method: 'heuristic',
    model: 'built-in-heuristic',
    details: {
      note: errorNote || 'Analysis performed using keyword heuristics. Add a Hugging Face API key for AI-powered analysis.'
    }
  };
}

function generateExplanation(text, score, classification, realProb, fakeProb) {
  const reasons = [];
  const lowerText = text.toLowerCase();
  
  // Length analysis
  if (text.length < 50) {
    reasons.push('The text is very short, making thorough analysis difficult.');
  }
  
  // Caps analysis
  const capsRatio = (text.match(/[A-Z]/g) || []).length / Math.max(text.length, 1);
  if (capsRatio > 0.4) {
    reasons.push('Excessive use of capital letters detected, which is common in sensationalist content.');
  }
  
  // Clickbait phrases
  const clickbaitPhrases = ['you won\'t believe', 'shocking', 'share before deleted', 'they don\'t want you to know'];
  const foundClickbait = clickbaitPhrases.filter(p => lowerText.includes(p));
  if (foundClickbait.length > 0) {
    reasons.push(`Contains clickbait language: "${foundClickbait.join('", "')}".`);
  }
  
  // Credible phrases
  const crediblePhrases = ['according to', 'study published', 'research shows', 'official statement'];
  const foundCredible = crediblePhrases.filter(p => lowerText.includes(p));
  if (foundCredible.length > 0) {
    reasons.push(`Contains credible sourcing language: "${foundCredible.join('", "')}".`);
  }
  
  // Punctuation
  const exclamations = (text.match(/[!]{2,}/g) || []).length;
  if (exclamations > 0) {
    reasons.push('Excessive exclamation marks detected, suggesting emotional manipulation.');
  }
  
  // Score-based summary
  if (classification === 'Fake') {
    reasons.unshift(`The AI model determined this content has a ${Math.round(fakeProb * 100)}% probability of being fabricated or misleading.`);
  } else if (classification === 'Misleading') {
    reasons.unshift(`The analysis shows mixed signals — the content may contain partial truths mixed with inaccuracies (${score}% credibility).`);
  } else {
    reasons.unshift(`The AI model determined this content has a ${Math.round(realProb * 100)}% probability of being authentic and credible.`);
  }
  
  return reasons.join(' ');
}

module.exports = { analyzeText };
