'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  Table,
  MenuItem,
  Order,
  OrderItem,
  Payment,
  Notification,
  User,
  PaymentMethod,
  StatsResponse,
} from '@/lib/types';

// Query keys
export const queryKeys = {
  tables: ['tables'] as const,
  menuItems: ['menuItems'] as const,
  orders: ['orders'] as const,
  activeOrders: ['orders', 'active'] as const,
  notifications: ['notifications'] as const,
  users: ['users'] as const,
  stats: ['stats'] as const,
  restaurant: ['restaurant'] as const,
};

const POLL_INTERVAL = 3000;

// ==================== TABLES ====================
export function useTables() {
  return useQuery({
    queryKey: queryKeys.tables,
    queryFn: () => api.get<Table[]>('/api/tables'),
    refetchInterval: POLL_INTERVAL,
  });
}

export function useUpdateTable() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Table> }) =>
      api.patch<Table>(`/api/tables/${id}`, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tables });
    },
  });
}

// ==================== MENU ====================
export function useMenuItems() {
  return useQuery({
    queryKey: queryKeys.menuItems,
    queryFn: () => api.get<MenuItem[]>('/api/menu'),
    refetchInterval: POLL_INTERVAL * 5,
  });
}

// ==================== ORDERS ====================
export function useOrders() {
  return useQuery({
    queryKey: queryKeys.orders,
    queryFn: () => api.get<Order[]>('/api/orders'),
    refetchInterval: POLL_INTERVAL,
  });
}

export function useActiveOrders() {
  return useQuery({
    queryKey: queryKeys.activeOrders,
    queryFn: () => api.get<Order[]>('/api/orders/active'),
    refetchInterval: POLL_INTERVAL,
  });
}

export function useOrder(id: string | undefined) {
  return useQuery({
    queryKey: [...queryKeys.orders, id ?? ''],
    queryFn: () => {
      if (!id) return null;
      return api.get<Order>(`/api/orders/${id}`);
    },
    enabled: !!id,
    refetchInterval: POLL_INTERVAL,
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (order: {
      tableId: string;
      tableName: string;
      items: OrderItem[];
      customerCount: number;
    }) => {
      const subtotal = order.items.reduce(
        (sum, item) => sum + item.menuItem.price * item.quantity,
        0
      );
      const tax = subtotal * 0.1;
      const total = subtotal + tax;
      return api.post<Order>('/api/orders', {
        table_id: order.tableId,
        table_name: order.tableName,
        customer_count: order.customerCount,
        status: 'pending',
        subtotal,
        tax,
        total,
        items: order.items.map(i => ({
          menu_item_id: i.menuItemId,
          quantity: i.quantity,
          notes: i.notes ?? null,
        })),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      queryClient.invalidateQueries({ queryKey: queryKeys.tables });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      queryClient.invalidateQueries({ queryKey: queryKeys.stats });
    },
  });
}

export function useUpdateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Order> }) =>
      api.patch<Order>(`/api/orders/${id}`, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      queryClient.invalidateQueries({ queryKey: queryKeys.tables });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      queryClient.invalidateQueries({ queryKey: queryKeys.stats });
    },
  });
}

export function useUpdateOrderItems() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, items }: { id: string; items: OrderItem[] }) =>
      api.patch<Order>(`/api/orders/${id}/items`, {
        items: items.map(i => ({
          menu_item_id: i.menuItemId,
          quantity: i.quantity,
          notes: i.notes ?? null,
        })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      queryClient.invalidateQueries({ queryKey: queryKeys.tables });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      queryClient.invalidateQueries({ queryKey: queryKeys.stats });
    },
  });
}

// ==================== PAYMENTS ====================
export function usePayments() {
  return useQuery({
    queryKey: ['payments'] as const,
    queryFn: () => api.get<Payment[]>('/api/payments'),
    refetchInterval: POLL_INTERVAL,
  });
}

export function useCreatePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payment: {
      orderId: string;
      amount: number;
      method: PaymentMethod;
    }) =>
      api.post<Payment>('/api/payments', {
        order_id: payment.orderId,
        amount: payment.amount,
        method: payment.method,
        status: 'completed',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      queryClient.invalidateQueries({ queryKey: queryKeys.tables });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      queryClient.invalidateQueries({ queryKey: queryKeys.stats });
    },
  });
}

// ==================== NOTIFICATIONS ====================
export function useNotifications() {
  return useQuery({
    queryKey: queryKeys.notifications,
    queryFn: () => api.get<Notification[]>('/api/notifications'),
    refetchInterval: POLL_INTERVAL,
  });
}

export function useUnreadNotifications() {
  return useQuery({
    queryKey: [...queryKeys.notifications, 'unread'],
    queryFn: async () => {
      const notifs = await api.get<Notification[]>('/api/notifications');
      return notifs.filter(n => !n.read);
    },
    refetchInterval: POLL_INTERVAL,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.patch<Notification>(`/api/notifications/${id}/read`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}

// ==================== RESTAURANT ====================
export interface RestaurantData {
  id: string;
  name: string;
  address?: string;
  portal_url?: string;
  customer_portal_url?: string;
  logo_url?: string;
  createdAt: string;
}

export function useRestaurant(restaurantId?: string) {
  return useQuery({
    queryKey: [...queryKeys.restaurant, restaurantId ?? ''],
    queryFn: async () => {
      if (!restaurantId) {
        // Fallback: try to get from sessionStorage if restaurantId not provided
        const rid = typeof window !== 'undefined' ? sessionStorage.getItem('restaurant_id') : null;
        if (!rid) throw new Error('No restaurant ID available');
        return api.get<RestaurantData>(`/api/restaurants/${rid}`);
      }
      return api.get<RestaurantData>(`/api/restaurants/${restaurantId}`);
    },
    enabled: !!restaurantId || (typeof window !== 'undefined' && !!sessionStorage.getItem('restaurant_id')),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// ==================== STATS ====================
export function useStats() {
  return useQuery({
    queryKey: queryKeys.stats,
    queryFn: () => api.get<StatsResponse>('/api/stats'),
    refetchInterval: POLL_INTERVAL * 2,
  });
}

// ==================== USERS (admin only) ====================
export function useUsers() {
  return useQuery({
    queryKey: queryKeys.users,
    queryFn: () => api.get<User[]>('/api/users').catch(() => [] as User[]),
  });
}

// ==================== TABLE CRUD ====================
export function useCreateTable() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (table: Omit<Table, 'id'>) =>
      api.post<Table>('/api/tables', table),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.tables }),
  });
}

export function useDeleteTable() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<{ ok: boolean }>(`/api/tables/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.tables }),
  });
}

// ==================== MENU ITEM CRUD ====================
export function useCreateMenuItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (item: Omit<MenuItem, 'id' | 'restaurantId'>) =>
      api.post<MenuItem>('/api/menu', item),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.menuItems }),
  });
}

export function useUpdateMenuItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<MenuItem> }) =>
      api.patch<MenuItem>(`/api/menu/${id}`, updates),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.menuItems }),
  });
}

export function useDeleteMenuItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<{ ok: boolean }>(`/api/menu/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.menuItems }),
  });
}

// ==================== USER CRUD ====================
export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (user: Omit<User, 'id' | 'createdAt' | 'restaurantId'>) =>
      api.post<User>('/api/users', { ...user, password: user.pin || 'password' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.users }),
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<User> }) =>
      api.patch<User>(`/api/users/${id}`, updates),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.users }),
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<{ ok: boolean }>(`/api/users/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.users }),
  });
}

// ==================== NOTIFICATIONS BULK ====================
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const notifs = await api.get<Notification[]>('/api/notifications');
      await Promise.all(
        notifs.filter(n => !n.read).map(n => api.patch(`/api/notifications/${n.id}/read`, {}))
      );
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
  });
}

// ==================== DEV UTILITY ====================
export function useResetData() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => true,
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
