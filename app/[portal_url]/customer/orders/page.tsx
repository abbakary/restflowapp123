'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  Clock,
  MapPin,
  Phone,
  ChefHat,
  CheckCircle,
  AlertCircle,
  Home,
  Package,
  Utensils,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useParams } from 'next/navigation';

interface OrderItem {
  id: number;
  menu_item_id: string;
  quantity: number;
  notes?: string;
  menu_item: {
    name: string;
    price: number;
  };
}

interface Order {
  id: string;
  customer_id: string;
  order_type: string;
  approval_status: string;
  status: string;
  subtotal: number;
  tax: number;
  total: number;
  delivery_address?: string;
  customer_phone?: string;
  table_name?: string;
  created_at: string;
  approved_at?: string;
  rejected_at?: string;
  approval_notes?: string;
  items: OrderItem[];
}

const STATUS_STEPS = {
  pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-800', order: 1 },
  preparing: { label: 'Preparing', color: 'bg-blue-100 text-blue-800', order: 2 },
  ready: { label: 'Ready', color: 'bg-purple-100 text-purple-800', order: 3 },
  served: { label: 'Served', color: 'bg-green-100 text-green-800', order: 4 },
  paid: { label: 'Completed', color: 'bg-emerald-100 text-emerald-800', order: 5 },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-800', order: 0 },
};

const APPROVAL_COLORS = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};

export default function PortalCustomerOrdersPage() {
  const params = useParams();
  const portalUrl = params.portal_url as string;

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const wsRef = useRef<WebSocket | null>(null);

  const restaurantId = typeof window !== 'undefined' ? localStorage.getItem('customer_restaurant_id') : '';
  const auth = typeof window !== 'undefined' ? localStorage.getItem('customer_auth') : null;
  const customerId = auth ? JSON.parse(auth).user_id : null;

  useEffect(() => {
    fetchOrders();
    setupWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const fetchOrders = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/orders', {
        headers: {
          'X-Restaurant-ID': restaurantId || '',
        },
      });

      if (res.ok) {
        const data = await res.json();
        // Filter to only customer's orders
        const customerOrders = data.filter((order: Order) => order.customer_id === customerId);
        setOrders(customerOrders.sort((a: Order, b: Order) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        ));
      }
    } catch (err) {
      toast.error('Failed to load orders');
    } finally {
      setIsLoading(false);
    }
  };

  const setupWebSocket = () => {
    try {
      wsRef.current = new WebSocket('ws://localhost:8000/ws');

      wsRef.current.onmessage = (event) => {
        const message = JSON.parse(event.data);

        if (message.type === 'order_update') {
          setOrders((prevOrders) =>
            prevOrders.map((order) =>
              order.id === message.order_id
                ? { ...order, status: message.status, approval_status: message.approval_status }
                : order
            )
          );
        }
      };

      wsRef.current.onerror = () => {
        console.error('WebSocket error');
      };
    } catch (err) {
      console.error('Failed to setup WebSocket:', err);
    }
  };

  const getOrderIcon = (type: string) => {
    switch (type) {
      case 'dine-in':
        return <Utensils className="w-4 h-4" />;
      case 'delivery':
        return <MapPin className="w-4 h-4" />;
      case 'pickup':
        return <Package className="w-4 h-4" />;
      default:
        return <ChefHat className="w-4 h-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">Loading orders...</p>
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="text-center py-12">
        <ChefHat className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          No Orders Yet
        </h3>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Start ordering to see your orders here
        </p>
        <Button
          onClick={() => window.location.href = `/${portalUrl}/customer`}
          className="bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white"
        >
          Browse Menu
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">My Orders</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Track your orders and see real-time updates
        </p>
      </div>

      {orders.map((order, index) => (
        <motion.div
          key={order.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <Card className="border border-gray-200 dark:border-gray-800 overflow-hidden">
            {/* Order Header */}
            <CardHeader className="bg-gray-50 dark:bg-gray-900/50 pb-4">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">
                    Order #{order.id.slice(0, 8).toUpperCase()}
                  </CardTitle>
                  <CardDescription>
                    {new Date(order.created_at).toLocaleDateString()} at{' '}
                    {new Date(order.created_at).toLocaleTimeString()}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {getOrderIcon(order.order_type)}
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    {order.order_type.charAt(0).toUpperCase() +
                      order.order_type.slice(1).replace('-', ' ')}
                  </span>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-6">
              {/* Order Items */}
              <div className="space-y-2">
                <h4 className="font-semibold text-gray-900 dark:text-white text-sm">
                  Items
                </h4>
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between text-sm text-gray-600 dark:text-gray-400"
                  >
                    <span>
                      {item.quantity}x {item.menu_item.name}
                    </span>
                    <span>${(item.menu_item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              {/* Order Details */}
              <div className="space-y-3 border-t border-gray-200 dark:border-gray-800 pt-4">
                {order.order_type === 'dine-in' && order.table_name && (
                  <div className="flex items-center gap-2 text-sm">
                    <Home className="w-4 h-4 text-blue-600" />
                    <span className="text-gray-700 dark:text-gray-300">
                      Table: {order.table_name}
                    </span>
                  </div>
                )}

                {order.order_type === 'delivery' && order.delivery_address && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-blue-600" />
                    <span className="text-gray-700 dark:text-gray-300">
                      {order.delivery_address}
                    </span>
                  </div>
                )}

                {order.customer_phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-blue-600" />
                    <span className="text-gray-700 dark:text-gray-300">
                      {order.customer_phone}
                    </span>
                  </div>
                )}
              </div>

              {/* Status Badges */}
              <div className="flex flex-wrap gap-2 border-t border-gray-200 dark:border-gray-800 pt-4">
                {order.approval_status && (
                  <Badge className={`${APPROVAL_COLORS[order.approval_status as keyof typeof APPROVAL_COLORS] || 'bg-gray-100 text-gray-800'}`}>
                    {order.approval_status.charAt(0).toUpperCase() +
                      order.approval_status.slice(1)}
                  </Badge>
                )}

                {order.status && (
                  <Badge
                    className={`${
                      STATUS_STEPS[order.status as keyof typeof STATUS_STEPS]?.color ||
                      'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {STATUS_STEPS[order.status as keyof typeof STATUS_STEPS]?.label ||
                      order.status}
                  </Badge>
                )}
              </div>

              {/* Rejection Notes */}
              {order.approval_status === 'rejected' && order.approval_notes && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-red-900 dark:text-red-300">
                      Order Rejected
                    </p>
                    <p className="text-xs text-red-700 dark:text-red-400 mt-1">
                      {order.approval_notes}
                    </p>
                  </div>
                </div>
              )}

              {/* Totals */}
              <div className="space-y-1 border-t border-gray-200 dark:border-gray-800 pt-4 text-sm">
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>Subtotal</span>
                  <span>${order.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>Tax</span>
                  <span>${order.tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-gray-900 dark:text-white text-base">
                  <span>Total</span>
                  <span>${order.total.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
