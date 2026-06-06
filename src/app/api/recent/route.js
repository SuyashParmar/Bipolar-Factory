import { NextResponse } from 'next/server';
import { getRecentRoasts } from '@/lib/db';

export const revalidate = 0; // Disable Next.js data cache for this route

export async function GET() {
  try {
    const recentRoasts = await getRecentRoasts(30);
    return NextResponse.json(recentRoasts);
  } catch (error) {
    console.error('API Error in /api/recent:', error);
    return NextResponse.json({ error: 'Failed to fetch recent roasts.' }, { status: 500 });
  }
}
