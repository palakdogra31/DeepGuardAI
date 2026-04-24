const API_BASE = 'http://localhost:3000/api';

// DOM elements
const textInput = document.getElementById('ext-text');
const btnAnalyze = document.getElementById('btn-ext-analyze');
const btnScanPage = document.getElementById('btn-scan-page');
const btnReset = document.getElementById('btn-ext-reset');
const inputView = document.getElementById('input-view');
const loadingView = document.getElementById('loading-view');
const resultView = document.getElementById('result-view');
const scoreEl = document.getElementById('ext-score');
const badgeEl = document.getElementById('ext-badge');
const explanationEl = document.getElementById('ext-explanation');

// Scan page — extract text from active tab
btnScanPage.addEventListener('click', async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: () => {
        // Extract article text
        const selectors = ['article', '[role="main"]', 'main', '.post-content', '.article-body', '.entry-content'];
        let text = '';
        
        for (const selector of selectors) {
          const el = document.querySelector(selector);
          if (el) {
            text = el.innerText;
            break;
          }
        }
        
        if (!text) {
          text = document.body.innerText;
        }
        
        // Trim to reasonable length
        return text.substring(0, 3000);
      }
    });
    
    if (results && results[0]?.result) {
      textInput.value = results[0].result;
    }
  } catch (err) {
    textInput.value = 'Could not extract page text. Please paste content manually.';
  }
});

// Analyze button
btnAnalyze.addEventListener('click', async () => {
  const text = textInput.value.trim();
  if (!text) return;
  
  // Show loading
  inputView.classList.add('hidden');
  loadingView.classList.remove('hidden');
  resultView.classList.add('hidden');
  
  try {
    const response = await fetch(`${API_BASE}/analyze/text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    
    if (!response.ok) throw new Error('Analysis failed');
    
    const data = await response.json();
    
    // Show results
    loadingView.classList.add('hidden');
    resultView.classList.remove('hidden');
    
    const classLower = data.classification.toLowerCase();
    scoreEl.textContent = `${data.score}%`;
    scoreEl.className = `result-score ${classLower}`;
    badgeEl.textContent = data.classification;
    badgeEl.className = `result-badge ${classLower}`;
    explanationEl.textContent = data.explanation;
    
  } catch (err) {
    loadingView.classList.add('hidden');
    inputView.classList.remove('hidden');
    alert('Analysis failed. Make sure the DeepGuard server is running at localhost:3000');
  }
});

// Reset button
btnReset.addEventListener('click', () => {
  resultView.classList.add('hidden');
  inputView.classList.remove('hidden');
  textInput.value = '';
});
