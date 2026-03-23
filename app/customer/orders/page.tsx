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

export default function CustomerOrdersPage() {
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

      wsRef.current.onopen = () => {
        console.log('WebSocket connected');
      };

      wsRef.current.onmessage = (event) => {
        const data = JSON.parse(event.data);

        if (
          data.type === 'ORDER_STATUS_CHANGED' ||
          data.type === 'ORDER_APPROVED' ||
          data.type === 'ORDER_REJECTED'
        ) {
          // Refresh orders to get latest status
          fetchOrders();
        }
      };

      wsRef.current.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
    } catch (err) {
      console.error('WebSocket connection failed:', err);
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
      <div className="py-12 text-center">
        <div className="inline-block p-4 bg-gray-100 dark:bg-gray-900 rounded-full mb-4">
          <ShoppingBag className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          No Orders Yet
        </h3>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Start by browsing our menu and placing your first order!
        </p>
        <Button
          onClick={() => (window.location.href = '/customer')}
          className="bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white rounded-xl"
        >
          View Menu
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-8">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">My Orders</h2>
        <p className="text-gray-600 dark:text-gray-400">Track your orders in real-time</p>
      </div>

      {orders.map((order) => (
        <motion.div
          key={order.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="overflow-hidden border border-gray-200 dark:border-gray-800">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    Order {order.id.slice(0, 8).toUpperCase()}
                  </CardTitle>
                  <CardDescription>
                    {new Date(order.created_at).toLocaleDateString()} at{' '}
                    {new Date(order.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </CardDescription>
                </div>
                <div className="text-right">
                  <div className="font-bold text-lg text-gray-900 dark:text-white">
                    ${order.total.toFixed(2)}
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-6">
              {/* Approval Status (for customer portal orders) */}
              {order.approval_status !== 'approved' && (
                <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertCircle className="w-4 h-4 text-yellow-600" />
                    <span className="font-semibold text-sm text-yellow-800 dark:text-yellow-200">
                      {order.approval_status === 'pending' && 'Awaiting Restaurant Approval'}
                      {order.approval_status === 'rejected' && 'Order Rejected'}
                    </span>
                  </div>
                  {order.approval_notes && (
                    <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-2">
                      {order.approval_notes}
                    </p>
                  )}
                </div>
              )}

              {/* Order Type & Details */}
              <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-900 rounded-lg space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  {order.order_type === 'dine-in' && (
                    <>
                      <Home className="w-4 h-4 text-blue-600" />
                      <span>Table: {order.table_name || 'N/A'}</span>
                    </>
                  )}
                  {order.order_type === 'delivery' && (
                    <>
                      <MapPin className="w-4 h-4 text-blue-600" />
                      <span className="truncate">{order.delivery_address}</span>
                    </>
                  )}
                  {order.order_type === 'pickup' && (
                    <>
                      <Package className="w-4 h-4 text-blue-600" />
                      <span>Ready for pickup</span>
                    </>
                  )}
                </div>
                {order.customer_phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-blue-600" />
                    <span>{order.customer_phone}</span>
                  </div>
                )}
              </div>

              {/* Status Timeline */}
              {order.approval_status !== 'rejected' && (
                <div className="mb-4">
                  <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-3">
                    Status
                  </h4>
                  <div className="space-y-2">
                    {['pending', 'preparing', 'ready', 'served', 'paid'].map((status) => {
                      const isCompleted = order.approval_status === 'approved' &&
                        Object.keys(STATUS_STEPS).indexOf(status) <=
                          Object.keys(STATUS_STEPS).indexOf(order.status);
                      const isActive = order.status === status && order.approval_status === 'approved';

                      return (
                        <motion.div
                          key={status}
                          className={`p-3 rounded-lg border-2 transition-all ${
                            isActive
                              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                              : isCompleted
                                ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                                : 'border-gray-200 dark:border-gray-800'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold ${
                                isCompleted || isActive
                                  ? 'bg-green-500 text-white'
                                  : 'bg-gray-300 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                              }`}
                            >
                              {isCompleted || isActive ? '✓' : ' '}
                            </div>
                            <span
                              className={`font-medium text-sm ${
                                isActive
                                  ? 'text-blue-700 dark:text-blue-300'
                                  : 'text-gray-700 dark:text-gray-300'
                              }`}
                            >
                              {STATUS_STEPS[status as keyof typeof STATUS_STEPS].label}
                            </span>
                            {isActive && (
                              <div className="ml-auto">
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Order Items */}
              <div className="mb-4">
                <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-2">
                  Items
                </h4>
                <div className="space-y-2">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between items-center text-sm p-2 bg-gray-50 dark:bg-gray-900 rounded"
                    >
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {item.menu_item.name}
                        </p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          x{item.quantity}
                        </p>
                      </div>
                      <span className="font-medium text-gray-900 dark:text-white">
                        ${(item.menu_item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pricing */}
              <div className="border-t border-gray-200 dark:border-gray-800 pt-3 space-y-1 text-sm">
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>Subtotal</span>
                  <span>${order.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>Tax</span>
                  <span>${order.tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-gray-900 dark:text-white pt-2 border-t border-gray-200 dark:border-gray-800">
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

// Missing icon
function ShoppingBag(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  );
}
