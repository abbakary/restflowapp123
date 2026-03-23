'use client';

import { useState } from 'react';
import type { Table, Order } from '@/lib/types';
import { TableGrid } from '@/components/reception/table-grid';
import { OrderPanel } from '@/components/reception/order-panel';
import { PaymentDialog } from '@/components/reception/payment-dialog';
import { ReceiptDialog } from '@/components/reception/receipt-dialog';
import { useStats } from '@/hooks/use-restaurant-data';
import { Card, CardContent } from '@/components/ui/card';
import { Users, ClipboardList, DollarSign, Clock, Menu } from 'lucide-react';
import { CustomerPortalCard } from '@/components/customer-portal-card';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';

export default function ReceptionPage() {
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [paymentOrder, setPaymentOrder] = useState<Order | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [showPortalSheet, setShowPortalSheet] = useState(false);
  const { data: stats } = useStats();

  const handleSelectTable = (table: Table) => {
    setSelectedTable(table);
  };

  const handleClosePanel = () => {
    setSelectedTable(null);
  };

  const handlePayment = (order: Order) => {
    setPaymentOrder(order);
  };

  const handlePaymentComplete = (order: Order) => {
    setPaymentOrder(null);
    setReceiptOrder(order);
    setSelectedTable(null);
  };

  const statCards = [
    {
      label: 'Active Orders',
      value: (stats?.pendingOrders || 0) + (stats?.preparingOrders || 0),
      icon: ClipboardList,
      bgGradient: 'from-orange-500 to-red-500',
      iconBg: 'bg-white/20',
      textColor: 'text-white',
    },
    {
      label: 'Completed Today',
      value: stats?.completedToday || 0,
      icon: Clock,
      bgGradient: 'from-emerald-400 to-teal-500',
      iconBg: 'bg-white/20',
      textColor: 'text-white',
    },
    {
      label: "Today's Sales",
      value: `$${(stats?.todaySales || 0).toFixed(2)}`,
      icon: DollarSign,
      bgGradient: 'from-blue-500 to-indigo-600',
      iconBg: 'bg-white/20',
      textColor: 'text-white',
    },
  ];

  return (
    <div className="flex h-full">
      {/* Main Table Grid */}
      <div className="flex-1 flex flex-col w-full h-full relative">
        {/* Stats Bar */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 backdrop-blur-xl">
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {statCards.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${stat.bgGradient} p-5 shadow-lg shadow-slate-200/50 dark:shadow-none transition-transform hover:scale-[1.02] active:scale-95`}
                  >
                    <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-2xl pointer-events-none" />
                    <div className="flex flex-col h-full justify-between gap-3 relative z-10">
                      <div className="flex items-start justify-between">
                        <div className={`p-2.5 rounded-2xl ${stat.iconBg} backdrop-blur-md shadow-sm`}>
                          <Icon className={`h-6 w-6 ${stat.textColor}`} />
                        </div>
                      </div>
                      <div>
                        <p className="text-4xl font-extrabold text-white tracking-tight mb-1">{stat.value}</p>
                        <p className="text-sm font-medium text-white/80">{stat.label}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Customer Portal Button */}
            <Sheet open={showPortalSheet} onOpenChange={setShowPortalSheet}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg"
                >
                  <Menu className="h-4 w-4 mr-2" />
                  Share Customer Portal
                </Button>
              </SheetTrigger>
              <SheetContent className="w-full sm:max-w-md">
                <SheetHeader>
                  <SheetTitle>Customer Portal</SheetTitle>
                  <SheetDescription>
                    Share the link with customers to place orders
                  </SheetDescription>
                </SheetHeader>
                <div className="mt-6">
                  <CustomerPortalCard />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Table Grid */}
        <div className="flex-1 overflow-auto">
          <TableGrid
            selectedTableId={selectedTable?.id || null}
            onSelectTable={handleSelectTable}
          />
        </div>
      </div>

      {/* Order Panel Sidebar */}
      {selectedTable && (
        <>
          {/* Mobile backdrop */}
          <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 lg:hidden" onClick={handleClosePanel} />
          {/* Sidebar */}
          <div className="fixed right-0 top-[65px] bottom-0 w-full md:w-[600px] lg:w-[700px] xl:w-[800px] bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl z-50 animate-in slide-in-from-right-full duration-300">
            <OrderPanel
              table={selectedTable}
              onClose={handleClosePanel}
              onPayment={handlePayment}
            />
          </div>
        </>
      )}

      {/* Payment Dialog */}
      {paymentOrder && (
        <PaymentDialog
          order={paymentOrder}
          open={!!paymentOrder}
          onOpenChange={(open) => !open && setPaymentOrder(null)}
          onComplete={handlePaymentComplete}
        />
      )}

      {/* Receipt Dialog */}
      {receiptOrder && (
        <ReceiptDialog
          order={receiptOrder}
          open={!!receiptOrder}
          onOpenChange={(open) => !open && setReceiptOrder(null)}
        />
      )}
    </div>
  );
}
