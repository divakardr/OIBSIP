import React, { useEffect, useState, useCallback } from 'react';
import { Bell, Play, Mail, Clock, CheckCircle2, AlertTriangle, Loader2, ExternalLink } from 'lucide-react';
import { api } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDateTime } from '../../utils/format';

export default function AdminAlertsPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [previewEmail, setPreviewEmail] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/admin/alerts');
      setData(res);
    } catch {
      toast.error('Failed to load alerts');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRunNow = async () => {
    setRunning(true);
    try {
      const res = await api.post('/admin/alerts/check-now', { force: true });
      if (res.emailSent) {
        toast.success(res.message);
      } else {
        toast.info(res.message);
      }
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRunning(false);
    }
  };

  if (loading || !data) return <LoadingSpinner label="Loading alert monitor..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            Automated Alerts &amp; Email Log
          </h1>
          <p className="text-sm text-[#78716C] mt-1">
            Scheduled <code className="font-mono text-xs">node-cron</code> low-stock notifications and Nodemailer delivery logs.
          </p>
        </div>
        <button
          onClick={handleRunNow}
          disabled={running}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
        >
          {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          Run Stock Check Now
        </button>
      </div>

      {/* Scheduler Status */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-[#E8E0D5] p-5 shadow-warm">
          <p className="text-xs font-semibold text-[#78716C] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> Cron Schedule
          </p>
          <p className="font-mono text-xl font-bold text-[#1C1917] mt-2">{data.cron.expression}</p>
          <p className="text-xs text-[#78716C] mt-1">Cooldown: {data.cron.cooldownMinutes} min</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E8E0D5] p-5 shadow-warm">
          <p className="text-xs font-semibold text-[#78716C] flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5" /> Recipient &amp; Transport
          </p>
          <p className="text-sm font-bold text-[#1C1917] mt-2 truncate">{data.cron.recipient}</p>
          <p className="text-xs mt-1 text-[#78716C]">
            {data.cron.smtpEnabled ? 'Live SMTP (Nodemailer)' : 'Dev Outbox (Configure SMTP in .env)'}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E8E0D5] p-5 shadow-warm">
          <p className="text-xs font-semibold text-[#78716C] flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5" /> Last Check
          </p>
          <p className="text-sm font-bold text-[#1C1917] mt-2">
            {data.cron.lastRunAt ? formatDateTime(data.cron.lastRunAt) : 'Waiting for next tick'}
          </p>
          <p className="text-xs text-[#78716C] mt-1 capitalize">
            Status: {data.cron.lastStatus.replace(/_/g, ' ')}
          </p>
        </div>
      </div>

      {/* Currently Below Threshold */}
      <section className="bg-white rounded-2xl border border-[#E8E0D5] p-6 shadow-warm space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#1C1917]">
          Items Currently Below Threshold ({data.lowStockItems.length})
        </h2>
        {data.lowStockItems.length === 0 ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-[#2E6F40] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Every inventory item is currently well stocked.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.lowStockItems.map((item) => (
              <div key={item._id} className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-[#1C1917]">{item.name}</span>
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-xs text-[#78716C] capitalize">{item.category}</p>
                <p className="text-xs font-bold text-amber-900">
                  {item.stock} {item.unit} left (threshold &lt; {item.lowStockThreshold})
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Email Logs */}
      <section className="bg-white rounded-2xl border border-[#E8E0D5] p-6 shadow-warm space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#1C1917]">Email Activity &amp; Outbox Preview</h2>
        {data.emailLogs.length === 0 ? (
          <p className="text-sm text-[#78716C] py-6 text-center">
            No emails logged yet. Register a user or click &ldquo;Run Stock Check Now&rdquo; above!
          </p>
        ) : (
          <div className="divide-y divide-[#F2ECE1]">
            {data.emailLogs.map((log) => (
              <div key={log._id} className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#FAF7F2] border border-[#E8E0D5] text-[#44403C]">
                      {log.type.replace(/_/g, ' ')}
                    </span>
                    <span className="font-semibold text-sm text-[#1C1917]">{log.subject}</span>
                  </div>
                  <p className="text-xs text-[#78716C] mt-0.5">
                    To: {log.to} · {formatDateTime(log.createdAt)} · Mode: {log.deliveryMode}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {log.actionUrl && (
                    <a
                      href={log.actionUrl}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E8E0D5] text-xs font-semibold text-[#C83E2B] hover:bg-[#FAF7F2]"
                    >
                      Open Link <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <button
                    onClick={() => setPreviewEmail(log)}
                    className="px-3 py-1 rounded-lg bg-[#1C1917] text-white text-xs font-semibold cursor-pointer"
                  >
                    Preview
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {previewEmail && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] bg-white rounded-2xl border border-[#E8E0D5] shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#E8E0D5] flex items-center justify-between">
              <div>
                <p className="font-semibold text-[#1C1917]">{previewEmail.subject}</p>
                <p className="text-xs text-[#78716C]">To: {previewEmail.to}</p>
              </div>
              <button
                onClick={() => setPreviewEmail(null)}
                className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
            <iframe
              title="Email preview"
              srcDoc={previewEmail.html}
              className="w-full h-[520px] bg-[#FAF7F2]"
              sandbox=""
            />
          </div>
        </div>
      )}
    </div>
  );
}
