import React, { useEffect, useState } from 'react';
import { MapPin, Navigation, Save } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../components/Toast';

interface AttendanceSettings {
  locationName: string;
  locationAddress: string;
  latitude: number;
  longitude: number;
  allowedRadiusMeters: number;
  geofencingEnabled: boolean;
}

export function LocationSettingsPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState<AttendanceSettings>({
    locationName: 'Main Office',
    locationAddress: '',
    latitude: 12.9716,
    longitude: 77.5946,
    allowedRadiusMeters: 100,
    geofencingEnabled: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest<{ settings: AttendanceSettings }>('/attendance/settings')
      .then((res) => setForm(res.settings))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        }));
        showToast('Current device coordinates captured', 'success');
      },
      (err) => {
        showToast(`Location error: ${err.message}`, 'error');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest<{ settings: AttendanceSettings }>('/attendance/settings', {
        method: 'PUT',
        body: JSON.stringify({
          ...form,
          latitude: Number(form.latitude),
          longitude: Number(form.longitude),
          allowedRadiusMeters: Number(form.allowedRadiusMeters),
        }),
      });
      setForm(res.settings);
      showToast('Attendance location settings saved', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-400">Loading location settings...</div>;
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Attendance Location & Geofence</h2>
        <p className="text-sm text-slate-500">
          Configure the official office coordinates and permitted punch-in/out radius
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5"
      >
        <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div>
            <p className="text-sm font-semibold text-slate-900">Enable Geofencing</p>
            <p className="text-xs text-slate-500">
              Block employee punch-in/out outside the allowed radius
            </p>
          </div>
          <input
            type="checkbox"
            checked={form.geofencingEnabled}
            onChange={(e) => setForm({ ...form, geofencingEnabled: e.target.checked })}
            className="w-5 h-5 accent-teal-600 cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Location Name *</label>
            <input
              required
              value={form.locationName}
              onChange={(e) => setForm({ ...form, locationName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Allowed Radius (meters) *
            </label>
            <input
              type="number"
              min={10}
              max={50000}
              required
              value={form.allowedRadiusMeters}
              onChange={(e) => setForm({ ...form, allowedRadiusMeters: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Location Address</label>
          <input
            value={form.locationAddress}
            onChange={(e) => setForm({ ...form, locationAddress: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Latitude *</label>
            <input
              type="number"
              step="any"
              required
              value={form.latitude}
              onChange={(e) => setForm({ ...form, latitude: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Longitude *</label>
            <input
              type="number"
              step="any"
              required
              value={form.longitude}
              onChange={(e) => setForm({ ...form, longitude: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={useCurrentLocation}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
          >
            <Navigation className="w-4 h-4 text-teal-600" />
            Use Current Device Location
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      <div className="bg-teal-50 border border-teal-200 rounded-2xl p-4 flex items-start gap-3">
        <MapPin className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
        <p className="text-xs text-teal-900 leading-relaxed">
          <strong>Tip for Live Demo:</strong> Click <em>Use Current Device Location</em> to set the
          official office to your current GPS coordinates so you can demonstrate both inside-geofence
          and outside-geofence punch-in behavior live.
        </p>
      </div>
    </div>
  );
}
