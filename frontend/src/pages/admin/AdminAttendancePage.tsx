import { useEffect, useState } from 'react';
import { Camera, MapPin, X } from 'lucide-react';
import { apiRequest, getAssetUrl } from '../../lib/api';
import { formatDateTime } from '../../lib/format';

interface AttendanceRecord {
  _id: string;
  employeeId: string;
  dateKey: string;
  status: 'punched_in' | 'punched_out';
  totalMinutes?: number;
  employeeRef?: { fullName: string; designation: string };
  punchIn: { timestamp: string; distanceMeters: number; photoUrl: string };
  punchOut?: { timestamp: string; distanceMeters: number; photoUrl: string };
}

export function AdminAttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [dateKey, setDateKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: '30', ...(dateKey ? { dateKey } : {}) });
    apiRequest<{ items: AttendanceRecord[] }>(`/attendance/all?${params}`)
      .then((res) => setRecords(res.items))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [dateKey]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Attendance Records</h2>
          <p className="text-sm text-slate-500">View employee punch-in/out logs, GPS distance, and live photos</p>
        </div>
        <input
          type="date"
          value={dateKey}
          onChange={(e) => setDateKey(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white self-start"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Punch In</th>
                <th className="px-4 py-3">Punch Out</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Photos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    Loading attendance...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No attendance records found.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {r.employeeRef?.fullName || r.employeeId}
                      </p>
                      <p className="text-xs text-slate-500">{r.employeeId}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{r.dateKey}</td>
                    <td className="px-4 py-3">
                      <p className="text-slate-900">{formatDateTime(r.punchIn.timestamp)}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-teal-600" />
                        {r.punchIn.distanceMeters}m away
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {r.punchOut ? (
                        <>
                          <p className="text-slate-900">{formatDateTime(r.punchOut.timestamp)}</p>
                          <p className="text-xs text-slate-500">{r.punchOut.distanceMeters}m away</p>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">Active session</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          r.status === 'punched_in'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {r.status === 'punched_in' ? 'Punched In' : 'Punched Out'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          onClick={() => setPreviewPhoto(getAssetUrl(r.punchIn.photoUrl))}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" /> In
                        </button>
                        {r.punchOut?.photoUrl && (
                          <button
                            onClick={() => setPreviewPhoto(getAssetUrl(r.punchOut!.photoUrl))}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
                          >
                            <Camera className="w-3.5 h-3.5" /> Out
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div className="relative bg-white rounded-2xl p-3 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setPreviewPhoto(null)}
              className="absolute top-4 right-4 bg-slate-900/70 text-white p-1.5 rounded-full"
            >
              <X className="w-4 h-4" />
            </button>
            <img src={previewPhoto} alt="Attendance capture" className="w-full rounded-xl object-cover" />
          </div>
        </div>
      )}
    </div>
  );
}
