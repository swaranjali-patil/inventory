import { useEffect, useRef, useState } from 'react';
import { Camera, MapPin, CheckCircle2, AlertTriangle, RefreshCw, Clock } from 'lucide-react';
import { apiRequest, isDemoOnlyMode } from '../../lib/api';
import { formatDateTime, formatTime } from '../../lib/format';
import { useToast } from '../../components/Toast';

interface AttendanceSettings {
  locationName: string;
  latitude: number;
  longitude: number;
  allowedRadiusMeters: number;
  geofencingEnabled: boolean;
}

interface AttendanceRecord {
  _id: string;
  dateKey: string;
  status: 'punched_in' | 'punched_out';
  totalMinutes?: number;
  punchIn: { timestamp: string; distanceMeters: number; photoUrl: string };
  punchOut?: { timestamp: string; distanceMeters: number; photoUrl: string };
}

function calcDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function EmployeeAttendancePage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<AttendanceSettings | null>(null);
  const [today, setToday] = useState<AttendanceRecord | null>(null);
  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [now, setNow] = useState(new Date());

  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [locError, setLocError] = useState<string | null>(null);
  const [checkingLoc, setCheckingLoc] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      const [sRes, tRes, hRes] = await Promise.all([
        apiRequest<{ settings: AttendanceSettings }>('/attendance/settings'),
        apiRequest<{ today: AttendanceRecord | null }>('/attendance/today'),
        apiRequest<{ items: AttendanceRecord[] }>('/attendance/history?limit=10'),
      ]);
      setSettings(sRes.settings);
      setToday(tRes.today);
      setHistory(hRes.items);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => {
      clearInterval(timer);
      stopCamera();
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const verifyLocationAndStartCamera = () => {
    if (!navigator.geolocation) {
      setLocError('Geolocation is not supported by your browser');
      return;
    }
    setCheckingLoc(true);
    setLocError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords({ lat, lng });

        if (settings) {
          const dist = calcDistanceMeters(lat, lng, settings.latitude, settings.longitude);
          setDistance(dist);
          if (settings.geofencingEnabled && dist > settings.allowedRadiusMeters) {
            setLocError(
              `You are ${dist}m away from ${settings.locationName} (max ${settings.allowedRadiusMeters}m allowed).`
            );
            setCheckingLoc(false);
            return;
          }
        }

        setCheckingLoc(false);
        // Start live camera
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
            audio: false,
          });
          streamRef.current = stream;
          setCameraActive(true);
          setTimeout(() => {
            if (videoRef.current) {
              videoRef.current.srcObject = stream;
            }
          }, 50);
        } catch (camErr) {
          setLocError(
            camErr instanceof Error
              ? `Camera permission denied: ${camErr.message}`
              : 'Unable to access camera'
          );
        }
      },
      (err) => {
        setCheckingLoc(false);
        setLocError(`Location permission error: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          setCapturedBlob(blob);
          setCapturedPreview(URL.createObjectURL(blob));
          stopCamera();
        }
      },
      'image/jpeg',
      0.85
    );
  };

  const submitAttendance = async (action: 'punch-in' | 'punch-out') => {
    if (!capturedBlob || !coords) return;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('photo', capturedBlob, `${action}.jpg`);
      formData.append('latitude', String(coords.lat));
      formData.append('longitude', String(coords.lng));

      await apiRequest(`/attendance/${action}`, {
        method: 'POST',
        body: formData,
      });

      showToast(
        action === 'punch-in' ? 'Punched in successfully!' : 'Punched out successfully!',
        'success'
      );
      setCapturedBlob(null);
      setCapturedPreview(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Attendance submission failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const isPunchedIn = today?.status === 'punched_in';
  const isCompletedToday = today?.status === 'punched_out';
  const nextAction: 'punch-in' | 'punch-out' = isPunchedIn ? 'punch-out' : 'punch-in';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Location-Based Attendance</h2>
        <p className="text-sm text-slate-500">
          Live GPS geofence verification & mandatory camera capture
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Action Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Current Time
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-0.5">
                {now.toLocaleTimeString('en-IN')}
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                isPunchedIn
                  ? 'bg-emerald-100 text-emerald-700'
                  : isCompletedToday
                  ? 'bg-slate-200 text-slate-700'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              {isPunchedIn ? 'Punched In' : isCompletedToday ? 'Completed Today' : 'Not Punched In'}
            </span>
          </div>

          {settings && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-800">{settings.locationName}</p>
                <p>
                  Geofence: {settings.geofencingEnabled ? `Enabled (${settings.allowedRadiusMeters}m)` : 'Disabled'}
                  {distance !== null && ` • Your distance: ${distance}m`}
                </p>
              </div>
            </div>
          )}

          {locError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{locError}</span>
            </div>
          )}

          {/* Camera / Preview */}
          {cameraActive && (
            <div className="space-y-3">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full rounded-xl bg-slate-900 aspect-video object-cover"
              />
              <button
                type="button"
                onClick={capturePhoto}
                className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Capture Live Photo
              </button>
            </div>
          )}

          {capturedPreview && (
            <div className="space-y-3">
              <img
                src={capturedPreview}
                alt="Captured attendance"
                className="w-full rounded-xl aspect-video object-cover border border-slate-200"
              />
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCapturedPreview(null);
                    setCapturedBlob(null);
                    verifyLocationAndStartCamera();
                  }}
                  className="py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" /> Retake
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitAttendance(nextAction)}
                  className="py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {submitting
                    ? 'Submitting...'
                    : nextAction === 'punch-in'
                    ? 'Confirm Punch In'
                    : 'Confirm Punch Out'}
                </button>
              </div>
            </div>
          )}

          {!cameraActive && !capturedPreview && !isCompletedToday && (
            isDemoOnlyMode ? (
              <p className="rounded-xl bg-amber-50 px-4 py-3 text-center text-sm text-amber-800">
                Attendance actions are disabled for sample data.
              </p>
            ) : (
              <button
                type="button"
                disabled={checkingLoc}
                onClick={verifyLocationAndStartCamera}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <Clock className="w-4 h-4" />
                {checkingLoc
                  ? 'Verifying GPS Location...'
                  : isPunchedIn
                  ? 'Start Punch Out'
                  : 'Start Punch In'}
              </button>
            )
          )}

          {isCompletedToday && today && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
              <p className="font-semibold">Today&apos;s attendance is complete.</p>
              <p>
                In: {formatTime(today.punchIn.timestamp)} • Out:{' '}
                {today.punchOut ? formatTime(today.punchOut.timestamp) : '—'} ({today.totalMinutes || 0} mins)
              </p>
            </div>
          )}
        </div>

        {/* History Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">My Attendance History</h3>
          {history.length === 0 ? (
            <p className="text-sm text-slate-400">No attendance records yet.</p>
          ) : (
            <div className="space-y-3">
              {history.map((h) => (
                <div
                  key={h._id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{h.dateKey}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      In: {formatDateTime(h.punchIn.timestamp)} ({h.punchIn.distanceMeters}m)
                    </p>
                    {h.punchOut && (
                      <p className="text-xs text-slate-500">
                        Out: {formatDateTime(h.punchOut.timestamp)} • {h.totalMinutes} mins
                      </p>
                    )}
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      h.status === 'punched_in'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {h.status === 'punched_in' ? 'Active' : 'Done'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
