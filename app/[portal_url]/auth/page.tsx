'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { ChefHat, Mail, Lock, Phone, User, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import Image from 'next/image';

interface RestaurantConfig {
  restaurant_id: string;
  name: string;
  logo_url?: string;
  customer_portal_url: string;
  address?: string;
  phone?: string;
  email?: string;
}

export default function PortalAuthPage() {
  const router = useRouter();
  const params = useParams();
  const portalUrl = params.portal_url as string;

  const [restaurant, setRestaurant] = useState<RestaurantConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register state
  const [registerName, setRegisterName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerPhone, setRegisterPhone] = useState('');

  useEffect(() => {
    const fetchRestaurantConfig = async () => {
      try {
        const res = await fetch(
          `http://localhost:8000/api/restaurants/portal/${portalUrl}`
        );

        if (!res.ok) {
          throw new Error('Restaurant not found');
        }

        const data = await res.json();
        setRestaurant(data);
      } catch (err) {
        toast.error('Restaurant not found');
        router.push('/');
      } finally {
        setIsLoading(false);
      }
    };

    fetchRestaurantConfig();
  }, [portalUrl, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(
        `http://localhost:8000/api/auth/portal/${portalUrl}/login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: loginEmail,
            password: loginPassword,
          }),
        }
      );

      if (!res.ok) {
        const error = await res.json();
        toast.error(error.detail || 'Login failed');
        return;
      }

      const data = await res.json();
      localStorage.setItem('customer_auth', JSON.stringify(data));
      localStorage.setItem('customer_portal_url', portalUrl);
      localStorage.setItem('customer_restaurant_id', data.restaurant_id);
      toast.success('Welcome!');
      router.push(`/${portalUrl}/customer`);
    } catch (err) {
      toast.error('Failed to login. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerName || !registerEmail || !registerPassword) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(
        `http://localhost:8000/api/auth/portal/${portalUrl}/register`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: registerName,
            email: registerEmail,
            password: registerPassword,
            phone: registerPhone || undefined,
          }),
        }
      );

      if (!res.ok) {
        const error = await res.json();
        toast.error(error.detail || 'Registration failed');
        return;
      }

      const data = await res.json();
      localStorage.setItem('customer_auth', JSON.stringify(data));
      localStorage.setItem('customer_portal_url', portalUrl);
      localStorage.setItem('customer_restaurant_id', data.restaurant_id);
      toast.success('Account created successfully!');
      router.push(`/${portalUrl}/customer`);
    } catch (err) {
      toast.error('Failed to register. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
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

  if (!restaurant) {
    return null;
  }

  return (
    <div className="h-screen w-full overflow-hidden flex flex-col md:flex-row bg-white dark:bg-black">
      {/* Left Side: Brand (Hidden on mobile) */}
      <motion.div
        initial={{ opacity: 0, x: -50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
        className="hidden md:flex flex-1 bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-400 items-center justify-center p-12 relative overflow-hidden"
      >
        {/* Animated background */}
        <div className="absolute inset-0">
          <div className="absolute top-[-20%] right-[-20%] w-[60%] h-[60%] bg-white/20 rounded-full blur-[150px] animate-pulse" />
          <div className="absolute bottom-[-20%] left-[-20%] w-[60%] h-[60%] bg-blue-900/30 rounded-full blur-[150px] animate-pulse delay-1000" />
        </div>

        <div className="relative z-10 text-center">
          {restaurant.logo_url ? (
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="mb-8 inline-block bg-white/10 backdrop-blur-xl p-6 rounded-3xl border border-white/20"
            >
              <Image
                src={restaurant.logo_url}
                alt={restaurant.name}
                width={80}
                height={80}
                className="w-20 h-20 object-contain"
              />
            </motion.div>
          ) : (
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="mb-8 inline-block bg-white/10 backdrop-blur-xl p-6 rounded-3xl border border-white/20"
            >
              <ChefHat className="w-16 h-16 text-white" />
            </motion.div>
          )}
          <h1 className="text-5xl font-bold text-white mb-4">{restaurant.name}</h1>
          <p className="text-white/90 text-lg">Order your favorite meals online</p>
          <p className="text-white/70 text-sm mt-2">Fast, Fresh, Delivered to You</p>
        </div>
      </motion.div>

      {/* Right Side: Auth Form */}
      <motion.div
        initial={{ opacity: 0, x: 50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full md:w-[480px] flex flex-col items-center justify-center px-6 md:px-8 overflow-y-auto"
      >
        <div className="w-full max-w-[360px] py-12">
          {/* Mobile header */}
          <div className="md:hidden flex items-center justify-center mb-8">
            {restaurant.logo_url ? (
              <Image
                src={restaurant.logo_url}
                alt={restaurant.name}
                width={60}
                height={60}
                className="w-15 h-15 object-contain"
              />
            ) : (
              <div className="inline-block bg-gradient-to-br from-blue-500 to-cyan-400 p-3 rounded-2xl">
                <ChefHat className="w-6 h-6 text-white" />
              </div>
            )}
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {activeTab === 'login' ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              {activeTab === 'login'
                ? 'Sign in to your account'
                : 'Join us and start ordering'}
            </p>
          </div>

          <Card className="border-gray-200 dark:border-gray-800 shadow-lg rounded-3xl overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 border-b border-gray-200 dark:border-gray-800 p-4">
              <CardDescription className="text-center text-gray-700 dark:text-gray-300">
                {activeTab === 'login'
                  ? 'Sign in to place an order'
                  : 'Quick setup for your first order'}
              </CardDescription>
            </CardHeader>

            <CardContent className="p-6">
              <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as 'login' | 'register')}
              >
                <TabsList className="grid w-full grid-cols-2 mb-6 bg-gray-100 dark:bg-gray-900 rounded-lg">
                  <TabsTrigger
                    value="login"
                    className="rounded-md data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-sm"
                  >
                    Sign In
                  </TabsTrigger>
                  <TabsTrigger
                    value="register"
                    className="rounded-md data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-sm"
                  >
                    Register
                  </TabsTrigger>
                </TabsList>

                {/* Login Tab */}
                <TabsContent value="login" className="space-y-4">
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <Label className="text-sm font-semibold mb-2 flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        Email
                      </Label>
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        disabled={isSubmitting}
                        className="h-11 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800"
                      />
                    </div>

                    <div>
                      <Label className="text-sm font-semibold mb-2 flex items-center gap-2">
                        <Lock className="w-4 h-4" />
                        Password
                      </Label>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        disabled={isSubmitting}
                        className="h-11 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full h-11 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white font-semibold rounded-xl mt-6 flex items-center justify-center gap-2"
                    >
                      {isSubmitting ? (
                        <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          Sign In
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </Button>
                  </form>
                </TabsContent>

                {/* Register Tab */}
                <TabsContent value="register" className="space-y-4">
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                      <Label className="text-sm font-semibold mb-2 flex items-center gap-2">
                        <User className="w-4 h-4" />
                        Full Name
                      </Label>
                      <Input
                        type="text"
                        placeholder="John Doe"
                        value={registerName}
                        onChange={(e) => setRegisterName(e.target.value)}
                        disabled={isSubmitting}
                        className="h-11 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800"
                      />
                    </div>

                    <div>
                      <Label className="text-sm font-semibold mb-2 flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        Email
                      </Label>
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        value={registerEmail}
                        onChange={(e) => setRegisterEmail(e.target.value)}
                        disabled={isSubmitting}
                        className="h-11 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800"
                      />
                    </div>

                    <div>
                      <Label className="text-sm font-semibold mb-2 flex items-center gap-2">
                        <Phone className="w-4 h-4" />
                        Phone (Optional)
                      </Label>
                      <Input
                        type="tel"
                        placeholder="+1 (555) 000-0000"
                        value={registerPhone}
                        onChange={(e) => setRegisterPhone(e.target.value)}
                        disabled={isSubmitting}
                        className="h-11 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800"
                      />
                    </div>

                    <div>
                      <Label className="text-sm font-semibold mb-2 flex items-center gap-2">
                        <Lock className="w-4 h-4" />
                        Password
                      </Label>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        value={registerPassword}
                        onChange={(e) => setRegisterPassword(e.target.value)}
                        disabled={isSubmitting}
                        className="h-11 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full h-11 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white font-semibold rounded-xl mt-6 flex items-center justify-center gap-2"
                    >
                      {isSubmitting ? (
                        <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          Create Account
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <p className="text-center text-xs text-gray-500 dark:text-gray-400 mt-6">
            Your data is secure and encrypted
          </p>
        </div>
      </motion.div>
    </div>
  );
}
