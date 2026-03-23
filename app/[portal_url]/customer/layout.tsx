'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Menu, LogOut, Clock, ChefHat } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import Image from 'next/image';
import { PWAInstallPrompt } from '@/components/pwa-install-prompt';
import { useServiceWorker } from '@/hooks/use-service-worker';

interface RestaurantConfig {
  restaurant_id: string;
  name: string;
  logo_url?: string;
  customer_portal_url: string;
  address?: string;
  phone?: string;
  email?: string;
}

export default function PortalCustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const params = useParams();
  const portalUrl = params.portal_url as string;

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [restaurant, setRestaurant] = useState<RestaurantConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Register service worker for PWA functionality
  useServiceWorker();

  useEffect(() => {
    const auth = localStorage.getItem('customer_auth');
    const storedPortalUrl = localStorage.getItem('customer_portal_url');

    // Verify auth matches current portal
    if (!auth || storedPortalUrl !== portalUrl) {
      router.push(`/${portalUrl}/auth`);
      return;
    }

    try {
      const data = JSON.parse(auth);
      setCustomerName(data.name || 'Customer');
      setIsAuthenticated(true);
    } catch {
      router.push(`/${portalUrl}/auth`);
    }
  }, [portalUrl, router]);

  useEffect(() => {
    const fetchRestaurantConfig = async () => {
      try {
        const res = await fetch(
          `http://localhost:8000/api/restaurants/portal/${portalUrl}`
        );

        if (res.ok) {
          const data = await res.json();
          setRestaurant(data);
        }
      } catch (err) {
        console.error('Failed to fetch restaurant config:', err);
      } finally {
        setIsLoading(false);
      }
    };

    if (isAuthenticated) {
      fetchRestaurantConfig();
    }
  }, [portalUrl, isAuthenticated]);

  const handleLogout = () => {
    localStorage.removeItem('customer_auth');
    localStorage.removeItem('customer_portal_url');
    localStorage.removeItem('customer_restaurant_id');
    toast.success('Logged out successfully');
    router.push(`/${portalUrl}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-black">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="h-screen flex flex-col bg-white dark:bg-black md:bg-gray-50 md:dark:bg-gray-950">
      <PWAInstallPrompt />

      {/* iPhone-style Header */}
      <header className="sticky top-0 z-40 bg-white dark:bg-black border-b border-gray-200 dark:border-gray-900 md:bg-white md:dark:bg-gray-900">
        <div className="h-16 px-4 flex items-center justify-between max-w-2xl mx-auto w-full">
          <Link href={`/${portalUrl}/customer`} className="flex items-center gap-2">
            {restaurant?.logo_url ? (
              <Image
                src={restaurant.logo_url}
                alt={restaurant.name}
                width={40}
                height={40}
                className="w-10 h-10 object-contain"
              />
            ) : (
              <div className="bg-gradient-to-br from-blue-600 to-cyan-400 p-2 rounded-lg">
                <ChefHat className="w-5 h-5 text-white" />
              </div>
            )}
            <div className="hidden sm:block">
              <h1 className="font-bold text-gray-900 dark:text-white text-sm line-clamp-1">
                {restaurant?.name || 'Restaurant'}
              </h1>
              <p className="text-xs text-gray-600 dark:text-gray-400">Order Online</p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link href={`/${portalUrl}/customer/orders`}>
              <Button
                variant="ghost"
                size="icon"
                className="relative rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <Clock className="w-5 h-5" />
              </Button>
            </Link>

            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-64">
                <div className="space-y-4 pt-8">
                  <div className="px-2">
                    <p className="text-sm text-gray-600 dark:text-gray-400">Logged in as</p>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {customerName}
                    </p>
                  </div>

                  <nav className="space-y-2">
                    <Link href={`/${portalUrl}/customer`}>
                      <Button
                        variant="ghost"
                        className="w-full justify-start gap-3 rounded-lg"
                      >
                        <ChefHat className="w-4 h-4" />
                        Order Online
                      </Button>
                    </Link>
                    <Link href={`/${portalUrl}/customer/orders`}>
                      <Button
                        variant="ghost"
                        className="w-full justify-start gap-3 rounded-lg"
                      >
                        <Clock className="w-4 h-4" />
                        My Orders
                      </Button>
                    </Link>
                  </nav>

                  <div className="border-t border-gray-200 dark:border-gray-800 pt-4">
                    <Button
                      variant="ghost"
                      className="w-full justify-start gap-3 rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                      onClick={handleLogout}
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto max-w-2xl mx-auto w-full px-4 md:px-6 py-6">
        {children}
      </main>

      {/* iPhone-style Bottom Safe Area */}
      <div className="h-safe-bottom safe-bottom" />
    </div>
  );
}
