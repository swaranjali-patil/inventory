import React, { useEffect, useState } from 'react';
import { Download, Upload, CheckCircle2, AlertCircle, FileSpreadsheet } from 'lucide-react';
import { apiRequest, getToken, isDemoOnlyMode } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { useToast } from '../../components/Toast';

interface PreviewRow {
  rowNumber: number;
  sku: string;
  productName: string;
  category: string;
  quantity: number;
  costPrice: number;
  isExisting: boolean;
  currentStock: number;
  valid: boolean;
  error?: string;
}

interface PreviewResponse {
  fileName: string;
  totalRows: number;
  validCount: number;
  invalidCount: number;
  rows: PreviewRow[];
}

interface ImportJob {
  _id: string;
  jobId: string;
  fileName: string;
  employeeName: string;
  status: string;
  totalRows: number;
  successCount: number;
  failedCount: number;
  createdAt: string;
}

export function ExcelImportPage() {
  const { showToast } = useToast();
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [jobs, setJobs] = useState<ImportJob[]>([]);

  const loadJobs = () => {
    apiRequest<{ jobs: ImportJob[] }>('/import/jobs')
      .then((res) => setJobs(res.jobs))
      .catch(() => {});
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const downloadTemplate = async () => {
    try {
      if (isDemoOnlyMode) {
        const blob = new Blob(['SKU,Product Name,Category,Quantity,Cost Price\nDEMO-001,Sample Product,General,10,100\n'], {
          type: 'text/csv',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'sample-stock-in-template.csv';
        a.click();
        URL.revokeObjectURL(url);
        return;
      }

      const base = import.meta.env.VITE_API_URL || '/api';
      const res = await fetch(`${base}/import/template`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'stock-in-template.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      showToast('Failed to download template', 'error');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiRequest<PreviewResponse>('/import/preview', {
        method: 'POST',
        body: formData,
      });
      setPreview(res);
      showToast(`Parsed ${res.totalRows} rows (${res.validCount} valid)`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to parse Excel', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const confirmImport = async () => {
    if (!preview) return;
    setConfirming(true);
    try {
      const res = await apiRequest<{ job: ImportJob }>('/import/confirm', {
        method: 'POST',
        body: JSON.stringify({ fileName: preview.fileName, rows: preview.rows }),
      });
      showToast(
        `Import complete: ${res.job.successCount} succeeded, ${res.job.failedCount} failed`,
        'success'
      );
      setPreview(null);
      loadJobs();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Import failed', 'error');
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Excel Bulk Stock-In</h2>
          <p className="text-sm text-slate-500">
            Upload .xlsx or .xls files to add stock or create new SKUs in batches
          </p>
        </div>
        <button
          onClick={downloadTemplate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer self-start"
        >
          <Download className="w-4 h-4 text-teal-600" />
          {isDemoOnlyMode ? 'Download Sample CSV' : 'Download Template'}
        </button>
      </div>

      {/* Upload Box */}
      <div className="bg-white rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center">
        <FileSpreadsheet className="w-10 h-10 text-teal-600 mx-auto mb-3" />
        <p className="text-sm font-semibold text-slate-800">
          {uploading ? 'Validating Excel rows...' : 'Select an Excel file (.xlsx / .xls) to preview'}
        </p>
        <p className="text-xs text-slate-500 mt-1 mb-4">
          Columns: SKU, Product Name, Category, Quantity, Cost Price
        </p>
        <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer">
          <Upload className="w-4 h-4" />
          <span>Choose Excel File</span>
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      {/* Preview Table */}
      {preview && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50">
            <div>
              <p className="text-sm font-bold text-slate-900">{preview.fileName}</p>
              <p className="text-xs text-slate-500">
                Total: {preview.totalRows} •{' '}
                <span className="text-emerald-700 font-semibold">{preview.validCount} Valid</span> •{' '}
                <span className="text-rose-700 font-semibold">{preview.invalidCount} Invalid</span>
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPreview(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600"
              >
                Discard
              </button>
              <button
                disabled={confirming || preview.validCount === 0}
                onClick={confirmImport}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {confirming ? 'Processing Batch...' : `Confirm Import (${preview.validCount} Rows)`}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                  <th className="px-4 py-2.5">Row</th>
                  <th className="px-4 py-2.5">SKU</th>
                  <th className="px-4 py-2.5">Product</th>
                  <th className="px-4 py-2.5 text-right">Qty</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {preview.rows.map((r) => (
                  <tr key={r.rowNumber} className={r.valid ? '' : 'bg-rose-50/50'}>
                    <td className="px-4 py-2.5 text-slate-500">{r.rowNumber}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{r.sku || '—'}</td>
                    <td className="px-4 py-2.5 text-slate-700">
                      {r.productName || '—'}{' '}
                      {r.isExisting && (
                        <span className="text-[11px] text-teal-700 font-medium">
                          (Existing: {r.currentStock})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold">{r.quantity}</td>
                    <td className="px-4 py-2.5">
                      {r.valid ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                          <AlertCircle className="w-3.5 h-3.5" /> {r.error}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recent Import Jobs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <h3 className="text-base font-bold text-slate-900 mb-3">Recent Import Jobs</h3>
        {jobs.length === 0 ? (
          <p className="text-sm text-slate-400">No Excel imports yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase text-slate-500 border-b border-slate-100">
                  <th className="pb-2">Job ID</th>
                  <th className="pb-2">File</th>
                  <th className="pb-2">Imported By</th>
                  <th className="pb-2 text-right">Success / Failed</th>
                  <th className="pb-2 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((j) => (
                  <tr key={j._id}>
                    <td className="py-2.5 font-medium text-slate-900">{j.jobId}</td>
                    <td className="py-2.5 text-slate-700">{j.fileName}</td>
                    <td className="py-2.5 text-slate-600">{j.employeeName}</td>
                    <td className="py-2.5 text-right">
                      <span className="text-emerald-700 font-semibold">{j.successCount}</span> /{' '}
                      <span className="text-rose-600 font-semibold">{j.failedCount}</span>
                    </td>
                    <td className="py-2.5 text-right text-slate-500">{formatDateTime(j.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
