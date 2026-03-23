import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: { portal_url: string } }
) {
  const portalUrl = params.portal_url;

  try {
    // Fetch manifest from backend
    const response = await fetch(
      `http://localhost:8000/api/restaurants/portal/${portalUrl}/manifest.json`,
      {
        cache: 'revalidate',
        next: { revalidate: 3600 }, // Revalidate every hour
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch manifest');
    }

    const manifest = await response.json();

    return NextResponse.json(manifest, {
      headers: {
        'Content-Type': 'application/manifest+json',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    console.error('Error fetching portal manifest:', error);

    // Return a fallback manifest
    return NextResponse.json(
      {
        name: 'RestoFlow - Order Online',
        short_name: 'RestoFlow',
        description: 'Order your favorite meals online',
        start_url: `/${portalUrl}/customer`,
        scope: `/${portalUrl}/`,
        display: 'standalone',
        background_color: '#f8fafc',
        theme_color: '#1e40af',
        orientation: 'portrait-primary',
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
        ],
        categories: ['food', 'shopping'],
      },
      {
        headers: {
          'Content-Type': 'application/manifest+json',
          'Cache-Control': 'public, max-age=3600',
        },
      }
    );
  }
}
