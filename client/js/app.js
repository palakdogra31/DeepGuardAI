/**
 * DeepGuard AI — Main Application Logic
 */
document.addEventListener('DOMContentLoaded', () => {
  // Initialize modules
  UI.init();
  History.init();

  // State
  let selectedImageFile = null;
  let selectedVideoFile = null;
  let currentLang = 'en';

  // === Tab switching ===
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      tabBtns.forEach(b => b.classList.remove('active'));
      tabPanels.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`panel-${tab}`).classList.add('active');
    });
  });

  // === Language switch ===
  const langBtns = document.querySelectorAll('.lang-btn');
  langBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      langBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentLang = btn.dataset.lang;
    });
  });

  // === Text input ===
  const textInput = document.getElementById('text-input');
  textInput.addEventListener('input', () => {
    UI.updateCharCount(textInput.value.length);
  });

  // === Text analysis ===
  document.getElementById('btn-analyze-text').addEventListener('click', async () => {
    const text = textInput.value.trim();
    if (!text) {
      UI.showToast('Please enter some text to analyze', 'warning');
      return;
    }

    const stopLoading = UI.showLoading();

    try {
      const result = await API.analyzeText(text, currentLang);
      stopLoading();
      UI.showResults(result);
      UI.showToast(`Analysis complete: ${result.classification} (${result.score}%)`, 
        result.classification === 'Real' ? 'success' : 
        result.classification === 'Fake' ? 'error' : 'warning');
    } catch (err) {
      stopLoading();
      UI.showError(`Analysis failed: ${err.message}`);
    }
  });

  // === Drag and Drop Utilities ===
  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  // === Image upload ===
  const imageDropZone = document.getElementById('image-drop-zone');
  const imageFileInput = document.getElementById('image-file-input');
  const imageFileInfo = document.getElementById('image-file-info');
  const imageUrlInput = document.getElementById('image-url-input');

  imageDropZone.addEventListener('click', (e) => {
    // Only trigger if not clicking the label
    if (e.target.tagName !== 'LABEL') {
      imageFileInput.click();
    }
  });

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    imageDropZone.addEventListener(eventName, preventDefaults, false);
  });

  ['dragenter', 'dragover'].forEach(eventName => {
    imageDropZone.addEventListener(eventName, () => {
      imageDropZone.classList.add('drag-over');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    imageDropZone.addEventListener(eventName, () => {
      imageDropZone.classList.remove('drag-over');
    }, false);
  });

  imageDropZone.addEventListener('drop', (e) => {
    const files = e.dataTransfer.files;
    
    // Check if files were dropped
    if (files && files.length > 0) {
      if (files[0].type.startsWith('image/')) {
        selectedImageFile = files[0];
        imageUrlInput.value = ''; // Clear URL input
        imageFileInfo.textContent = `📎 ${files[0].name} (${formatFileSize(files[0].size)})`;
        return;
      }
    }
    
    // Check if image URL was dragged from another page
    const url = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
    if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
      imageUrlInput.value = url;
      selectedImageFile = null;
      imageFileInfo.textContent = '';
    }
  });

  imageFileInput.addEventListener('change', () => {
    if (imageFileInput.files.length > 0) {
      selectedImageFile = imageFileInput.files[0];
      imageUrlInput.value = ''; // Clear URL input
      imageFileInfo.textContent = `📎 ${selectedImageFile.name} (${formatFileSize(selectedImageFile.size)})`;
    }
  });

  // Clear file if URL is typed
  imageUrlInput.addEventListener('input', () => {
    if (imageUrlInput.value.trim() !== '') {
      selectedImageFile = null;
      imageFileInput.value = '';
      imageFileInfo.textContent = '';
    }
  });

  // === Image analysis ===
  document.getElementById('btn-analyze-image').addEventListener('click', async () => {
    const imageUrl = imageUrlInput.value.trim();

    if (!selectedImageFile && !imageUrl) {
      UI.showToast('Please upload an image or provide a URL', 'warning');
      return;
    }

    const stopLoading = UI.showLoading();

    try {
      let result;
      if (selectedImageFile) {
        result = await API.analyzeImageFile(selectedImageFile);
      } else {
        result = await API.analyzeImageUrl(imageUrl);
      }
      stopLoading();
      UI.showResults(result);
      UI.showToast(`Image analysis complete: ${result.classification}`, 
        result.classification === 'Real' ? 'success' : 
        result.classification === 'Fake' ? 'error' : 'warning');
    } catch (err) {
      stopLoading();
      UI.showError(`Image analysis failed: ${err.message}`);
    }
  });

  // === Video upload ===
  const videoDropZone = document.getElementById('video-drop-zone');
  const videoFileInput = document.getElementById('video-file-input');
  const videoFileInfo = document.getElementById('video-file-info');
  const videoUrlInput = document.getElementById('video-url-input');

  videoDropZone.addEventListener('click', (e) => {
    if (e.target.tagName !== 'LABEL') {
      videoFileInput.click();
    }
  });

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    videoDropZone.addEventListener(eventName, preventDefaults, false);
  });

  ['dragenter', 'dragover'].forEach(eventName => {
    videoDropZone.addEventListener(eventName, () => {
      videoDropZone.classList.add('drag-over');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    videoDropZone.addEventListener(eventName, () => {
      videoDropZone.classList.remove('drag-over');
    }, false);
  });

  videoDropZone.addEventListener('drop', (e) => {
    const files = e.dataTransfer.files;
    
    if (files && files.length > 0) {
      if (files[0].type.startsWith('video/')) {
        selectedVideoFile = files[0];
        videoUrlInput.value = ''; // Clear URL
        videoFileInfo.textContent = `📎 ${files[0].name} (${formatFileSize(files[0].size)})`;
        return;
      }
    }
    
    const url = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
    if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
      videoUrlInput.value = url;
      selectedVideoFile = null;
      videoFileInfo.textContent = '';
    }
  });

  videoFileInput.addEventListener('change', () => {
    if (videoFileInput.files.length > 0) {
      selectedVideoFile = videoFileInput.files[0];
      videoUrlInput.value = ''; // Clear URL
      videoFileInfo.textContent = `📎 ${selectedVideoFile.name} (${formatFileSize(selectedVideoFile.size)})`;
    }
  });

  // Clear file if URL is typed
  videoUrlInput.addEventListener('input', () => {
    if (videoUrlInput.value.trim() !== '') {
      selectedVideoFile = null;
      videoFileInput.value = '';
      videoFileInfo.textContent = '';
    }
  });

  // === Video analysis ===
  document.getElementById('btn-analyze-video').addEventListener('click', async () => {
    const videoUrl = document.getElementById('video-url-input').value.trim();

    if (!selectedVideoFile && !videoUrl) {
      UI.showToast('Please upload a video or provide a URL', 'warning');
      return;
    }

    const stopLoading = UI.showLoading();

    try {
      let result;
      if (selectedVideoFile) {
        result = await API.analyzeVideoFile(selectedVideoFile);
      } else {
        result = await API.analyzeVideoUrl(videoUrl);
      }
      stopLoading();
      UI.showResults(result);
      UI.showToast(`Video analysis complete: ${result.classification}`, 
        result.classification === 'Real' ? 'success' : 
        result.classification === 'Fake' ? 'error' : 'warning');
    } catch (err) {
      stopLoading();
      UI.showError(`Video analysis failed: ${err.message}`);
    }
  });

  // === New analysis button ===
  document.getElementById('btn-new-analysis').addEventListener('click', () => {
    UI.showNewAnalysis();
    // Reset inputs
    textInput.value = '';
    UI.updateCharCount(0);
    selectedImageFile = null;
    selectedVideoFile = null;
    imageFileInfo.textContent = '';
    videoFileInfo.textContent = '';
    document.getElementById('image-url-input').value = '';
    document.getElementById('video-url-input').value = '';
  });

  // === Keyboard shortcut ===
  textInput.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      document.getElementById('btn-analyze-text').click();
    }
  });

  // === Helpers ===
  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  // === Health check on load ===
  (async () => {
    try {
      await API.healthCheck();
      console.log('✅ Server connection established');
    } catch (err) {
      console.warn('⚠️ Server not reachable:', err.message);
    }
  })();
});
