import { Metadata, MetadataRoute } from 'next';

interface Props {
  children: React.ReactNode;
  params: { portal_url: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { portal_url } = params;

  try {
    const response = await fetch(
      `http://localhost:8000/api/restaurants/portal/${portal_url}`,
      { cache: 'revalidate', next: { revalidate: 3600 } }
    );

    if (!response.ok) {
      throw new Error('Restaurant not found');
    }

    const restaurant = await response.json();

    return {
      title: `${restaurant.name} - Order Online | RestoFlow`,
      description: `Order your favorite meals from ${restaurant.name}. Fast, Fresh, Delivered to You.`,
      manifest: `/${portal_url}/manifest.json`,
      viewport: {
        width: 'device-width',
        initialScale: 1,
        maximumScale: 5,
        userScalable: true,
        viewportFit: 'cover',
      },
      appleWebApp: {
        capable: true,
        statusBarStyle: 'black-translucent',
        title: restaurant.name,
      },
      formatDetection: {
        telephone: false,
      },
      themeColor: [
        {
          media: '(prefers-color-scheme: light)',
          color: '#ffffff',
        },
        {
          media: '(prefers-color-scheme: dark)',
          color: '#000000',
        },
      ],
      openGraph: {
        title: `${restaurant.name} - Order Online`,
        description: `Order your favorite meals from ${restaurant.name}`,
        type: 'website',
        images: restaurant.logo_url
          ? [
              {
                url: restaurant.logo_url,
                width: 512,
                height: 512,
              },
            ]
          : [],
      },
    };
  } catch (error) {
    console.error('Error fetching restaurant metadata:', error);

    return {
      title: 'RestoFlow - Order Online',
      description: 'Order your favorite meals online',
      manifest: `/${portal_url}/manifest.json`,
    };
  }
}

export default function PortalLayout({ children, params }: Props) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="msapplication-TileColor" content="#1e40af" />
        <meta name="msapplication-config" content="/browserconfig.xml" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <link rel="manifest" href={`/${params.portal_url}/manifest.json`} />
      </head>
      <body>{children}</body>
    </html>
  );
}
