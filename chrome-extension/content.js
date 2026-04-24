/**
 * DeepGuard AI — Content Script
 * Injects a floating badge on news pages showing credibility
 */
(function() {
  // Only run on pages with substantial text content
  const bodyText = document.body?.innerText || '';
  if (bodyText.length < 200) return;
  
  // Don't inject on social media, search engines, etc.
  const skipDomains = ['google.com', 'youtube.com', 'facebook.com', 'twitter.com', 'instagram.com', 'linkedin.com'];
  if (skipDomains.some(d => window.location.hostname.includes(d))) return;

  // Check if this looks like a news/article page
  const articleSelectors = ['article', '[role="article"]', '.post', '.article', '.story', '.entry-content'];
  const isArticlePage = articleSelectors.some(s => document.querySelector(s));
  
  if (!isArticlePage) return;

  // Extract article text
  let articleText = '';
  for (const selector of articleSelectors) {
    const el = document.querySelector(selector);
    if (el) {
      articleText = el.innerText.substring(0, 2000);
      break;
    }
  }

  if (articleText.length < 100) return;

  // Create floating badge
  const badge = document.createElement('div');
  badge.id = 'deepguard-badge';
  badge.innerHTML = `
    <div style="
      position: fixed;
      bottom: 20px;
      left: 20px;
      z-index: 999999;
      background: #111222;
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 12px;
      padding: 12px 16px;
      display: flex;
      align-items: center;
      gap: 10px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.4);
      font-family: -apple-system, sans-serif;
      cursor: pointer;
      transition: all 0.3s;
      max-width: 280px;
    " id="deepguard-widget">
      <div style="
        width: 36px;
        height: 36px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        font-weight: 800;
        flex-shrink: 0;
      " id="deepguard-icon">🔍</div>
      <div>
        <div style="font-size: 12px; font-weight: 600; color: #E8E9F3;" id="deepguard-status">Checking credibility...</div>
        <div style="font-size: 10px; color: #9395A5;" id="deepguard-detail">DeepGuard AI</div>
      </div>
      <button style="
        position: absolute;
        top: 4px;
        right: 8px;
        background: none;
        border: none;
        color: #5D5F72;
        cursor: pointer;
        font-size: 14px;
        line-height: 1;
      " id="deepguard-close">×</button>
    </div>
  `;

  document.body.appendChild(badge);

  // Close button
  document.getElementById('deepguard-close').addEventListener('click', (e) => {
    e.stopPropagation();
    badge.remove();
  });

  // Click to open full app
  document.getElementById('deepguard-widget').addEventListener('click', () => {
    window.open('http://localhost:3000', '_blank');
  });

  // Analyze the page
  (async () => {
    try {
      const response = await fetch('http://localhost:3000/api/analyze/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: articleText })
      });

      if (!response.ok) throw new Error('Failed');

      const data = await response.json();
      const icon = document.getElementById('deepguard-icon');
      const status = document.getElementById('deepguard-status');
      const detail = document.getElementById('deepguard-detail');
      const widget = document.getElementById('deepguard-widget');

      if (data.classification === 'Real') {
        icon.textContent = '✅';
        icon.style.background = 'rgba(0,230,118,0.15)';
        status.textContent = `${data.score}% Credible`;
        status.style.color = '#00E676';
        widget.style.borderColor = 'rgba(0,230,118,0.2)';
      } else if (data.classification === 'Fake') {
        icon.textContent = '⚠️';
        icon.style.background = 'rgba(255,82,82,0.15)';
        status.textContent = `${data.score}% Credible — Likely Fake`;
        status.style.color = '#FF5252';
        widget.style.borderColor = 'rgba(255,82,82,0.2)';
      } else {
        icon.textContent = '⚡';
        icon.style.background = 'rgba(255,183,77,0.15)';
        status.textContent = `${data.score}% Credible — Potentially Misleading`;
        status.style.color = '#FFB74D';
        widget.style.borderColor = 'rgba(255,183,77,0.2)';
      }

      detail.textContent = `Analyzed by DeepGuard AI • Click for details`;

    } catch (err) {
      const status = document.getElementById('deepguard-status');
      status.textContent = 'Server offline';
      const detail = document.getElementById('deepguard-detail');
      detail.textContent = 'Start DeepGuard server to analyze';
    }
  })();
})();
