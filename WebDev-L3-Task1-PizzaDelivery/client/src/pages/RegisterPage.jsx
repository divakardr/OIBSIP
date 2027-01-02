import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { User, Mail, Lock, Phone, Loader2, CheckCircle2, ExternalLink } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/register', {
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      setResult(res);
      toast.success('Account created! Please verify your email.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#FAF7F2]">
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#E8E0D5] shadow-warm-lg p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#2E6F40] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#1C1917]">Check your email</h1>
            <p className="text-sm text-[#78716C] mt-2 leading-relaxed">
              We&apos;ve sent a verification link to <strong className="text-[#1C1917]">{result.email}</strong>. Click it to activate your account before signing in.
            </p>
          </div>

          {result.devPreview?.verifyUrl && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-left space-y-2">
              <p className="text-xs font-bold text-amber-900">
                {result.emailStatus === 'failed'
                  ? 'SMTP Delivery Failed — Dev Verification Link'
                  : 'Local Dev Email Preview (No SMTP configured)'}
              </p>
              <p className="text-xs text-amber-800">
                {result.emailStatus === 'failed'
                  ? `SMTP error: ${result.devPreview.reason || 'Check server/.env credentials.'}`
                  : 'Because SMTP isn\'t set in server/.env, you can click the verification link directly here:'}
              </p>
              <a
                href={result.devPreview.verifyUrl}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C83E2B] text-white text-xs font-semibold hover:bg-[#A93121]"
              >
                Verify Email Now <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          <Link
            to="/login"
            className="block w-full py-3 rounded-xl bg-[#1C1917] hover:bg-stone-800 text-white font-semibold text-sm transition-colors"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#FAF7F2]">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E8E0D5] shadow-warm-lg p-8">
        <div className="text-center mb-7">
          <h1 className="font-display text-3xl font-semibold text-[#1C1917]">Create your account</h1>
          <p className="text-sm text-[#78716C] mt-1.5">
            Join PizzaHub for custom builds and live kitchen tracking.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Aarav Sharma"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Phone Number (optional)</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min 6 chars"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B] text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Confirm</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="Repeat"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B] text-sm"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Create Account &amp; Send Verification
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#78716C]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#C83E2B] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
