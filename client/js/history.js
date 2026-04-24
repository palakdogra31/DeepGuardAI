/**
 * History Module — Handles history sidebar and data
 */
const History = (() => {
  let currentFilter = 'all';

  function init() {
    const sidebar = document.getElementById('history-sidebar');
    const overlay = document.getElementById('history-overlay');
    const toggleBtn = document.getElementById('btn-history-toggle');
    const closeBtn = document.getElementById('btn-close-history');
    const clearBtn = document.getElementById('btn-clear-history');
    const filterBtns = document.querySelectorAll('.filter-btn');

    toggleBtn?.addEventListener('click', () => toggleSidebar());
    closeBtn?.addEventListener('click', () => closeSidebar());
    overlay?.addEventListener('click', () => closeSidebar());
    clearBtn?.addEventListener('click', handleClearHistory);

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        loadHistory();
      });
    });
  }

  function toggleSidebar() {
    const sidebar = document.getElementById('history-sidebar');
    const overlay = document.getElementById('history-overlay');

    if (sidebar.classList.contains('hidden')) {
      sidebar.classList.remove('hidden');
      overlay.classList.remove('hidden');
      loadHistory();
    } else {
      closeSidebar();
    }
  }

  function closeSidebar() {
    const sidebar = document.getElementById('history-sidebar');
    const overlay = document.getElementById('history-overlay');
    sidebar.classList.add('hidden');
    overlay.classList.add('hidden');
  }

  async function loadHistory() {
    const listEl = document.getElementById('history-list');

    try {
      const filterType = currentFilter === 'all' ? null : currentFilter;
      const data = await API.getHistory(filterType);

      if (!data.results || data.results.length === 0) {
        listEl.innerHTML = `
          <div class="history-empty">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12 6 12 12 16 14"/>
            </svg>
            <p>No analyses yet</p>
          </div>
        `;
        return;
      }

      listEl.innerHTML = data.results.map(item => {
        const classLower = (item.classification || '').toLowerCase();
        const timestamp = new Date(item.created_at).toLocaleString();
        const typeIcons = {
          text: '📝',
          image: '🖼️',
          video: '🎬'
        };

        return `
          <div class="history-item" data-id="${item.id}" onclick="History.showHistoryItem('${item.id}')">
            <div class="history-item-header">
              <span class="history-item-type">${typeIcons[item.type] || '📄'} ${item.type}</span>
              <span class="history-item-score ${classLower}">${item.score}% ${item.classification}</span>
            </div>
            <div class="history-item-preview">${escapeHtml(item.input_preview)}</div>
            <div class="history-item-date">${timestamp}</div>
          </div>
        `;
      }).join('');

    } catch (err) {
      listEl.innerHTML = `
        <div class="history-empty">
          <p>Could not load history</p>
          <p style="font-size: 11px; margin-top: 8px; opacity: 0.5;">${escapeHtml(err.message)}</p>
        </div>
      `;
    }
  }

  async function showHistoryItem(id) {
    try {
      const data = await API.getHistory();
      const item = data.results.find(r => r.id === id);

      if (item) {
        closeSidebar();
        UI.showResults({
          score: item.score,
          classification: item.classification,
          explanation: item.explanation,
          method: item.metadata?.method || 'unknown',
          model: item.metadata?.model || 'unknown',
          confidence: item.score / 100,
          references: item.references || [],
          factChecks: [],
          language: item.language,
          wasTranslated: item.metadata?.wasTranslated || false,
          details: item.metadata || {}
        });
      }
    } catch (err) {
      UI.showToast('Failed to load analysis details', 'error');
    }
  }

  async function handleClearHistory() {
    if (!confirm('Are you sure you want to clear all analysis history?')) return;

    try {
      await API.clearHistory();
      loadHistory();
      UI.showToast('History cleared', 'success');
    } catch (err) {
      UI.showToast('Failed to clear history', 'error');
    }
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
  }

  return {
    init,
    toggleSidebar,
    closeSidebar,
    loadHistory,
    showHistoryItem,
  };
})();
