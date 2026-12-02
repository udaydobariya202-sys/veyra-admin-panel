import React, { useState } from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { backendConfig } from '@/src/services/apiClient';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { VeyraLogo } from '@/src/components/shared/VeyraLogo';

export function LoginPage() {
  const { login, isLoading } = useAuth();
  const [email, setEmail] = useState('elena.vance@veyra.io');
  const [password, setPassword] = useState('••••••••••••');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid VEYRA administrator email address.');
      return;
    }
    if (password.trim().length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    try {
      await login(email.trim(), password, 'super_admin');
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to authenticate. Check your credentials.');
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F8F8FF]">
      {/* Left Enterprise Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#202035] text-white p-10 xl:p-12">
        <div className="flex items-center gap-3">
          <VeyraLogo size="md" tone="dark" />
        </div>

        <div className="space-y-6 max-w-md">
          <p className="text-xs font-medium text-[#8170FF]">Super Admin Operations Console</p>
          <h1 className="font-display text-3xl xl:text-4xl font-bold tracking-tight leading-tight">
            Unified control across every ride, driver, and fleet partner.
          </h1>
          <p className="text-sm leading-relaxed text-[#8989A5]">
            Manage fleet onboarding, live ride dispatch, driver compliance, financial
            settlements, and passenger care from one centralized platform synchronized with the
            VEYRA User App and Driver App.
          </p>

          <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-6">
            <div>
              <div className="font-mono text-xl font-semibold tabular-nums text-white">3-Tier</div>
              <div className="text-xs text-[#8989A5] mt-0.5">Role-based access control</div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold tabular-nums text-white">100%</div>
              <div className="text-xs text-[#8989A5] mt-0.5">Audited admin actions</div>
            </div>
          </div>
        </div>

        <div className="text-xs text-[#8989A5]">
          VEYRA Operations Platform · Authorized Personnel Only
        </div>
      </div>

      {/* Right Sign-in Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-2.5">
            <VeyraLogo size="sm" tone="light" />
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#202035]">
              Sign in to VEYRA Super Admin
            </h2>
            <p className="mt-1.5 text-sm text-[#8989A5]">
              {backendConfig.isLiveBackendConfigured
                ? `Authenticating against ${backendConfig.apiBaseUrl}`
                : 'Enter your administrator credentials to continue.'}
            </p>
          </div>

          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="rounded-xl border border-[#E4DEFF] bg-white p-6 space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="admin-email">Work Email</Label>
              <Input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@veyra.io"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-password">Password</Label>
              <Input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#DC2626]">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full h-10" disabled={isLoading}>
              <Lock className="h-3.5 w-3.5" />
              <span>{isLoading ? 'Verifying session...' : 'Sign In to Dashboard'}</span>
              <ArrowRight className="h-4 w-4 ml-auto" />
            </Button>
          </form>

          <p className="text-xs text-[#8989A5] leading-relaxed">
            When connecting to the production VEYRA User & Driver backend, configure{' '}
            <code className="font-mono text-[11px] text-[#202035]">VITE_API_BASE_URL</code> in
            your environment variables. Credentials are never stored in frontend source code.
          </p>
        </div>
      </div>
    </div>
  );
}
