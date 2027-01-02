import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2, Send } from 'lucide-react';
import { api } from '../api/client';

// Deduplicate requests across React 18 StrictMode double-mounts
const verificationPromises = new Map();

function verifyOnce(token) {
  if (!verificationPromises.has(token)) {
    const promise = api.get(`/auth/verify-email/${token}`);
    verificationPromises.set(token, promise);
  }
  return verificationPromises.get(token);
}

export default function VerifyEmailPage() {
  const { token } = useParams();
  const [state, setState] = useState({ loading: true, ok: false, message: '' });
  const [resendEmail, setResendEmail] = useState('');
  const [resendState, setResendState] = useState({ loading: false, message: '', verifyUrl: '' });

  useEffect(() => {
    let active = true;
    verifyOnce(token)
      .then((res) => {
        if (active) setState({ loading: false, ok: true, message: res.message });
      })
      .catch((err) => {
        if (active) setState({ loading: false, ok: false, message: err.message });
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleResend = async (e) => {
    e.preventDefault();
    setResendState({ loading: true, message: '', verifyUrl: '' });
    try {
      const res = await api.post('/auth/resend-verification', { email: resendEmail });
      setResendState({
        loading: false,
        message: res.message,
        verifyUrl: res.devPreview?.verifyUrl || '',
      });
    } catch (err) {
      setResendState({ loading: false, message: err.message, verifyUrl: '' });
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#FAF7F2]">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E8E0D5] shadow-warm-lg p-8 text-center space-y-5">
        {state.loading ? (
          <>
            <Loader2 className="w-10 h-10 text-[#C83E2B] animate-spin mx-auto" />
            <h1 className="font-display text-2xl font-semibold text-[#1C1917]">Verifying email...</h1>
          </>
        ) : state.ok ? (
          <>
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#2E6F40] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-[#1C1917]">Email verified!</h1>
            <p className="text-sm text-[#78716C]">{state.message}</p>
            <Link
              to="/login"
              className="block w-full py-3 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white font-semibold text-sm transition-colors"
            >
              Continue to Sign In
            </Link>
          </>
        ) : (
          <>
            <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 text-[#C83E2B] flex items-center justify-center mx-auto">
              <XCircle className="w-8 h-8" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#1C1917]">Verification failed</h1>
            <p className="text-sm text-[#78716C]">{state.message}</p>

            <form onSubmit={handleResend} className="pt-2 space-y-2.5 text-left border-t border-[#F2ECE1]">
              <label className="block text-xs font-semibold text-[#44403C]">
                Request a fresh verification link
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="flex-1 px-3 py-2 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] text-sm"
                />
                <button
                  type="submit"
                  disabled={resendState.loading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C83E2B] text-white text-xs font-semibold hover:bg-[#A93121] disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </div>
              {resendState.message && (
                <p className="text-xs text-[#57534E]">{resendState.message}</p>
              )}
              {resendState.verifyUrl && (
                <a
                  href={resendState.verifyUrl}
                  className="inline-block text-xs font-semibold text-[#C83E2B] underline"
                >
                  Open verification link
                </a>
              )}
            </form>

            <Link
              to="/login"
              className="block w-full py-3 rounded-xl bg-[#1C1917] text-white font-semibold text-sm"
            >
              Back to Sign In
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
