'use client';

import { useRestaurant } from '@/hooks/use-restaurant-data';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ExternalLink, Copy, Check } from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/auth-context';

export function CustomerPortalCard() {
  const { restaurantId } = useAuth();
  const { data: restaurant, isLoading } = useRestaurant(restaurantId || undefined);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  const portalUrl = restaurant?.portal_url || restaurant?.customer_portal_url;
  const customerPortalLink = portalUrl && origin ? `${origin}/${portalUrl}` : null;

  const handleCopyLink = () => {
    if (customerPortalLink) {
      navigator.clipboard.writeText(customerPortalLink);
      setCopied(true);
      toast.success('Link copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleOpenPortal = () => {
    if (customerPortalLink) {
      window.open(customerPortalLink, '_blank');
    }
  };

  if (isLoading) {
    return (
      <Card className="rounded-3xl border-0 shadow-lg bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-slate-900 dark:to-slate-800">
        <CardHeader>
          <CardTitle className="text-xl">Customer Portal</CardTitle>
          <CardDescription>Share with your customers to place orders</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-center py-8">
            <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!customerPortalLink) {
    return (
      <Card className="rounded-3xl border-0 shadow-lg bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-slate-900 dark:to-slate-800">
        <CardHeader>
          <CardTitle className="text-xl">Customer Portal</CardTitle>
          <CardDescription>Share with your customers to place orders</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">Portal URL not configured</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-3xl border-0 shadow-lg bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-slate-900 dark:to-slate-800">
      <CardHeader>
        <CardTitle className="text-xl">Customer Portal</CardTitle>
        <CardDescription>Share with your customers to place orders</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Portal Link Display */}
        <div className="flex gap-2">
          <Input
            readOnly
            value={customerPortalLink}
            className="flex-1 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-sm"
          />
          <Button
            variant="outline"
            size="icon"
            onClick={handleCopyLink}
            className="flex-shrink-0"
          >
            {copied ? (
              <Check className="h-4 w-4 text-green-600" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button
            onClick={handleOpenPortal}
            className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white rounded-lg"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            View Portal
          </Button>
        </div>

        {/* Instructions */}
        <div className="bg-white dark:bg-slate-800 rounded-lg p-3 text-sm text-muted-foreground space-y-1">
          <p>📱 <strong>Easy Share</strong></p>
          <p>Copy the link above and share it with customers via SMS, email, or QR code.</p>
          <p>✅ <strong>Responsive Design</strong> - Works on all devices</p>
        </div>
      </CardContent>
    </Card>
  );
}
