import { NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import * as cheerio from 'cheerio';
import { saveRoast, getRoastById } from '@/lib/db';

// Disable caching for this API route
export const revalidate = 0;

const rateLimitMap = new Map();

export async function POST(request) {
  try {
    // Basic IP-based Rate Limiting (5 requests per minute)
    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
    const now = Date.now();
    if (rateLimitMap.has(ip)) {
      const { count, lastReset } = rateLimitMap.get(ip);
      if (now - lastReset > 60000) { 
        rateLimitMap.set(ip, { count: 1, lastReset: now });
      } else if (count >= 5) {
        return NextResponse.json({ error: 'Whoa there, speedster! You can only roast 5 links per minute. Give it a rest.' }, { status: 429 });
      } else {
        rateLimitMap.set(ip, { count: count + 1, lastReset });
      }
    } else {
      rateLimitMap.set(ip, { count: 1, lastReset: now });
    }

    const { url } = await request.json();

    if (!url) {
      return NextResponse.json({ error: 'URL is required.' }, { status: 400 });
    }

    // Validate URL format
    let targetUrl;
    try {
      targetUrl = new URL(url);
    } catch (e) {
      return NextResponse.json({ error: 'Please enter a valid URL (including http:// or https://).' }, { status: 400 });
    }

    let title = targetUrl.hostname;
    let description = '';
    let pageText = '';
    let favicon = `https://www.google.com/s2/favicons?domain=${targetUrl.hostname}&sz=64`;
    let scrapedSuccessfully = false;

    // 1. Attempt Scraping
    try {
      const response = await fetch(targetUrl.toString(), {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
        },
        signal: AbortSignal.timeout(10000) // 10 second timeout
      });

      if (response.ok) {
        const html = await response.text();
        const $ = cheerio.load(html);

        // Extract Title
        title = $('title').text().trim() || 
                $('meta[property="og:title"]').attr('content')?.trim() || 
                targetUrl.hostname;

        // Extract Description
        description = $('meta[name="description"]').attr('content')?.trim() || 
                      $('meta[property="og:description"]').attr('content')?.trim() || 
                      '';

        // Extract Favicon from DOM if present
        const iconHref = $('link[rel="shortcut icon"]').attr('href') || 
                         $('link[rel="icon"]').attr('href') || 
                         $('link[rel="apple-touch-icon"]').attr('href') || 
                         '';
        if (iconHref) {
          try {
            favicon = new URL(iconHref, targetUrl.toString()).toString();
          } catch (e) {
            favicon = iconHref;
          }
        }

        // Clean up DOM before extracting text
        $('script').remove();
        $('style').remove();
        $('noscript').remove();
        $('iframe').remove();
        $('nav').remove();
        $('footer').remove();
        $('header').remove();
        $('svg').remove();

        // Extract meaningful text content
        let rawText = '';
        $('h1, h2, h3, h4, p, li').each((i, el) => {
          const text = $(el).text().trim();
          if (text.length > 15) {
            rawText += text + '\n';
          }
        });

        pageText = rawText.substring(0, 6000).trim();
        scrapedSuccessfully = pageText.length > 100;
      } else {
        console.warn(`Scraper received status code ${response.status} for ${url}`);
      }
    } catch (scrapeError) {
      console.warn(`Scraping failed for ${url}:`, scrapeError.message);
      // Proceed without scraping info - Gemini will roast the URL directly
    }

    // 2. Groq Roast Generation
    const groqApiKey = process.env.GROQ_API_KEY;
    if (!groqApiKey) {
      return NextResponse.json({ 
        error: 'GROQ_API_KEY is not configured. Please add it to your .env file.' 
      }, { status: 500 });
    }

    const groq = new Groq({ apiKey: groqApiKey });

    const prompt = `
You are Link Roaster, a highly observant, witty, and sarcastic web critic.
Your task is to analyze the content of a web page and generate a JSON response with a summary, a hilarious roast, and a punchy one-line verdict.

Input Details:
- Submitted URL: ${targetUrl.toString()}
- Page Domain: ${targetUrl.hostname}
- Page Title: ${title || 'Unknown'}
- Page Meta Description: ${description || 'None provided'}
- Page Content Snippet: ${pageText || 'No content could be retrieved.'}
- Scraped Successfully: ${scrapedSuccessfully}

If Scraped Successfully is false, it means we couldn't fetch the page content (e.g., security block, firewall, or empty page). You should roast the website based on its URL, domain name, and the fact that they blocked us or are hiding behind a firewall (make it funny, like "They're too scared of a roast...", "Cloudflare is their only defense...", etc.).

Guidelines for your output:
1. "summary": A concise, accurate, and informative summary (2-3 sentences max) explaining what the page/site actually is. Keep this relatively neutral but clear.
2. "roast": A witty, sharp, and highly engaging roast (2-3 short paragraphs). Point out overused corporate buzzwords, questionable marketing claims, clunky layouts, pricing plans, tech bro assumptions, or any other funny details. Be sarcastic but keep it lighthearted (no hate speech or vulgarity). If the site could not be scraped, roast them for blocking scrapers or having a questionable domain.
3. "verdict": A single, hilarious, punchy one-line verdict at the end. Make it read like a meme or a final burn.

Return ONLY a JSON object matching this schema:
{
  "summary": "string",
  "roast": "string",
  "verdict": "string"
}
`;

    let parsedResult;
    try {
      const completion = await groq.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: 'llama-3.1-8b-instant',
        response_format: { type: 'json_object' }
      });

      const responseText = completion.choices[0]?.message?.content;
      parsedResult = JSON.parse(responseText.trim());
    } catch (apiError) {
      console.error('Groq API Error or JSON Parse Error:', apiError);
      
      // Fallback response if AI fails or returns malformed JSON
      parsedResult = {
        summary: `A web page located at ${targetUrl.hostname}.`,
        roast: `We tried to roast this page, but the AI got a brain freeze. It's likely so bland that even the artificial intelligence couldn't find a hook to roast, or maybe the URL is just too powerful. Let's just assume it's full of buzzwords, overpriced subscriptions, and cookie consent banners that take up 80% of the screen.`,
        verdict: "Error 418: I'm a teapot, and this site is a lukewarm cup of water."
      };
    }

    // 3. Save Roast to DB
    const savedRoast = await saveRoast({
      url: targetUrl.toString(),
      title: title || targetUrl.hostname,
      favicon: favicon,
      summary: parsedResult.summary,
      roast: parsedResult.roast,
      verdict: parsedResult.verdict,
    });

    return NextResponse.json(savedRoast);

  } catch (error) {
    console.error('API Error in /api/roast:', error);
    return NextResponse.json({ error: 'An unexpected server error occurred.' }, { status: 500 });
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required.' }, { status: 400 });
    }

    const roast = await getRoastById(id);
    if (!roast) {
      return NextResponse.json({ error: 'Roast not found.' }, { status: 404 });
    }

    return NextResponse.json(roast);
  } catch (error) {
    console.error('API Error in GET /api/roast:', error);
    return NextResponse.json({ error: 'An unexpected server error occurred.' }, { status: 500 });
  }
}
