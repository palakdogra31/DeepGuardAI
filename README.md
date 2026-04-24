# DeepGuard AI — Fake News Detection System

An AI-powered full-stack application that detects fake news, manipulated images, and deepfake videos using machine learning models and fact-checking databases.

![DeepGuard AI](https://img.shields.io/badge/DeepGuard-AI-6C63FF?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=nodedotjs)
![License](https://img.shields.io/badge/License-MIT-00D2FF?style=for-the-badge)

## ✨ Features

- **Text Analysis** — NLP-based detection of fake/misleading text using AI models
- **Image Analysis** — Detects AI-generated and manipulated images
- **Video Analysis** — Frame extraction and multi-frame analysis for deepfakes
- **Fact Checking** — Integration with Google Fact Check Tools API
- **Multilingual** — Supports English and Hindi with auto-translation
- **History Tracking** — SQLite-backed analysis history with search and filtering
- **Chrome Extension** — Real-time credibility badges on news websites
- **Premium UI** — Dark glassmorphism design with animated gauges and micro-animations

## 🚀 Quick Start

### Prerequisites
- **Node.js** 18 or higher
- **npm** (comes with Node.js)
- **ffmpeg** (optional, for video analysis)

### 1. Clone and Install

```bash
cd deepfake
cd server
npm install
```

### 2. Configure API Keys

Copy the environment template and add your API keys:

```bash
cp ../.env.example ../.env
```

Edit `.env` with your keys:
- **Hugging Face** (free): https://huggingface.co/settings/tokens
- **Google Fact Check** (free): https://console.cloud.google.com/
- **NewsData.io** (free): https://newsdata.io/

> **Note:** The app works without API keys using built-in heuristic analysis, but AI-powered features require valid keys.

### 3. Run the Server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## 📁 Project Structure

```
deepfake/
├── client/                     # Frontend (HTML/CSS/JS)
│   ├── index.html              # Main page
│   ├── css/styles.css          # Premium dark theme
│   └── js/
│       ├── app.js              # Main logic
│       ├── api.js              # API client
│       ├── ui.js               # UI rendering
│       └── history.js          # History sidebar
├── server/                     # Backend (Node.js/Express)
│   ├── server.js               # Entry point
│   ├── routes/
│   │   ├── analyze.js          # Analysis endpoints
│   │   └── history.js          # History CRUD
│   ├── services/
│   │   ├── textAnalyzer.js     # NLP text classification
│   │   ├── imageAnalyzer.js    # Image manipulation detection
│   │   ├── videoAnalyzer.js    # Video frame analysis
│   │   ├── factChecker.js      # Fact verification
│   │   └── translator.js      # Hindi ↔ English translation
│   ├── db/database.js          # SQLite setup
│   ├── middleware/upload.js    # File upload handling
│   └── utils/helpers.js        # Utilities
├── chrome-extension/           # Browser extension
│   ├── manifest.json
│   ├── popup.html/css/js
│   └── content.js              # Page credibility badge
├── .env.example                # Environment template
└── README.md
```

## 🔌 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `POST /api/analyze/text` | POST | Analyze text content |
| `POST /api/analyze/image` | POST | Analyze image (upload/URL) |
| `POST /api/analyze/video` | POST | Analyze video (upload/URL) |
| `GET /api/history` | GET | Get analysis history |
| `DELETE /api/history/:id` | DELETE | Delete analysis |
| `DELETE /api/history` | DELETE | Clear all history |
| `GET /api/health` | GET | Server health check |

## 🧩 Chrome Extension

1. Open `chrome://extensions/` in Chrome
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the `chrome-extension/` folder
5. The extension will show a credibility badge on news websites

## 🤖 AI Models Used

| Model | Purpose | Provider |
|-------|---------|----------|
| `roberta-base-openai-detector` | Text fake/real classification | Hugging Face |
| `umm-maybe/AI-image-detector` | AI-generated image detection | Hugging Face |
| `Helsinki-NLP/opus-mt-hi-en` | Hindi → English translation | Hugging Face |
| `Helsinki-NLP/opus-mt-en-hi` | English → Hindi translation | Hugging Face |

## 🚢 Deployment

### Docker (Recommended)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY . .
RUN cd server && npm ci --production
EXPOSE 3000
CMD ["node", "server/server.js"]
```

### Cloud Platforms
- **Render**: Connect repo, set env vars, deploy
- **Railway**: One-click deploy from GitHub
- **Vercel + Separate API**: Deploy frontend on Vercel, API on Render

## 📄 License

MIT License — feel free to use and modify.
