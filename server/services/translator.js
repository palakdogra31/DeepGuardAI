const fetch = require('node-fetch');
const { isHindi } = require('../utils/helpers');

const HF_API_URL = 'https://router.huggingface.co/hf-inference/models';
const HINDI_TO_EN_MODEL = 'Helsinki-NLP/opus-mt-hi-en';
const EN_TO_HINDI_MODEL = 'Helsinki-NLP/opus-mt-en-hi';

/**
 * Detect language and translate if needed
 */
async function detectAndTranslate(text) {
  const detectedLang = isHindi(text) ? 'hi' : 'en';
  
  if (detectedLang === 'en') {
    return { translatedText: text, originalLang: 'en', wasTranslated: false };
  }
  
  const translated = await translateText(text, 'hi', 'en');
  return {
    translatedText: translated,
    originalLang: 'hi',
    wasTranslated: true
  };
}

/**
 * Translate text between languages using Hugging Face Helsinki-NLP models
 */
async function translateText(text, sourceLang, targetLang) {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  
  if (!apiKey || apiKey.startsWith('hf_your')) {
    console.log('⚠️  No Hugging Face API key — translation unavailable');
    return text; // Return original text
  }
  
  const model = sourceLang === 'hi' ? HINDI_TO_EN_MODEL : EN_TO_HINDI_MODEL;
  
  try {
    const response = await fetch(`${HF_API_URL}/${model}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ inputs: text })
    });
    
    if (!response.ok) {
      console.warn('Translation API error:', response.status);
      return text;
    }
    
    const data = await response.json();
    
    if (Array.isArray(data) && data[0]?.translation_text) {
      return data[0].translation_text;
    }
    
    return text;
  } catch (err) {
    console.error('Translation error:', err.message);
    return text;
  }
}

/**
 * Translate results back to the original language
 */
async function translateResults(result, targetLang) {
  if (targetLang === 'en') return result;
  
  try {
    const translatedExplanation = await translateText(result.explanation, 'en', targetLang);
    return {
      ...result,
      explanation: translatedExplanation,
      originalExplanation: result.explanation
    };
  } catch (err) {
    return result;
  }
}

module.exports = { detectAndTranslate, translateText, translateResults };
