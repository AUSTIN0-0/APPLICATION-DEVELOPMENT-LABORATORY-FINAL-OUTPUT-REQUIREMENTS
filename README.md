# 🚦 MMDA Traffic Incident Analytics Dashboard

A responsive, interactive traffic incident analytics dashboard built with plain **HTML / CSS / JavaScript** and **Chart.js**. Includes a **real-time live map panel** (bonus feature) using Leaflet.js + OpenStreetMap and Open-Meteo weather polling.

---

## 📸 Features

### Core Dashboard
| Feature | Detail |
|---|---|
| 📊 Bar chart | Incidents by city — filterable via dropdown |
| 🍩 Doughnut chart | Incident category breakdown (grouped) |
| 📈 Line chart | Daily incidents over time — filterable by date range |
| 🃏 3 KPI Cards | Total Records · Avg Lanes Blocked · Max Lanes Blocked |
| 🔍 Filters | City dropdown + Date From/To pickers + Reset button |
| 📋 Top 10 Table | Ranked incident types with inline bar indicators |
| 📱 Responsive | Works on mobile, tablet, and desktop |

### 🎁 Bonus — Real-Time Data Stream
| Feature | Detail |
|---|---|
| 🗺 Live Incident Map | Interactive Leaflet.js map of Metro Manila showing incident hotspots |
| 📍 Color-coded markers | Red = Accident · Yellow = Stalled · Blue = Road Works · Orange = Other |
| 🔗 Map filter sync | City dropdown filter also filters map markers |
| 🌤 Live weather | Temperature, Humidity, Wind Speed, Precipitation for Metro Manila |
| 🚦 Traffic context | Weather note explains how current conditions affect incident risk |
| ⏱ Auto-polling | Every **30 seconds** via `setInterval` |
| 🔴 Live indicators | API status dots + countdown timer + manual refresh button |
| 🆓 No API keys | Both Leaflet/OSM and Open-Meteo are completely free, no registration |

---

## 🌐 APIs & Libraries Used (Real-Time Bonus)

### 1. Leaflet.js + OpenStreetMap
- **Library:** `https://unpkg.com/leaflet@1.9.4/dist/leaflet.js`
- **Tiles:** `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`
- **Cost:** Free, no API key required
- **Usage:** Interactive dark-themed map with custom SVG circle markers sized by incident count

### 2. Open-Meteo Free Weather API
- **URL:** `https://api.open-meteo.com/v1/forecast`
- **Cost:** Free, no API key required, no registration
- **Data:** Current temperature, humidity, wind speed, precipitation for Metro Manila
- **Bonus:** Generates a traffic-relevant weather insight (e.g., "Heavy rain — expect flooding-related incidents")

### Polling Technique
```javascript
// Initial fetch on load
fetchAllLive();

// Re-fetch every 30 seconds
setInterval(fetchAllLive, 30000);
```

---

## 🗂 Project Structure

```
mmda-dashboard/
├── index.html    # Dashboard UI structure
├── style.css     # Dark theme styles + responsive layout + map styles
├── app.js        # Chart logic + Leaflet map + real-time polling
├── data.json     # MMDA incident dataset
└── README.md     # This file
```

---

## 🚀 Running Locally

> ⚠️ You **must** use a local server. Opening `index.html` via `file://` blocks `fetch()` calls.

### Option 1 — Python (recommended)
```bash
cd mmda-dashboard
python -m http.server 8080
```
Open: **http://localhost:8080**

### Option 2 — Node.js
```bash
npx serve .
```

### Option 3 — VS Code Live Server
Install **Live Server** extension → right-click `index.html` → **Open with Live Server**

---

## 🌐 Free Deployment

### Netlify (drag & drop — 60 seconds)
1. Go to [netlify.com](https://netlify.com) → sign up free
2. Drag the `mmda-dashboard/` folder onto the dashboard
3. Get your live URL instantly ✅

### GitHub Pages
1. Push to a GitHub repo
2. **Settings → Pages → Source:** `main` branch, root `/`
3. Live URL: `https://<username>.github.io/<repo-name>`

### Vercel
```bash
npm i -g vercel && vercel
```

### Render
1. Push to GitHub → [render.com](https://render.com) → New Static Site → Deploy

---

## 📦 data.json Format

```json
{
  "total": 17312,
  "avg": 1.09,
  "max": 6.0,
  "cities": ["Quezon City", "Mandaluyong", ...],
  "city_values": [9129.0, 3217.0, ...],
  "types": ["VEHICULAR ACCIDENT", ...],
  "type_values": [11775.0, ...],
  "dates": ["2018-08-20", ...],
  "date_values": [18.0, ...]
}
```

---

## 🛠 Tech Stack

| Layer | Technology | Cost |
|---|---|---|
| Frontend | HTML / CSS / JavaScript | Free |
| Charts | Chart.js (CDN) | Free |
| Map | Leaflet.js + OpenStreetMap | Free, no key |
| Weather | Open-Meteo REST API | Free, no key |
| Fonts | Google Fonts (CDN) | Free |
| Deployment | Netlify / GitHub Pages / Vercel | Free |

**No frameworks. No build tools. No API keys. No installs required.**

---

## 👨‍💻 Author
Built for MMDA Traffic Engineering Center — NCR Incident Monitoring data visualization requirement.

# MMDA Traffic Incident Analytics — AI Integration Guide
## Part 4: AI / SDK Integration

---

## What Was Added

An **AI-powered insight panel** integrated into the existing dashboard using:
- **AI Tool**: Groq API (free tier — no credit card required)
- **Model**: `llama-3.1-8b-instant` (Llama 3.1 8B via Groq's fast inference)
- **Feature**: "Generate AI Insight" button + multi-turn Q&A follow-ups

---

## How to Integrate (Step-by-Step)

### Step 1: Get Your Free Groq API Key
1. Go to https://console.groq.com
2. Sign up with Google or GitHub (free, no credit card)
3. Click **API Keys → Create API Key**
4. Copy the key (starts with `gsk_...`)

### Step 2: Add Files to Your Project

Your project folder should look like:
```
mmda-dashboard/
├── index.html       ← your existing file
├── style.css        ← your existing file
├── app.js           ← your existing file
├── data.json        ← your existing file
├── ai-insight.js    ← NEW: add this file
```

### Step 3: Paste Your API Key

In `ai-insight.js`, find line 12 and replace the placeholder:
```js
const GROQ_API_KEY = 'YOUR_GROQ_API_KEY_HERE';
// Change to:
const GROQ_API_KEY = 'gsk_xxxxxxxxxxxxxxxxxxxxxxxx';
```

### Step 4: Update `index.html`

**A) Add the CSS link** (in `<head>`, after your existing `style.css` link):
```html
<link rel="stylesheet" href="ai-panel.css">
```

Or simply copy the contents of `ai-panel.css` and paste them at the **bottom** of your existing `style.css`.

**B) Add the AI panel HTML** — copy the contents of `ai-panel.html` and paste it in `index.html` **between the `rt-section` closing tag and the `toolbar` div**:

```html
  </div><!-- end rt-section -->

  <!-- PASTE ai-panel.html CONTENTS HERE -->

  <!-- FILTERS -->
  <div class="toolbar">
```

**C) Add the AI script** (in `index.html`, add before the closing `</body>` tag):
```html
  <script src="app.js"></script>
  <script src="ai-insight.js"></script>  <!-- ADD THIS LINE -->
</body>
```

### Step 5: Update `ai-insight.js` — Show Prompt in Details Panel

Add this line inside `generateAIInsight()`, right after `const summary = buildDataSummary(RAW);`:

```js
// Show the exact prompt in the transparency details panel
const promptPreview = document.getElementById('aiPromptPreview');
if (promptPreview) {
  promptPreview.textContent = 
    'SYSTEM:\n' + buildSystemPrompt() + 
    '\n\nUSER:\n' + buildUserPrompt(summary);
}
```

---

## What the AI Feature Does

| Aspect | Details |
|--------|---------|
| **Button** | "✦ Generate AI Insight from Dataset" |
| **Data sent** | Total records, date range, avg lanes blocked, top 5 cities, top 5 incident types, daily averages, peak day |
| **AI output** | Executive summary + 3 key findings + 2 actionable recommendations |
| **Follow-up Q&A** | Multi-turn chat using conversation history (bonus feature) |
| **Model** | LLaMA 3 8B via Groq (free, ~500ms response time) |
| **Prompt strategy** | System role + structured data block + chain-of-thought formatting |

---

## AI Integration Summary (100–150 words for report)

**Which AI tool**: Groq API (free tier) using the `llama-3.1-8b-instant` model — a fast, free LLM inference service that requires no credit card.

**What the feature does**: A "Generate AI Insight" button collects real metrics from the loaded MMDA dataset (total incidents, city breakdowns, incident type distributions, peak days, average lanes blocked) and sends them to the Groq API. The AI returns a professional traffic safety analysis including an executive summary, three key findings, and two actionable recommendations for city planners. A multi-turn Q&A interface then allows users to ask follow-up questions about the data, with the AI maintaining conversation context across turns.

**Prompt strategy**: A system prompt establishes the AI as a Metro Manila traffic analyst. The user prompt injects actual dataset values — not placeholders — ensuring the output is grounded in real data.

---

## Bonus: Multi-Turn Chain-of-Thought

The Q&A panel implements **multi-turn conversation** by storing `aiConversationHistory` and appending each exchange. Example follow-ups:
- "Which city needs the most urgent intervention?"
- "What policy changes would reduce accidents most?"
- "Is the peak day pattern related to weekdays or weekends?"

Each follow-up includes the full dataset summary again as context, ensuring the AI never loses sight of the data.

---

## Deployment Notes

When deploying to Vercel/Netlify, **do not commit your API key to GitHub**.
Instead, use environment variables:

1. In Vercel/Netlify dashboard → Environment Variables → Add `GROQ_API_KEY`
2. Create a simple serverless function `/api/insight.js` that proxies the request

For this academic project, it is acceptable to use the key directly in the JS file for demo purposes, but **do not share the repository publicly with the key inside it**.

---

## Free Tools Used

| Tool | Purpose | Cost |
|------|---------|------|
| Groq API | LLM inference (LLaMA 3) | Free tier — 6,000 tokens/min |
| llama-3.1-8b-instant | Language model | Free via Groq |
| OpenStreetMap | Map tiles | Free, no key |
| Open-Meteo | Weather data | Free, no key |
| Leaflet.js | Interactive map | Free, open source |
| Chart.js | Charts | Free, open source |
| Vercel/Netlify | Hosting | Free tier |
