import { Outfit, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
});

export const metadata = {
  title: 'Link Roaster | AI-Powered Website critic & Summarizer',
  description: 'Paste any link (article, landing page, blog) to get a witty, sarcastic AI-generated roast, simple summary, and a funny one-line verdict.',
  openGraph: {
    title: 'Link Roaster | AI Website Critic',
    description: 'Get a witty, sarcastic AI-generated roast of any website.',
    type: 'website',
  },
  icons: {
    icon: '/favicon.ico',
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${outfit.variable} ${jetbrainsMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
