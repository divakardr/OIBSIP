import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Save, AlertTriangle, CheckCircle2, X, History } from 'lucide-react';
import { api } from '../../api/client';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { CATEGORY_LABELS, formatCurrency, formatTimeAgo } from '../../utils/format';

export default function AdminInventoryPage() {
  const { socket } = useSocket();
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');
  const [edits, setEdits] = useState({});
  const [savingId, setSavingId] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'veggie',
    price: 30,
    stock: 40,
    lowStockThreshold: 20,
    unit: 'portions',
    description: '',
    colorHex: '#4E7A3E',
  });

  const load = useCallback(async () => {
    try {
      const [invRes, logRes] = await Promise.all([
        api.get('/admin/inventory'),
        api.get('/admin/stock-logs'),
      ]);
      setItems(invRes.items);
      setLogs(logRes.logs);
    } catch {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return undefined;
    socket.on('inventory:updated', load);
    return () => socket.off('inventory:updated', load);
  }, [socket, load]);

  const setDraft = (id, field, value) => {
    setEdits((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [field]: value },
    }));
  };

  const handleSave = async (item) => {
    const draft = edits[item._id] || {};
    const payload = {
      stock: draft.stock !== undefined ? Number(draft.stock) : item.stock,
      lowStockThreshold:
        draft.lowStockThreshold !== undefined ? Number(draft.lowStockThreshold) : item.lowStockThreshold,
      price: draft.price !== undefined ? Number(draft.price) : item.price,
    };

    setSavingId(item._id);
    try {
      await api.patch(`/admin/inventory/${item._id}`, payload);
      toast.success(`Updated ${item.name}`);
      setEdits((prev) => {
        const next = { ...prev };
        delete next[item._id];
        return next;
      });
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingId('');
    }
  };

  const quickRestock = async (item, delta) => {
    try {
      await api.patch(`/admin/inventory/${item._id}`, {
        delta,
        note: `Quick restock +${delta}`,
      });
      toast.success(`Added +${delta} ${item.unit} to ${item.name}`);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/inventory', newItem);
      toast.success(`Added ${newItem.name} to inventory`);
      setShowAdd(false);
      setNewItem({
        name: '',
        category: 'veggie',
        price: 30,
        stock: 40,
        lowStockThreshold: 20,
        unit: 'portions',
        description: '',
        colorHex: '#4E7A3E',
      });
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingSpinner label="Loading inventory..." />;

  const lowCount = items.filter((i) => i.stock < i.lowStockThreshold).length;
  const visible = tab === 'all' ? items : tab === 'low' ? items.filter((i) => i.stock < i.lowStockThreshold) : items.filter((i) => i.category === tab);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            Inventory Management
          </h1>
          <p className="text-sm text-[#78716C] mt-1">
            Auto-decremented on every confirmed order. Edit quantities and low-stock alert thresholds inline.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowLogs((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#E8E0D5] text-xs font-semibold text-[#1C1917] cursor-pointer"
          >
            <History className="w-4 h-4" /> Stock History
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Item
          </button>
        </div>
      </div>

      {lowCount > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>
            <strong>{lowCount} item{lowCount > 1 ? 's are' : ' is'} below threshold.</strong> Our scheduled <code className="font-mono text-xs">node-cron</code> job monitors these automatically and emails alerts to the admin.
          </span>
        </div>
      )}

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `All (${items.length})` },
          { id: 'low', label: `Low Stock (${lowCount})` },
          { id: 'base', label: CATEGORY_LABELS.base },
          { id: 'sauce', label: CATEGORY_LABELS.sauce },
          { id: 'cheese', label: CATEGORY_LABELS.cheese },
          { id: 'veggie', label: CATEGORY_LABELS.veggie },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[#1C1917] text-white border-[#1C1917]'
                : 'bg-white text-[#57534E] border-[#E8E0D5] hover:border-[#1C1917]/30'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Inventory table */}
      <div className="bg-white rounded-2xl border border-[#E8E0D5] shadow-warm overflow-x-auto">
        <table className="w-full text-sm min-w-[780px]">
          <thead className="bg-[#FAF7F2] border-b border-[#E8E0D5] text-left text-xs font-semibold text-[#78716C] uppercase tracking-wider">
            <tr>
              <th className="px-5 py-3.5">Item</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Stock</th>
              <th className="px-4 py-3.5">Alert Threshold</th>
              <th className="px-4 py-3.5">Unit Price (₹)</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2ECE1]">
            {visible.map((item) => {
              const draft = edits[item._id] || {};
              const isDirty = Object.keys(draft).length > 0;
              const isLow = item.stock < item.lowStockThreshold;
              const isOut = item.stock <= 0;
              return (
                <tr key={item._id} className="hover:bg-[#FAF7F2]/60 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: item.colorHex }}
                      />
                      <div>
                        <p className="font-semibold text-[#1C1917]">{item.name}</p>
                        <p className="text-xs text-[#78716C]">Updated {formatTimeAgo(item.updatedAt)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 capitalize text-[#57534E]">{item.category}</td>
                  <td className="px-4 py-3.5">
                    {isOut ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200">
                        Out of Stock
                      </span>
                    ) : isLow ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        <AlertTriangle className="w-3 h-3" /> Low Stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-[#2E6F40] border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" /> In Stock
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        value={draft.stock !== undefined ? draft.stock : item.stock}
                        onChange={(e) => setDraft(item._id, 'stock', e.target.value)}
                        className="w-20 px-2.5 py-1.5 rounded-lg border border-[#E8E0D5] bg-white font-mono text-xs font-semibold"
                      />
                      <span className="text-xs text-[#78716C]">{item.unit}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <input
                      type="number"
                      min={0}
                      value={
                        draft.lowStockThreshold !== undefined
                          ? draft.lowStockThreshold
                          : item.lowStockThreshold
                      }
                      onChange={(e) => setDraft(item._id, 'lowStockThreshold', e.target.value)}
                      className="w-20 px-2.5 py-1.5 rounded-lg border border-[#E8E0D5] bg-white font-mono text-xs"
                    />
                  </td>
                  <td className="px-4 py-3.5">
                    <input
                      type="number"
                      min={0}
                      value={draft.price !== undefined ? draft.price : item.price}
                      onChange={(e) => setDraft(item._id, 'price', e.target.value)}
                      className="w-20 px-2.5 py-1.5 rounded-lg border border-[#E8E0D5] bg-white font-mono text-xs"
                    />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => quickRestock(item, 25)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-emerald-50 border border-[#E8E0D5] text-xs font-semibold text-[#2E6F40] cursor-pointer"
                      >
                        +25
                      </button>
                      <button
                        onClick={() => handleSave(item)}
                        disabled={!isDirty || savingId === item._id}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1C1917] hover:bg-[#C83E2B] text-white text-xs font-semibold disabled:opacity-30 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" /> Save
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Stock Movement Logs */}
      {showLogs && (
        <section className="bg-white rounded-2xl border border-[#E8E0D5] p-6 shadow-warm space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#1C1917]">Recent Stock Movements</h2>
          {logs.length === 0 ? (
            <p className="text-sm text-[#78716C]">No stock changes logged yet.</p>
          ) : (
            <div className="divide-y divide-[#F2ECE1] max-h-80 overflow-y-auto">
              {logs.map((log) => (
                <div key={log._id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-semibold text-[#1C1917]">{log.itemName}</span>
                    <span className="text-[#78716C]"> · {log.note || log.reason}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-mono">
                    <span className={log.change < 0 ? 'text-[#C83E2B] font-bold' : 'text-[#2E6F40] font-bold'}>
                      {log.change > 0 ? `+${log.change}` : log.change}
                    </span>
                    <span className="text-[#78716C]">
                      {log.previousStock} → {log.newStock}
                    </span>
                    <span className="text-[#A8A29E]">{formatTimeAgo(log.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Add item modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#E8E0D5] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#1C1917]">Add Inventory Item</h2>
              <button onClick={() => setShowAdd(false)} className="text-[#78716C] hover:text-[#1C1917] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                required
                placeholder="Item name (e.g. Caramelized Onions)"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D5] text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newItem.category}
                  onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-[#E8E0D5] text-sm bg-white"
                >
                  <option value="base">Pizza Base</option>
                  <option value="sauce">Sauce</option>
                  <option value="cheese">Cheese</option>
                  <option value="veggie">Vegetable</option>
                </select>
                <input
                  type="number"
                  min={0}
                  required
                  placeholder="Price (₹)"
                  value={newItem.price}
                  onChange={(e) => setNewItem({ ...newItem, price: Number(e.target.value) })}
                  className="px-3.5 py-2.5 rounded-xl border border-[#E8E0D5] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={0}
                  required
                  placeholder="Initial Stock"
                  value={newItem.stock}
                  onChange={(e) => setNewItem({ ...newItem, stock: Number(e.target.value) })}
                  className="px-3.5 py-2.5 rounded-xl border border-[#E8E0D5] text-sm"
                />
                <input
                  type="number"
                  min={0}
                  required
                  placeholder="Low Threshold"
                  value={newItem.lowStockThreshold}
                  onChange={(e) => setNewItem({ ...newItem, lowStockThreshold: Number(e.target.value) })}
                  className="px-3.5 py-2.5 rounded-xl border border-[#E8E0D5] text-sm"
                />
              </div>
              <input
                placeholder="Short description"
                value={newItem.description}
                onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D5] text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white font-semibold text-sm cursor-pointer"
              >
                Create Item ({formatCurrency(newItem.price)})
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
