import React, { useEffect, useState } from 'react';
import { Search, PackagePlus, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../components/Toast';

interface Product {
  _id: string;
  sku: string;
  name: string;
  availableQuantity: number;
  costPrice: number;
}

export function ManualStockInPage() {
  const { showToast } = useToast();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);

  const [quantityToAdd, setQuantityToAdd] = useState(1);
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const t = setTimeout(() => {
      apiRequest<{ items: Product[] }>(`/products?search=${encodeURIComponent(query)}&limit=8`)
        .then((res) => setResults(res.items))
        .catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ product: Product }>('/products/stock-in', {
        method: 'POST',
        body: JSON.stringify({
          productId: selected._id,
          quantityToAdd: Number(quantityToAdd),
          referenceNumber,
          notes,
        }),
      });
      showToast(
        `Added ${quantityToAdd} units to ${res.product.name} (New stock: ${res.product.availableQuantity})`,
        'success'
      );
      setSelected(res.product);
      setQuantityToAdd(1);
      setReferenceNumber('');
      setNotes('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Stock-in failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Manual Stock-In</h2>
        <p className="text-sm text-slate-500">
          Search a product and safely add incoming inventory with audit tracking
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
        <div>
          <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
            Search Existing Product
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type product name, SKU, or barcode..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {results.length > 0 && (
            <div className="mt-2 border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-52 overflow-y-auto">
              {results.map((p) => (
                <button
                  key={p._id}
                  type="button"
                  onClick={() => {
                    setSelected(p);
                    setResults([]);
                    setQuery('');
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between text-sm cursor-pointer"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.sku}</p>
                  </div>
                  <span className="text-xs font-semibold text-teal-700">
                    Stock: {p.availableQuantity}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {selected && (
          <form onSubmit={handleSubmit} className="space-y-4 pt-3 border-t border-slate-100">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">{selected.name}</p>
                <p className="text-xs text-slate-500">SKU: {selected.sku}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Current Stock</p>
                <p className="text-lg font-bold text-slate-900">{selected.availableQuantity}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Quantity to Add *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={quantityToAdd}
                  onChange={(e) => setQuantityToAdd(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Updated Stock Preview
                </label>
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-bold text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  {selected.availableQuantity + (Number(quantityToAdd) || 0)} Units
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Reference Number (Optional)
              </label>
              <input
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="e.g. PO-2026-045"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Notes (Optional)</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Supplier delivery note..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <PackagePlus className="w-4 h-4" />
              {submitting ? 'Updating Inventory...' : 'Confirm Stock-In'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
