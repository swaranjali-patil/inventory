import React, { useEffect, useState } from 'react';
import { Search, Plus, Trash2, ShoppingCart, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatCurrency } from '../../lib/format';
import { useToast } from '../../components/Toast';

interface Product {
  _id: string;
  sku: string;
  name: string;
  sellingPrice: number;
  availableQuantity: number;
}

interface CartItem {
  product: Product;
  quantity: number;
}

export function CreateSalePage() {
  const { showToast } = useToast();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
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

  const addToCart = (product: Product) => {
    if (product.availableQuantity <= 0) {
      showToast(`${product.name} is out of stock`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.product._id === product._id);
      if (existing) {
        if (existing.quantity >= product.availableQuantity) {
          showToast(`Max available stock (${product.availableQuantity}) reached`, 'error');
          return prev;
        }
        return prev.map((c) =>
          c.product._id === product._id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setQuery('');
    setResults([]);
  };

  const updateQty = (productId: string, qty: number) => {
    setCart((prev) =>
      prev.map((c) => {
        if (c.product._id !== productId) return c;
        const clamped = Math.max(1, Math.min(qty, c.product.availableQuantity));
        return { ...c, quantity: clamped };
      })
    );
  };

  const removeItem = (productId: string) => {
    setCart((prev) => prev.filter((c) => c.product._id !== productId));
  };

  const totalAmount = cart.reduce((sum, c) => sum + c.product.sellingPrice * c.quantity, 0);
  const totalUnits = cart.reduce((sum, c) => sum + c.quantity, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('Add at least one product to the sale', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ sale: { saleId: string } }>('/sales', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerMobile,
          customerNotes,
          items: cart.map((c) => ({ productId: c.product._id, quantity: c.quantity })),
        }),
      });
      showToast(`Sale ${res.sale.saleId} completed! Stock updated.`, 'success');
      setCart([]);
      setCustomerName('');
      setCustomerMobile('');
      setCustomerNotes('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to complete sale', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Create Customer Sale</h2>
        <p className="text-sm text-slate-500">
          Search products, verify stock, and record customer purchase
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Product Search & Cart */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-2">
              Search & Add Products
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by product name, SKU, or barcode..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {results.length > 0 && (
              <div className="mt-2 border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-60 overflow-y-auto">
                {results.map((p) => (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => addToCart(p)}
                    className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between text-sm cursor-pointer"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500">
                        {p.sku} • Stock: {p.availableQuantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-slate-900">
                        {formatCurrency(p.sellingPrice)}
                      </span>
                      <Plus className="w-4 h-4 text-teal-600" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-teal-600" />
              Sale Items ({cart.length})
            </h3>
            {cart.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">
                No products added yet. Search above to add items.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {cart.map(({ product, quantity }) => (
                  <div
                    key={product._id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{product.name}</p>
                      <p className="text-xs text-slate-500">
                        {product.sku} • {formatCurrency(product.sellingPrice)} each • Max{' '}
                        {product.availableQuantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        min={1}
                        max={product.availableQuantity}
                        value={quantity}
                        onChange={(e) => updateQty(product._id, Number(e.target.value))}
                        className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm text-center"
                      />
                      <span className="w-24 text-right text-sm font-bold text-slate-900">
                        {formatCurrency(product.sellingPrice * quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(product._id)}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Customer & Checkout */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4 h-fit"
        >
          <h3 className="text-base font-bold text-slate-900">Customer Details</h3>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Customer Name *
            </label>
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Rajesh Kumar"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Mobile Number *
            </label>
            <input
              required
              value={customerMobile}
              onChange={(e) => setCustomerMobile(e.target.value)}
              placeholder="+91 98765 00000"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Notes (Optional)
            </label>
            <input
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              placeholder="Invoice / delivery note"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Total Units</span>
              <span className="font-semibold">{totalUnits}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-slate-900">
              <span>Total Amount</span>
              <span>{formatCurrency(totalAmount)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || cart.length === 0}
            className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? 'Processing Sale...' : 'Confirm & Complete Sale'}
          </button>
        </form>
      </div>
    </div>
  );
}
