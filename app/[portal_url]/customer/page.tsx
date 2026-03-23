'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { ShoppingCart, Plus, Minus, X, MapPin, Home, Package } from 'lucide-react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams } from 'next/navigation';

interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  description?: string;
  image_url?: string;
}

interface CartItem {
  menuItemId: string;
  quantity: number;
  menuItem: MenuItem;
}

const CATEGORIES = ['main', 'appetizer', 'side', 'beverage', 'dessert'];

export default function PortalCustomerMenuPage() {
  const params = useParams();
  const portalUrl = params.portal_url as string;

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('main');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showOrderDialog, setShowOrderDialog] = useState(false);

  // Order form state
  const [orderType, setOrderType] = useState<'dine-in' | 'delivery' | 'pickup'>('dine-in');
  const [tableId, setTableId] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [tables, setTables] = useState<any[]>([]);

  const restaurantId = typeof window !== 'undefined' ? localStorage.getItem('customer_restaurant_id') : '';

  useEffect(() => {
    fetchMenuItems();
    fetchTables();
  }, []);

  useEffect(() => {
    filterItems();
  }, [menuItems, selectedCategory, searchQuery]);

  const fetchMenuItems = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/menu', {
        headers: {
          'X-Restaurant-ID': restaurantId || '',
        },
      });
      if (res.ok) {
        const data = await res.json();
        setMenuItems(data);
      }
    } catch (err) {
      toast.error('Failed to load menu');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTables = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/tables', {
        headers: {
          'X-Restaurant-ID': restaurantId || '',
        },
      });
      if (res.ok) {
        const data = await res.json();
        setTables(data);
      }
    } catch (err) {
      // Tables might not be available for customers
    }
  };

  const filterItems = () => {
    let filtered = menuItems;

    if (selectedCategory && selectedCategory !== 'all') {
      filtered = filtered.filter(item => item.category === selectedCategory);
    }

    if (searchQuery) {
      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredItems(filtered);
  };

  const addToCart = (item: MenuItem) => {
    setCart(prevCart => {
      const existing = prevCart.find(ci => ci.menuItemId === item.id);
      if (existing) {
        return prevCart.map(ci =>
          ci.menuItemId === item.id ? { ...ci, quantity: ci.quantity + 1 } : ci
        );
      }
      return [...prevCart, { menuItemId: item.id, quantity: 1, menuItem: item }];
    });
    toast.success(`${item.name} added to cart`);
  };

  const updateQuantity = (menuItemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(menuItemId);
      return;
    }
    setCart(prevCart =>
      prevCart.map(ci => (ci.menuItemId === menuItemId ? { ...ci, quantity } : ci))
    );
  };

  const removeFromCart = (menuItemId: string) => {
    setCart(prevCart => prevCart.filter(ci => ci.menuItemId !== menuItemId));
  };

  const calculateTotal = () => {
    return cart.reduce((sum, item) => sum + item.menuItem.price * item.quantity, 0);
  };

  const calculateTax = () => {
    const subtotal = calculateTotal();
    return subtotal * 0.1;
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    if (orderType === 'dine-in' && !tableId) {
      toast.error('Please select a table');
      return;
    }

    if (orderType === 'delivery' && !deliveryAddress) {
      toast.error('Please enter delivery address');
      return;
    }

    if ((orderType === 'delivery' || orderType === 'pickup') && !customerPhone) {
      toast.error('Please enter your phone number');
      return;
    }

    setIsSubmitting(true);
    try {
      const auth = localStorage.getItem('customer_auth');
      const authData = auth ? JSON.parse(auth) : null;

      const subtotal = calculateTotal();
      const tax = calculateTax();
      const total = subtotal + tax;

      const res = await fetch('http://localhost:8000/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Restaurant-ID': restaurantId || '',
          'X-Customer-ID': authData?.user_id || '',
        },
        body: JSON.stringify({
          table_id: orderType === 'dine-in' ? tableId : null,
          table_name: orderType === 'dine-in' ? tables.find(t => t.id === tableId)?.name : null,
          customer_count: orderType === 'dine-in' ? 1 : null,
          status: 'pending',
          order_type: orderType,
          delivery_address: orderType === 'delivery' ? deliveryAddress : null,
          customer_phone: customerPhone || null,
          subtotal,
          tax,
          total,
          items: cart.map(ci => ({
            menu_item_id: ci.menuItemId,
            quantity: ci.quantity,
            notes: '',
          })),
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        toast.error(error.detail || 'Failed to place order');
        return;
      }

      toast.success('Order placed successfully!');
      setCart([]);
      setShowOrderDialog(false);
      setTimeout(() => {
        window.location.href = `/${portalUrl}/customer/orders`;
      }, 1500);
    } catch (err) {
      toast.error('Failed to place order');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">Loading menu...</p>
        </div>
      </div>
    );
  }

  const cartTotal = calculateTotal();
  const cartTax = calculateTax();
  const cartGrandTotal = cartTotal + cartTax;
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="space-y-6 pb-24">
      {/* Search & Filter */}
      <div className="sticky top-16 z-30 bg-white dark:bg-black -mx-4 px-4 py-4 md:static md:bg-transparent md:p-0 md:dark:bg-transparent border-b md:border-0 border-gray-200 dark:border-gray-900">
        <Input
          placeholder="Search menu..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full rounded-xl bg-gray-100 dark:bg-gray-900 border-0 mb-3 placeholder:text-gray-500"
        />

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
          {['all', ...CATEGORIES].map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat === 'all' ? '' : cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                (cat === 'all' && selectedCategory === '') ||
                (cat !== 'all' && selectedCategory === cat)
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-900 text-gray-700 dark:text-gray-300'
              }`}
            >
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Grid */}
      {filteredItems.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-600 dark:text-gray-400">No items found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <AnimatePresence>
            {filteredItems.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <Card className="overflow-hidden border border-gray-200 dark:border-gray-800 hover:shadow-lg transition-shadow cursor-pointer h-full flex flex-col group">
                  {/* Item Image */}
                  <div className="relative h-40 bg-gray-200 dark:bg-gray-800 overflow-hidden flex-shrink-0">
                    {item.image_url ? (
                      <Image
                        src={item.image_url}
                        alt={item.name}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-gray-300 to-gray-400 dark:from-gray-700 dark:to-gray-600" />
                    )}
                  </div>

                  <CardContent className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white text-sm line-clamp-2">
                        {item.name}
                      </h3>
                      {item.description && (
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200 dark:border-gray-800">
                      <span className="font-bold text-lg text-gray-900 dark:text-white">
                        ${item.price.toFixed(2)}
                      </span>
                      <Button
                        size="sm"
                        onClick={() => addToCart(item)}
                        className="bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white rounded-lg h-9 w-9 p-0"
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Floating Cart Button */}
      {cart.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-4 left-4 right-4 md:max-w-2xl md:left-1/2 md:-translate-x-1/2 z-50"
        >
          <Dialog open={showOrderDialog} onOpenChange={setShowOrderDialog}>
            <DialogTrigger asChild>
              <Button className="w-full h-14 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white font-bold rounded-2xl shadow-xl flex items-center justify-between px-6">
                <div className="flex items-center gap-3">
                  <ShoppingCart className="w-5 h-5" />
                  <span>{cartItemCount} items</span>
                </div>
                <span>${cartGrandTotal.toFixed(2)}</span>
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md rounded-3xl">
              <DialogHeader>
                <DialogTitle>Your Order</DialogTitle>
                <DialogDescription>Review and confirm your order</DialogDescription>
              </DialogHeader>

              <div className="space-y-4 max-h-96 overflow-y-auto">
                {/* Cart Items */}
                {cart.map(item => (
                  <div key={item.menuItemId} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium text-sm text-gray-900 dark:text-white">
                        {item.menuItem.name}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        ${item.menuItem.price.toFixed(2)} each
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 w-8 p-0 rounded-lg"
                        onClick={() => updateQuantity(item.menuItemId, item.quantity - 1)}
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-8 text-center text-sm font-medium">
                        {item.quantity}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 w-8 p-0 rounded-lg"
                        onClick={() => updateQuantity(item.menuItemId, item.quantity + 1)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30"
                        onClick={() => removeFromCart(item.menuItemId)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Type Selection */}
              <div className="space-y-3 border-t pt-4">
                <Label className="text-sm font-semibold">Order Type</Label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'dine-in', label: 'Dine In', icon: Home },
                    { value: 'delivery', label: 'Delivery', icon: MapPin },
                    { value: 'pickup', label: 'Pickup', icon: Package },
                  ].map(type => (
                    <button
                      key={type.value}
                      onClick={() => {
                        setOrderType(type.value as any);
                        setTableId('');
                        setDeliveryAddress('');
                      }}
                      className={`p-3 rounded-lg border-2 transition-all flex flex-col items-center gap-2 text-xs ${
                        orderType === type.value
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                          : 'border-gray-200 dark:border-gray-800 hover:border-gray-300'
                      }`}
                    >
                      <type.icon className="w-4 h-4" />
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Order Type Specific Fields */}
              {orderType === 'dine-in' && (
                <div className="space-y-2">
                  <Label htmlFor="table">Select Table</Label>
                  <Select value={tableId} onValueChange={setTableId}>
                    <SelectTrigger id="table">
                      <SelectValue placeholder="Choose your table" />
                    </SelectTrigger>
                    <SelectContent>
                      {tables.map(table => (
                        <SelectItem key={table.id} value={table.id}>
                          {table.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {orderType === 'delivery' && (
                <div className="space-y-2">
                  <Label htmlFor="address">Delivery Address</Label>
                  <Input
                    id="address"
                    placeholder="Enter your delivery address"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="rounded-lg"
                  />
                </div>
              )}

              {(orderType === 'delivery' || orderType === 'pickup') && (
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="rounded-lg"
                  />
                </div>
              )}

              {/* Totals */}
              <div className="space-y-2 border-t pt-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Subtotal</span>
                  <span className="font-medium">${cartTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Tax (10%)</span>
                  <span className="font-medium">${cartTax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-base font-bold border-t pt-2">
                  <span>Total</span>
                  <span className="text-blue-600">${cartGrandTotal.toFixed(2)}</span>
                </div>
              </div>

              <Button
                onClick={handlePlaceOrder}
                disabled={isSubmitting}
                className="w-full h-12 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white font-bold rounded-xl"
              >
                {isSubmitting ? 'Placing Order...' : 'Place Order'}
              </Button>
            </DialogContent>
          </Dialog>
        </motion.div>
      )}
    </div>
  );
}
