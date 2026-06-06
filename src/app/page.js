'use client';

import { useState, useEffect, useRef } from 'react';

const LOADING_MESSAGES = [
  "Firing up the URL roaster...",
  "Scraping the landing page...",
  "Seasoning the text with salt...",
  "Scanning for enterprise jargon...",
  "Preheating the sarcasm generator...",
  "Analyzing questionable marketing claims...",
  "Brewing some fresh, hot tea...",
  "Consulting the AI dictionary of insults...",
  "Simmering the corporate fluff...",
  "Formulating a devastating verdict..."
];

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [currentRoast, setCurrentRoast] = useState(null);
  const [recentRoasts, setRecentRoasts] = useState([]);
  const [error, setError] = useState('');
  const [copySuccess, setCopySuccess] = useState(false);
  const [copyTextSuccess, setCopyTextSuccess] = useState(false);
  const roastCardRef = useRef(null);

  // 1. Fetch recent roasts on mount and check for shared ID
  useEffect(() => {
    fetchRecentRoasts();

    // Check for '?id=...' in URL on load
    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('id');
    if (sharedId) {
      fetchSingleRoast(sharedId);
    }
  }, []);

  // 2. Rotate loading messages
  useEffect(() => {
    let interval;
    if (loading) {
      interval = setInterval(() => {
        setLoadingMsgIdx((prev) => (prev + 1) % LOADING_MESSAGES.length);
      }, 2200);
    } else {
      setLoadingMsgIdx(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const fetchRecentRoasts = async () => {
    try {
      const res = await fetch('/api/recent');
      if (res.ok) {
        const data = await res.json();
        setRecentRoasts(data);
      }
    } catch (err) {
      console.error('Error fetching recent roasts:', err);
    }
  };

  const fetchSingleRoast = async (id) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/roast?id=${id}`);
      if (res.ok) {
        const data = await res.json();
        setCurrentRoast(data);
        // Scroll to roast card once loaded
        setTimeout(() => {
          roastCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 300);
      } else {
        setError('Shared roast not found. Try pasting your own URL below!');
      }
    } catch (err) {
      setError('Could not load the shared roast.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError('');
    setCurrentRoast(null);

    // Basic client side URL normalization
    let targetUrl = url.trim();
    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = 'https://' + targetUrl;
    }

    try {
      const res = await fetch('/api/roast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong.');
      }

      setCurrentRoast(data);
      
      // Update share query param without refreshing page
      const newUrl = `${window.location.origin}${window.location.pathname}?id=${data.id}`;
      window.history.pushState({ path: newUrl }, '', newUrl);

      // Prepend to recent feed if not already there
      setRecentRoasts((prev) => {
        const filtered = prev.filter((r) => r.id !== data.id);
        return [data, ...filtered];
      });

      // Clear input
      setUrl('');

      // Scroll to roast card
      setTimeout(() => {
        roastCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 200);

    } catch (err) {
      setError(err.message || 'Scraping/roasting failed. Please check the URL.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    if (!currentRoast) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}?id=${currentRoast.id}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    });
  };

  const handleCopyText = () => {
    if (!currentRoast) return;
    const textToCopy = `Roast of ${currentRoast.title} (${getCleanDomain(currentRoast.url)})\n\nSummary: ${currentRoast.summary}\n\nRoast: ${currentRoast.roast}\n\nVerdict: "${currentRoast.verdict}"\n\nRoasted by Link Roaster 🔥`;
    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopyTextSuccess(true);
      setTimeout(() => setCopyTextSuccess(false), 2000);
    });
  };

  const handleSelectRoast = (roast) => {
    setCurrentRoast(roast);
    const newUrl = `${window.location.origin}${window.location.pathname}?id=${roast.id}`;
    window.history.pushState({ path: newUrl }, '', newUrl);
    
    setTimeout(() => {
      roastCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch (e) {
      return '';
    }
  };

  const getCleanDomain = (urlString) => {
    try {
      return new URL(urlString).hostname;
    } catch (e) {
      return urlString;
    }
  };

  return (
    <div className="app-wrapper">
      {/* 1. Sticky Navigation Header */}
      <header className="main-header">
        <div className="container header-content">
          <div className="logo-wrapper">
            <div className="logo-icon">🔥</div>
            <span>Link<span className="logo-accent">Roaster</span></span>
          </div>
          {recentRoasts.length > 0 && (
            <div className="header-stats">
              ⚡ {recentRoasts.length} website{recentRoasts.length > 1 ? 's' : ''} scorched
            </div>
          )}
        </div>
      </header>

      {/* 2. Main Body Content */}
      <main className="container flex-1">
        
        {/* Hero Banner */}
        <section className="hero-section animate-fade-in">
          <h1 className="hero-title">
            The AI Critic for <br/>
            <span style={{ color: 'var(--primary)', position: 'relative' }}>
              Websites & Links
            </span>
          </h1>
          <p className="hero-subtitle">
            Paste any link—product landing pages, blogs, news feeds, or tech startups. 
            Get a sharp summary, a spicy critique, and a devastating verdict.
          </p>

          {/* Form Card */}
          <div className="roast-form-wrapper">
            <form onSubmit={handleSubmit} className="card">
              <div className="input-group">
                <input
                  type="text"
                  placeholder="Paste URL (e.g. google.com, startup.io...)"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  disabled={loading}
                  className="url-input"
                  required
                />
                <button type="submit" disabled={loading} className="btn-roast">
                  {loading ? 'Roasting...' : 'Roast It! 🔥'}
                </button>
              </div>
              
              {error && (
                <div style={{
                  marginTop: '16px',
                  color: '#b71c1c',
                  background: '#ffebee',
                  padding: '12px 20px',
                  borderRadius: '99px',
                  fontSize: '0.9rem',
                  fontWeight: '500',
                  textAlign: 'left',
                  border: '1px solid #ffcdd2'
                }}>
                  ⚠️ {error}
                </div>
              )}
            </form>
          </div>
        </section>

        {/* 3. Loader State */}
        {loading && (
          <div className="loading-wrapper animate-fade-in" style={{ margin: '40px 0' }}>
            <div className="loader-pot">
              🍲
              <span className="steam-bubble">💨</span>
              <span className="steam-bubble">💨</span>
              <span className="steam-bubble">💨</span>
            </div>
            <div className="loading-text">Brewing the Roast</div>
            <div className="loading-subtext">{LOADING_MESSAGES[loadingMsgIdx]}</div>
          </div>
        )}

        {/* 4. Active Roast Display Card */}
        {currentRoast && !loading && (
          <section ref={roastCardRef} className="result-section">
            <div className="card result-card animate-fade-in">
              <div className="result-header">
                <div className="favicon-container">
                  {currentRoast.favicon ? (
                    <img 
                      src={currentRoast.favicon} 
                      alt="favicon" 
                      className="favicon-img"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = `https://www.google.com/s2/favicons?domain=${getCleanDomain(currentRoast.url)}&sz=64`;
                      }}
                    />
                  ) : (
                    <span>🌐</span>
                  )}
                </div>
                <div className="result-title-group">
                  <h2 className="result-title" title={currentRoast.title}>
                    {currentRoast.title}
                  </h2>
                  <a 
                    href={currentRoast.url} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="result-url"
                  >
                    {getCleanDomain(currentRoast.url)} ↗
                  </a>
                </div>
              </div>

              {/* Summary Block */}
              <div className="result-label">📄 What is it?</div>
              <div className="summary-box">
                <p className="summary-text">{currentRoast.summary}</p>
              </div>

              {/* Roast Block */}
              <div className="result-label">🔥 The Roast</div>
              <div className="roast-box">
                <div className="roast-text">
                  {currentRoast.roast.split('\n\n').map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </div>

              {/* Verdict Block */}
              <div className="verdict-box animate-pulse-scale">
                <span className="verdict-badge">Verdict</span>
                <p className="verdict-text">"{currentRoast.verdict}"</p>
              </div>

              {/* Actions */}
              <div className="result-actions">
                <button onClick={handleCopyText} className="btn-secondary">
                  <span>{copyTextSuccess ? 'Copied Text! 📝' : '📝 Copy Text'}</span>
                </button>
                <button onClick={handleCopyLink} className="btn-secondary">
                  <span>{copySuccess ? 'Copied Link! ✅' : '🔗 Share Roast'}</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* 5. Recent Roasts Feed Section */}
        <section className="feed-section">
          <div className="feed-header">
            <h3 className="feed-title">
              <span>📰</span> Recent Submissions
            </h3>
          </div>

          {recentRoasts.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '60px 40px',
              border: '2px dashed var(--border)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--text-muted)'
            }}>
              <p style={{ fontSize: '1.2rem', fontWeight: '600', marginBottom: '8px' }}>No website roasted yet.</p>
              <p style={{ fontSize: '0.95rem' }}>Be the first to burn a URL above!</p>
            </div>
          ) : (
            <div className="feed-grid">
              {recentRoasts.map((roast) => (
                <div 
                  key={roast.id} 
                  onClick={() => handleSelectRoast(roast)}
                  className="card feed-card animate-fade-in"
                >
                  <div>
                    <div className="feed-card-header">
                      <div className="feed-favicon">
                        {roast.favicon ? (
                          <img 
                            src={roast.favicon} 
                            alt="" 
                            className="feed-favicon-img"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = `https://www.google.com/s2/favicons?domain=${getCleanDomain(roast.url)}&sz=64`;
                            }}
                          />
                        ) : (
                          <span>🌐</span>
                        )}
                      </div>
                      <div className="feed-title-group">
                        <h4 className="feed-card-title" title={roast.title}>
                          {roast.title}
                        </h4>
                        <span className="feed-card-domain">
                          {getCleanDomain(roast.url)}
                        </span>
                      </div>
                    </div>
                    
                    <p className="feed-card-body">
                      {roast.roast}
                    </p>
                  </div>

                  <div className="feed-card-footer">
                    <span className="feed-card-verdict" title={roast.verdict}>
                      "{roast.verdict}"
                    </span>
                    <span className="feed-card-date">
                      {formatDate(roast.created_at)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </main>

      {/* 6. Footer Credits */}
      <footer className="main-footer">
        <div className="container">
          <p>Link Roaster © 2026. Keep it crispy.</p>
          <p className="footer-credits">
            Powered by Groq API (Llama 3) • Built with Next.js, Vanilla CSS, & JavaScript
          </p>
        </div>
      </footer>
    </div>
  );
}
