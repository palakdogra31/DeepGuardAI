/**
 * API Client — Handles all backend communication
 */
const API = (() => {
  const BASE_URL = window.location.origin + '/api';

  async function request(endpoint, options = {}) {
    try {
      const url = `${BASE_URL}${endpoint}`;
      const response = await fetch(url, {
        ...options,
        headers: {
          ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
          ...options.headers,
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.message || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (err) {
      if (err.name === 'TypeError' && err.message.includes('fetch')) {
        throw new Error('Cannot connect to server. Make sure the backend is running on port 3000.');
      }
      throw err;
    }
  }

  return {
    /**
     * Analyze text content
     */
    async analyzeText(text, language = 'en') {
      return request('/analyze/text', {
        method: 'POST',
        body: JSON.stringify({ text, language }),
      });
    },

    /**
     * Analyze an image (file upload)
     */
    async analyzeImageFile(file, caption = '') {
      const formData = new FormData();
      formData.append('image', file);
      if (caption) formData.append('caption', caption);
      return request('/analyze/image', {
        method: 'POST',
        body: formData,
      });
    },

    /**
     * Analyze an image by URL
     */
    async analyzeImageUrl(url) {
      return request('/analyze/image', {
        method: 'POST',
        body: JSON.stringify({ url }),
      });
    },

    /**
     * Analyze a video (file upload)
     */
    async analyzeVideoFile(file) {
      const formData = new FormData();
      formData.append('video', file);
      return request('/analyze/video', {
        method: 'POST',
        body: formData,
      });
    },

    /**
     * Analyze a video by URL
     */
    async analyzeVideoUrl(url) {
      return request('/analyze/video', {
        method: 'POST',
        body: JSON.stringify({ url }),
      });
    },

    /**
     * Get analysis history
     */
    async getHistory(type = null, limit = 50, offset = 0) {
      let endpoint = `/history?limit=${limit}&offset=${offset}`;
      if (type) endpoint += `&type=${type}`;
      return request(endpoint);
    },

    /**
     * Delete a single history item
     */
    async deleteHistoryItem(id) {
      return request(`/history/${id}`, { method: 'DELETE' });
    },

    /**
     * Clear all history
     */
    async clearHistory() {
      return request('/history', { method: 'DELETE' });
    },

    /**
     * Health check
     */
    async healthCheck() {
      return request('/health');
    },
  };
})();
