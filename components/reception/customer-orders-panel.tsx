'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  Check,
  X,
  MapPin,
  Phone,
  Package,
  Home,
  AlertCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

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

interface CustomerOrder {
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
  items: OrderItem[];
}

interface CustomerOrdersPanelProps {
  restaurantId: string;
  onOrderApproved?: () => void;
  onOrderRejected?: () => void;
}

export function CustomerOrdersPanel({
  restaurantId,
  onOrderApproved,
  onOrderRejected,
}: CustomerOrdersPanelProps) {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<CustomerOrder | null>(null);
  const [rejectionNotes, setRejectionNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject' | null>(null);

  useEffect(() => {
    fetchPendingOrders();
    const interval = setInterval(fetchPendingOrders, 5000); // Poll every 5 seconds
    return () => clearInterval(interval);
  }, [restaurantId]);

  const fetchPendingOrders = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/orders/pending-approval', {
        headers: {
          'X-Restaurant-ID': restaurantId,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setOrders(data.sort((a: CustomerOrder, b: CustomerOrder) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        ));
      }
    } catch (err) {
      console.error('Failed to fetch pending orders:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApproveOrder = async () => {
    if (!selectedOrder) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(
        `http://localhost:8000/api/orders/${selectedOrder.id}/approval`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'X-Restaurant-ID': restaurantId,
          },
          body: JSON.stringify({
            approval_status: 'approved',
            approval_notes: 'Approved by reception',
          }),
        }
      );

      if (!res.ok) {
        toast.error('Failed to approve order');
        return;
      }

      toast.success(`Order ${selectedOrder.id.slice(0, 8)} approved!`);
      setSelectedOrder(null);
      fetchPendingOrders();
      onOrderApproved?.();
    } catch (err) {
      toast.error('Error approving order');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectOrder = async () => {
    if (!selectedOrder) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(
        `http://localhost:8000/api/orders/${selectedOrder.id}/approval`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'X-Restaurant-ID': restaurantId,
          },
          body: JSON.stringify({
            approval_status: 'rejected',
            approval_notes: rejectionNotes || 'Rejected by reception',
          }),
        }
      );

      if (!res.ok) {
        toast.error('Failed to reject order');
        return;
      }

      toast.success(`Order ${selectedOrder.id.slice(0, 8)} rejected`);
      setSelectedOrder(null);
      setRejectionNotes('');
      fetchPendingOrders();
      onOrderRejected?.();
    } catch (err) {
      toast.error('Error rejecting order');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-2" />
          <p className="text-sm text-gray-500">Loading orders...</p>
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-center">
        <div className="text-gray-400 mb-3">
          <Package className="w-12 h-12 mx-auto" />
        </div>
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
          No pending orders
        </p>
        <p className="text-xs text-gray-500 mt-1">
          Customer orders will appear here
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
        <AlertCircle className="w-5 h-5 text-orange-500" />
        Pending Customer Orders ({orders.length})
      </h3>

      <AnimatePresence>
        {orders.map((order) => (
          <motion.div
            key={order.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <Card
              className="cursor-pointer hover:shadow-md transition-shadow border border-orange-200 dark:border-orange-900/50 bg-orange-50/50 dark:bg-orange-900/10"
              onClick={() => setSelectedOrder(order)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-sm">
                      Order {order.id.slice(0, 8).toUpperCase()}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {new Date(order.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="bg-orange-100 text-orange-700 border-orange-300">
                    Awaiting Approval
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-2">
                {/* Order Type */}
                <div className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
                  {order.order_type === 'dine-in' && (
                    <>
                      <Home className="w-3 h-3 text-blue-600" />
                      <span>{order.table_name}</span>
                    </>
                  )}
                  {order.order_type === 'delivery' && (
                    <>
                      <MapPin className="w-3 h-3 text-blue-600" />
                      <span className="truncate">{order.delivery_address}</span>
                    </>
                  )}
                  {order.order_type === 'pickup' && (
                    <>
                      <Package className="w-3 h-3 text-blue-600" />
                      <span>Pickup</span>
                    </>
                  )}
                </div>

                {/* Items count */}
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
                </div>

                {/* Total */}
                <div className="font-semibold text-sm text-gray-900 dark:text-white">
                  ${order.total.toFixed(2)}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Order Details Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="sm:max-w-md">
          {selectedOrder && (
            <>
              <DialogHeader>
                <DialogTitle>Review Order {selectedOrder.id.slice(0, 8).toUpperCase()}</DialogTitle>
                <DialogDescription>
                  Approve or reject this customer order
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {/* Order Info */}
                <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    {selectedOrder.order_type === 'dine-in' && (
                      <>
                        <Home className="w-4 h-4 text-blue-600" />
                        <span>Table: {selectedOrder.table_name}</span>
                      </>
                    )}
                    {selectedOrder.order_type === 'delivery' && (
                      <>
                        <MapPin className="w-4 h-4 text-blue-600" />
                        <span>{selectedOrder.delivery_address}</span>
                      </>
                    )}
                    {selectedOrder.order_type === 'pickup' && (
                      <>
                        <Package className="w-4 h-4 text-blue-600" />
                        <span>Pickup Order</span>
                      </>
                    )}
                  </div>
                  {selectedOrder.customer_phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="w-4 h-4 text-blue-600" />
                      <span>{selectedOrder.customer_phone}</span>
                    </div>
                  )}
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    {new Date(selectedOrder.created_at).toLocaleString()}
                  </div>
                </div>

                {/* Items */}
                <div>
                  <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-2">
                    Items
                  </h4>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {selectedOrder.items.map((item) => (
                      <div key={item.id} className="flex justify-between text-xs p-2 bg-gray-50 dark:bg-gray-900 rounded">
                        <span className="text-gray-700 dark:text-gray-300">
                          {item.menu_item.name} x{item.quantity}
                        </span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          ${(item.menu_item.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Total */}
                <div className="flex justify-between font-semibold text-sm pt-2 border-t border-gray-200 dark:border-gray-800">
                  <span>Total</span>
                  <span>${selectedOrder.total.toFixed(2)}</span>
                </div>

                {/* Rejection Notes (only show for reject action) */}
                {actionType === 'reject' && (
                  <div>
                    <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2 block">
                      Reason for rejection (optional)
                    </label>
                    <Textarea
                      placeholder="e.g., Out of stock items, delivery not available..."
                      value={rejectionNotes}
                      onChange={(e) => setRejectionNotes(e.target.value)}
                      className="text-xs rounded-lg"
                      rows={3}
                    />
                  </div>
                )}

                {/* Action Buttons */}
                {actionType === null ? (
                  <div className="flex gap-3">
                    <Button
                      onClick={() => setActionType('approve')}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white rounded-lg h-10 flex items-center justify-center gap-2"
                    >
                      <Check className="w-4 h-4" />
                      Approve
                    </Button>
                    <Button
                      onClick={() => setActionType('reject')}
                      variant="outline"
                      className="flex-1 text-red-600 border-red-200 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                    >
                      <X className="w-4 h-4" />
                      Reject
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {actionType === 'approve' && (
                      <p className="text-sm text-green-700 dark:text-green-400">
                        This order will be sent to the kitchen immediately after approval.
                      </p>
                    )}
                    {actionType === 'reject' && (
                      <p className="text-sm text-red-700 dark:text-red-400">
                        The customer will be notified of the rejection.
                      </p>
                    )}
                    <div className="flex gap-2">
                      <Button
                        onClick={() => setActionType(null)}
                        variant="outline"
                        className="flex-1 rounded-lg"
                        disabled={isSubmitting}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={actionType === 'approve' ? handleApproveOrder : handleRejectOrder}
                        className={`flex-1 rounded-lg ${
                          actionType === 'approve'
                            ? 'bg-green-600 hover:bg-green-700'
                            : 'bg-red-600 hover:bg-red-700'
                        } text-white`}
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? 'Processing...' : actionType === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
