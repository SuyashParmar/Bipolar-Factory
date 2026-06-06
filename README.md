# 🔥 Link Roaster

Link Roaster is a full-stack Next.js application that lets users paste any URL (news article, landing page, startup blog, product page, etc.) and receive an AI-powered summary, a sarcastic roast, and a punchy one-line verdict. Past roasts are saved to a feed so anyone visiting can browse through recent burns, and each roast can be shared via a unique URL.

## 🚀 Features
- **URL Scraper**: Automatically fetches page metadata, titles, descriptions, and article text using `cheerio`.
- **Sarcastic AI Critic**: Uses Groq (Llama 3) to identify enterprise buzzwords, landing page tropes, and overhyped promises.
- **Graceful Fallbacks**: If a page blocks scrapers (e.g. Cloudflare) or has an invalid structure, the AI roasts the site based on the domain name, URL path, and the fact that it hid behind a firewall.
- **Dual-Mode Storage**:
  - **Local Mode (Zero Config)**: Saves roasts to a local `roasts.json` file. Perfect for quick testing without databases.
  - **Production Mode**: Connects to a PostgreSQL database (like Supabase, Neon, or Vercel Postgres) using a `DATABASE_URL`. The schema is auto-initialized on first run.
- **Link Sharing**: Copy button allows users to share a unique link (e.g., `?id=uuid`) directly to a specific roast.
- **Premium Aesthetics**: Styled with Vanilla CSS (CSS Modules) using a clean, light-green and white theme, micro-animations, and responsive layouts.

---

## 🛠️ Local Setup (Quick Start)

### 1. Install Dependencies
Make sure you have Node.js (v20+) installed. In the project directory, run:
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the root directory (you can copy `.env.example`):
```bash
cp .env.example .env
```
Open `.env` and add your **Groq API Key**:
```env
GROQ_API_KEY=your_groq_api_key_here
```
> [!TIP]
> You can generate a free Groq API Key in seconds from [console.groq.com](https://console.groq.com/keys).
> Keep `DATABASE_URL` empty to run the app in **Local Mode** (it will save roasts to `roasts.json` in your project folder automatically).

### 3. Run Development Server
Start the Next.js development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## ☁️ Deployment

This project is deployed using **Vercel** for the frontend and **Supabase** (PostgreSQL) for the database.

### Supabase Database
Because serverless functions on Vercel are stateless, the local `roasts.json` file is bypassed in production. Instead, a Supabase PostgreSQL database is connected. The schema automatically initializes on the first run.

### Vercel Hosting
The repository is linked to Vercel, which automatically builds and deploys the Next.js application. 
The following environment variables are securely configured in the Vercel project settings:
- `GROQ_API_KEY`: For generating the AI roasts.
- `DATABASE_URL`: The Supabase connection string (`postgresql://...`) used to store the feed.

---

## 🏗️ Tech Stack
- **Framework**: Next.js (App Router, JavaScript)
- **Styling**: Vanilla CSS (globals.css, CSS modules)
- **AI Core**: Groq SDK (`groq-sdk` with Llama 3)
- **Web Scraping**: Cheerio (`cheerio`)
- **Database Client**: Node Postgres (`pg`) & filesystem fallback in local mode
- **ID Generator**: UUID (`uuid`)
