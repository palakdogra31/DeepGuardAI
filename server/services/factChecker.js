const fetch = require('node-fetch');

/**
 * Verify claims using Google Fact Check Tools API and NewsData.io
 */
async function checkFacts(text) {
  const results = {
    factChecks: [],
    relatedNews: [],
    sources: []
  };
  
  // Run fact-check queries in parallel
  const [googleResults, newsResults] = await Promise.allSettled([
    queryGoogleFactCheck(text),
    queryNewsData(text)
  ]);
  
  if (googleResults.status === 'fulfilled') {
    results.factChecks = googleResults.value;
    results.sources.push(...googleResults.value.map(fc => ({
      title: fc.title,
      url: fc.url,
      publisher: fc.publisher,
      rating: fc.rating
    })));
  }
  
  if (newsResults.status === 'fulfilled') {
    results.relatedNews = newsResults.value;
    results.sources.push(...newsResults.value.map(n => ({
      title: n.title,
      url: n.link,
      publisher: n.source,
      rating: 'Verified Source'
    })));
  }
  
  return results;
}

/**
 * Query Google Fact Check Tools API
 */
async function queryGoogleFactCheck(query) {
  const apiKey = process.env.GOOGLE_FACTCHECK_API_KEY;
  
  if (!apiKey || apiKey.startsWith('your_')) {
    console.log('⚠️  No Google Fact Check API key configured');
    return generateMockFactChecks(query);
  }
  
  try {
    // Extract key phrases for search (first 200 chars)
    const searchQuery = extractKeyPhrases(query);
    const url = `https://factchecktools.googleapis.com/v1alpha1/claims:search?query=${encodeURIComponent(searchQuery)}&key=${apiKey}&languageCode=en`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      console.warn('Google Fact Check API error:', response.status);
      return generateMockFactChecks(query);
    }
    
    const data = await response.json();
    
    if (!data.claims || data.claims.length === 0) {
      return [];
    }
    
    return data.claims.slice(0, 5).map(claim => ({
      claimText: claim.text || '',
      claimant: claim.claimant || 'Unknown',
      title: claim.claimReview?.[0]?.title || '',
      url: claim.claimReview?.[0]?.url || '',
      publisher: claim.claimReview?.[0]?.publisher?.name || '',
      rating: claim.claimReview?.[0]?.textualRating || 'Unrated',
      reviewDate: claim.claimReview?.[0]?.reviewDate || ''
    }));
  } catch (err) {
    console.error('Google Fact Check error:', err.message);
    return generateMockFactChecks(query);
  }
}

/**
 * Query NewsData.io for related news articles
 */
async function queryNewsData(query) {
  const apiKey = process.env.NEWSDATA_API_KEY;
  
  if (!apiKey || apiKey.startsWith('your_')) {
    console.log('⚠️  No NewsData API key configured');
    return [];
  }
  
  try {
    const searchTerms = extractKeyPhrases(query).substring(0, 100);
    const url = `https://newsdata.io/api/1/news?apikey=${apiKey}&q=${encodeURIComponent(searchTerms)}&language=en`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      console.warn('NewsData API error:', response.status);
      return [];
    }
    
    const data = await response.json();
    
    if (!data.results || data.results.length === 0) {
      return [];
    }
    
    return data.results.slice(0, 5).map(article => ({
      title: article.title || '',
      link: article.link || '',
      source: article.source_id || '',
      publishedAt: article.pubDate || '',
      description: (article.description || '').substring(0, 200)
    }));
  } catch (err) {
    console.error('NewsData error:', err.message);
    return [];
  }
}

/**
 * Extract key phrases from text for searching
 */
function extractKeyPhrases(text) {
  // Remove common stop words and extract meaningful phrases
  const stopWords = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'can', 'shall', 'to', 'of', 'in', 'for',
    'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through', 'during',
    'before', 'after', 'above', 'below', 'between', 'and', 'but', 'or',
    'not', 'no', 'nor', 'so', 'yet', 'this', 'that', 'these', 'those',
    'it', 'its', 'he', 'she', 'they', 'them', 'we', 'us', 'i', 'you'
  ]);
  
  const words = text
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !stopWords.has(w.toLowerCase()));
  
  return words.slice(0, 15).join(' ');
}

/**
 * Generate mock fact-check suggestions when API is unavailable
 */
function generateMockFactChecks(query) {
  // Provide general fact-checking resource links
  return [
    {
      claimText: 'Tip: Verify claims using reputable fact-checking organizations',
      claimant: '',
      title: 'Snopes - Fact Checking & Debunking',
      url: 'https://www.snopes.com/',
      publisher: 'Snopes',
      rating: 'Fact-Checking Resource'
    },
    {
      claimText: 'Tip: Cross-reference news with multiple credible sources',
      claimant: '',
      title: 'PolitiFact - Fact-checking US Politics',
      url: 'https://www.politifact.com/',
      publisher: 'PolitiFact',
      rating: 'Fact-Checking Resource'
    },
    {
      claimText: 'Tip: Check if the story has been covered by established media',
      claimant: '',
      title: 'Full Fact - UK Fact Check',
      url: 'https://fullfact.org/',
      publisher: 'Full Fact',
      rating: 'Fact-Checking Resource'
    }
  ];
}

module.exports = { checkFacts };
