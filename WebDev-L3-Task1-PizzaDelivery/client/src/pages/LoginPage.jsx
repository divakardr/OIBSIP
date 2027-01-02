import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, Loader2, ArrowRight, AlertCircle, Send, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api/client';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [resendInfo, setResendInfo] = useState(null);

  const from = location.state?.from || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setUnverifiedEmail('');
    setResendInfo(null);
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back to PizzaHub!');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
      if (err.code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedEmail(err.data?.email || email);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const res = await api.post('/auth/resend-verification', { email: unverifiedEmail });
      setResendInfo(res);
      toast.success('Verification email sent!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#FAF7F2]">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E8E0D5] shadow-warm-lg p-8">
        <div className="text-center mb-7">
          <h1 className="font-display text-3xl font-semibold text-[#1C1917]">Welcome back</h1>
          <p className="text-sm text-[#78716C] mt-1.5">
            Sign in to order fresh pizzas and track deliveries live.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
            {unverifiedEmail && (
              <button
                type="button"
                onClick={handleResend}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C83E2B] hover:underline cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Resend verification email
              </button>
            )}
          </div>
        )}

        {resendInfo?.devPreview?.verifyUrl && (
          <div className="mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
            <p className="font-semibold">Dev Outbox (No SMTP configured):</p>
            <a
              href={resendInfo.devPreview.verifyUrl}
              className="text-[#C83E2B] font-semibold underline break-all"
            >
              Click here to verify {unverifiedEmail}
            </a>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B] text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-[#44403C]">Password</label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-[#C83E2B] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Sign in
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#78716C]">
          New to PizzaHub?{' '}
          <Link to="/register" className="font-semibold text-[#C83E2B] hover:underline">
            Create an account
          </Link>
        </p>

        <div className="mt-6 pt-5 border-t border-[#F2ECE1]">
          <Link
            to="/admin/login"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#1C1917] hover:bg-stone-800 text-white text-sm font-semibold transition-colors"
          >
            <Shield className="w-4 h-4 text-amber-300" />
            Admin Login
          </Link>
        </div>
      </div>
    </div>
  );
}
