/**
 * UI Module — Handles all DOM manipulation and rendering
 */
const UI = (() => {
  // Cache DOM elements
  const els = {};

  function init() {
    els.inputSection = document.getElementById('input-section');
    els.loadingSection = document.getElementById('loading-section');
    els.resultsSection = document.getElementById('results-section');
    els.loadingSteps = document.getElementById('loading-steps');
    els.progressBar = document.getElementById('progress-bar');
    els.gaugeFill = document.getElementById('gauge-fill');
    els.gaugeScore = document.getElementById('gauge-score');
    els.gaugeLabel = document.getElementById('gauge-label');
    els.gaugeSvg = document.getElementById('gauge-svg');
    els.scoreCard = document.getElementById('score-card');
    els.classificationBadge = document.getElementById('classification-badge');
    els.scoreMethod = document.getElementById('score-method');
    els.explanationText = document.getElementById('explanation-text');
    els.detailsGrid = document.getElementById('details-grid');
    els.referencesList = document.getElementById('references-list');
    els.toastContainer = document.getElementById('toast-container');
    els.charCount = document.getElementById('char-count');

    // Add gauge gradient
    addGaugeGradient();
  }

  function addGaugeGradient() {
    const svg = els.gaugeSvg;
    if (!svg) return;

    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
    gradient.setAttribute('id', 'gauge-gradient');
    gradient.setAttribute('x1', '0%');
    gradient.setAttribute('y1', '0%');
    gradient.setAttribute('x2', '100%');
    gradient.setAttribute('y2', '100%');

    const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop1.setAttribute('offset', '0%');
    stop1.setAttribute('stop-color', '#6C63FF');

    const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop2.setAttribute('offset', '100%');
    stop2.setAttribute('stop-color', '#00D2FF');

    gradient.appendChild(stop1);
    gradient.appendChild(stop2);
    defs.appendChild(gradient);
    svg.insertBefore(defs, svg.firstChild);
  }

  /**
   * Show loading state
   */
  function showLoading() {
    els.inputSection.classList.add('hidden');
    els.resultsSection.classList.add('hidden');
    els.loadingSection.classList.remove('hidden');

    // Animate progress
    let progress = 0;
    const steps = [
      'Preprocessing input content...',
      'Running AI classification models...',
      'Querying fact-check databases...',
      'Cross-referencing with verified sources...',
      'Generating credibility report...'
    ];

    let stepIndex = 0;
    const interval = setInterval(() => {
      progress = Math.min(progress + Math.random() * 15 + 5, 90);
      els.progressBar.style.width = `${progress}%`;

      if (stepIndex < steps.length) {
        els.loadingSteps.textContent = steps[stepIndex];
        stepIndex++;
      }
    }, 800);

    return () => {
      clearInterval(interval);
      els.progressBar.style.width = '100%';
    };
  }

  /**
   * Show results
   */
  function showResults(data) {
    els.loadingSection.classList.add('hidden');
    els.resultsSection.classList.remove('hidden');

    // Animate gauge
    animateGauge(data.score, data.classification);

    // Set classification badge
    const badge = els.classificationBadge;
    badge.textContent = data.classification;
    badge.className = `classification-badge ${data.classification.toLowerCase()}`;

    // Set score card class
    els.scoreCard.className = `result-card glass score-card ${data.classification.toLowerCase()}`;

    // Set method
    const methodDisplay = data.method === 'ai-model' ? `AI Model: ${data.model}` : 'Heuristic Analysis';
    els.scoreMethod.textContent = `Analyzed via ${methodDisplay}`;

    // Set explanation
    els.explanationText.textContent = data.explanation;

    // Set details
    renderDetails(data);

    // Set references
    renderReferences(data);

    // Update gauge color based on classification
    updateGaugeColor(data.classification);
  }

  function animateGauge(score, classification) {
    const circumference = 2 * Math.PI * 52; // r=52
    const offset = circumference - (score / 100) * circumference;

    // Reset
    els.gaugeFill.style.strokeDashoffset = circumference;
    els.gaugeScore.textContent = '0';

    // Animate after a tick
    requestAnimationFrame(() => {
      setTimeout(() => {
        els.gaugeFill.style.strokeDashoffset = offset;

        // Animate number
        animateNumber(els.gaugeScore, 0, score, 1500);
      }, 100);
    });
  }

  function animateNumber(element, start, end, duration) {
    const startTime = performance.now();

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (end - start) * eased);

      element.textContent = current;

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  }

  function updateGaugeColor(classification) {
    const svg = els.gaugeSvg;
    const gradient = svg.querySelector('#gauge-gradient');
    if (!gradient) return;

    const stops = gradient.querySelectorAll('stop');
    switch (classification) {
      case 'Real':
        stops[0].setAttribute('stop-color', '#00E676');
        stops[1].setAttribute('stop-color', '#00BFA5');
        break;
      case 'Fake':
        stops[0].setAttribute('stop-color', '#FF5252');
        stops[1].setAttribute('stop-color', '#FF1744');
        break;
      case 'Misleading':
        stops[0].setAttribute('stop-color', '#FFB74D');
        stops[1].setAttribute('stop-color', '#FF9800');
        break;
    }
  }

  function renderDetails(data) {
    const grid = els.detailsGrid;
    grid.innerHTML = '';

    const details = [];

    if (data.score !== undefined) {
      details.push({ label: 'Credibility Score', value: `${data.score}%` });
    }
    if (data.confidence !== undefined) {
      details.push({ label: 'Confidence', value: `${Math.round(data.confidence * 100)}%` });
    }
    if (data.method) {
      details.push({ label: 'Method', value: data.method === 'ai-model' ? 'AI Model' : 'Heuristic' });
    }
    if (data.language) {
      details.push({ label: 'Language', value: data.language === 'hi' ? 'Hindi' : 'English' });
    }
    if (data.wasTranslated) {
      details.push({ label: 'Translation', value: 'Hindi → English' });
    }
    if (data.details?.realProbability !== undefined) {
      details.push({ label: 'Real Probability', value: `${data.details.realProbability}%` });
    }
    if (data.details?.fakeProbability !== undefined) {
      details.push({ label: 'Fake Probability', value: `${data.details.fakeProbability}%` });
    }
    if (data.details?.framesAnalyzed) {
      details.push({ label: 'Frames Analyzed', value: data.details.framesAnalyzed });
    }

    details.forEach(d => {
      const item = document.createElement('div');
      item.className = 'detail-item';
      item.innerHTML = `
        <div class="detail-label">${d.label}</div>
        <div class="detail-value">${d.value}</div>
      `;
      grid.appendChild(item);
    });
  }

  function renderReferences(data) {
    const list = els.referencesList;
    list.innerHTML = '';

    const refs = [
      ...(data.references || []),
      ...(data.factChecks || []).map(fc => ({
        title: fc.title || fc.claimText,
        url: fc.url,
        publisher: fc.publisher,
        rating: fc.rating
      }))
    ];

    // Deduplicate
    const seen = new Set();
    const unique = refs.filter(r => {
      if (!r.title || seen.has(r.title)) return false;
      seen.add(r.title);
      return true;
    });

    if (unique.length === 0) {
      list.innerHTML = `
        <div class="no-references">
          <p>No matching fact-checks found. Consider verifying this content with reputable fact-checking organizations like Snopes, PolitiFact, or FullFact.</p>
        </div>
      `;
      return;
    }

    unique.forEach(ref => {
      const item = document.createElement('a');
      item.className = 'reference-item';
      item.href = ref.url || '#';
      item.target = '_blank';
      item.rel = 'noopener noreferrer';

      item.innerHTML = `
        <div class="reference-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
          </svg>
        </div>
        <div class="reference-content">
          <div class="reference-title">${escapeHtml(ref.title)}</div>
          <div class="reference-meta">
            <span>${escapeHtml(ref.publisher || 'External Source')}</span>
            ${ref.rating ? `<span class="reference-rating">${escapeHtml(ref.rating)}</span>` : ''}
          </div>
        </div>
      `;

      list.appendChild(item);
    });
  }

  /**
   * Show new analysis view
   */
  function showNewAnalysis() {
    els.resultsSection.classList.add('hidden');
    els.loadingSection.classList.add('hidden');
    els.inputSection.classList.remove('hidden');

    // Reset gauge
    const circumference = 2 * Math.PI * 52;
    els.gaugeFill.style.strokeDashoffset = circumference;
    els.gaugeScore.textContent = '0';
  }

  /**
   * Show error
   */
  function showError(message) {
    els.loadingSection.classList.add('hidden');
    els.inputSection.classList.remove('hidden');
    showToast(message, 'error');
  }

  /**
   * Toast notification
   */
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span class="toast-message">${escapeHtml(message)}</span>`;

    els.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 5000);
  }

  /**
   * Update character count
   */
  function updateCharCount(count) {
    if (els.charCount) {
      els.charCount.textContent = `${count.toLocaleString()} characters`;
    }
  }

  /**
   * Escape HTML
   */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
  }

  return {
    init,
    showLoading,
    showResults,
    showNewAnalysis,
    showError,
    showToast,
    updateCharCount,
  };
})();
