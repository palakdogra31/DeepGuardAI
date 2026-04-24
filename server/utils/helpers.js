/**
 * Clamp a number between min and max
 */
function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Generate a credibility score from model confidence values
 */
function computeCredibilityScore(realProb, fakeProb) {
  const score = Math.round(realProb * 100);
  return clamp(score, 0, 100);
}

/**
 * Classify based on score thresholds
 */
function classify(score) {
  if (score >= 70) return 'Real';
  if (score >= 40) return 'Misleading';
  return 'Fake';
}

/**
 * Truncate text for preview storage
 */
function truncate(text, maxLength = 200) {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

/**
 * Detect if text contains Hindi characters
 */
function isHindi(text) {
  const hindiPattern = /[\u0900-\u097F]/;
  return hindiPattern.test(text);
}

/**
 * Simple keyword-based heuristic analysis (fallback when no API key)
 */
function heuristicTextAnalysis(text) {
  const lowerText = text.toLowerCase();
  
  // Clickbait / sensationalist indicators
  const fakeIndicators = [
    'breaking', 'shocking', 'you won\'t believe', 'secret', 'they don\'t want you to know',
    'exposed', 'conspiracy', 'cover-up', 'mainstream media won\'t tell',
    'share before deleted', 'urgent', 'miracle', 'cure', '100% proven',
    'scientists baffled', 'doctors hate', 'one weird trick',
    'forward this', 'must read', 'wake up', 'sheeple'
  ];
  
  // Credibility indicators
  const realIndicators = [
    'according to', 'study published', 'research shows', 'peer-reviewed',
    'official statement', 'confirmed by', 'data suggests', 'evidence indicates',
    'spokesperson said', 'report released', 'investigation found',
    'university', 'journal', 'analysis'
  ];
  
  let fakeScore = 0;
  let realScore = 0;
  
  fakeIndicators.forEach(indicator => {
    if (lowerText.includes(indicator)) fakeScore += 8;
  });
  
  realIndicators.forEach(indicator => {
    if (lowerText.includes(indicator)) realScore += 8;
  });
  
  // Check for excessive caps
  const capsRatio = (text.match(/[A-Z]/g) || []).length / text.length;
  if (capsRatio > 0.4) fakeScore += 15;
  
  // Check for excessive exclamation/question marks
  const exclamations = (text.match(/[!?]{2,}/g) || []).length;
  fakeScore += exclamations * 5;
  
  // Check text length (very short texts are suspicious as "news")
  if (text.length < 50) fakeScore += 10;
  
  // Normalize
  const totalSignals = fakeScore + realScore || 1;
  const realProbability = (realScore + 30) / (totalSignals + 60); // bias toward uncertain
  
  const score = clamp(Math.round(realProbability * 100), 5, 95);
  
  return {
    score,
    classification: classify(score),
    method: 'heuristic'
  };
}

/**
 * Sleep utility
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = {
  clamp,
  computeCredibilityScore,
  classify,
  truncate,
  isHindi,
  heuristicTextAnalysis,
  sleep
};
