import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { z } from 'zod';
import { Attendance } from '../models/Attendance.js';
import { AttendanceSettings } from '../models/AttendanceSettings.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';
import { calculateDistanceMeters } from '../utils/geo.js';

const router = Router();
router.use(authenticate);

const uploadDir = path.resolve(process.cwd(), 'uploads', 'attendance');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (req: AuthRequest, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    const empCode = req.user?.employeeId || 'EMP';
    cb(null, `${empCode}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: (Number(process.env.MAX_UPLOAD_SIZE_MB) || 10) * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed for attendance photographs'));
    }
  },
});

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

async function getOrCreateSettings() {
  let settings = await AttendanceSettings.findOne();
  if (!settings) {
    settings = await AttendanceSettings.create({
      locationName: 'Main Office',
      locationAddress: 'Corporate HQ, Tech Park',
      latitude: 12.9716,
      longitude: 77.5946,
      allowedRadiusMeters: 100,
      geofencingEnabled: true,
    });
  }
  return settings;
}

router.get('/settings', async (_req: AuthRequest, res: Response) => {
  try {
    const settings = await getOrCreateSettings();
    res.json({ settings });
  } catch (err) {
    console.error('Get attendance settings error:', err);
    res.status(500).json({ message: 'Failed to load attendance settings' });
  }
});

const settingsSchema = z.object({
  locationName: z.string().min(2),
  locationAddress: z.string().optional().default(''),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  allowedRadiusMeters: z.number().min(10).max(50000),
  geofencingEnabled: z.boolean(),
});

router.put('/settings', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    const parsed = settingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid settings' });
      return;
    }

    const settings = await getOrCreateSettings();
    Object.assign(settings, parsed.data, { updatedBy: req.user?.userId });
    await settings.save();

    res.json({ settings });
  } catch (err) {
    console.error('Update attendance settings error:', err);
    res.status(500).json({ message: 'Failed to update attendance settings' });
  }
});

router.get('/today', requireRole('employee'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user?.employeeRef) {
      res.status(400).json({ message: 'Employee profile not linked' });
      return;
    }
    const dateKey = getTodayKey();
    const record = await Attendance.findOne({
      employeeRef: req.user.employeeRef,
      dateKey,
    })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ today: record || null, dateKey });
  } catch (err) {
    console.error('Get today attendance error:', err);
    res.status(500).json({ message: 'Failed to load today attendance' });
  }
});

router.post(
  '/punch-in',
  requireRole('employee'),
  upload.single('photo'),
  async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user?.employeeRef || !req.user.employeeId) {
        res.status(400).json({ message: 'Employee profile not linked' });
        return;
      }

      if (!req.file) {
        res.status(400).json({ message: 'A live camera photograph is mandatory for punch-in' });
        return;
      }

      const latitude = Number(req.body.latitude);
      const longitude = Number(req.body.longitude);
      if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
        fs.unlink(req.file.path, () => {});
        res.status(400).json({ message: 'Valid GPS coordinates are required' });
        return;
      }

      const dateKey = getTodayKey();
      const existingActive = await Attendance.findOne({
        employeeRef: req.user.employeeRef,
        dateKey,
        status: 'punched_in',
      });

      if (existingActive) {
        fs.unlink(req.file.path, () => {});
        res.status(409).json({ message: 'You are already punched in for today. Please punch out first.' });
        return;
      }

      const settings = await getOrCreateSettings();
      const distanceMeters = calculateDistanceMeters(
        latitude,
        longitude,
        settings.latitude,
        settings.longitude
      );

      const geofencePassed = !settings.geofencingEnabled || distanceMeters <= settings.allowedRadiusMeters;
      if (!geofencePassed) {
        fs.unlink(req.file.path, () => {});
        res.status(403).json({
          message: `Outside allowed geofence (${distanceMeters}m away, max ${settings.allowedRadiusMeters}m from ${settings.locationName})`,
          distanceMeters,
          allowedRadiusMeters: settings.allowedRadiusMeters,
        });
        return;
      }

      const photoUrl = `/uploads/attendance/${req.file.filename}`;
      const record = await Attendance.create({
        employeeRef: req.user.employeeRef,
        employeeId: req.user.employeeId,
        dateKey,
        status: 'punched_in',
        punchIn: {
          timestamp: new Date(),
          latitude,
          longitude,
          distanceMeters,
          photoUrl,
          geofencePassed: true,
        },
      });

      res.status(201).json({ attendance: record });
    } catch (err) {
      console.error('Punch-in error:', err);
      res.status(500).json({ message: 'Failed to record punch-in' });
    }
  }
);

router.post(
  '/punch-out',
  requireRole('employee'),
  upload.single('photo'),
  async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user?.employeeRef) {
        res.status(400).json({ message: 'Employee profile not linked' });
        return;
      }

      if (!req.file) {
        res.status(400).json({ message: 'A live camera photograph is mandatory for punch-out' });
        return;
      }

      const latitude = Number(req.body.latitude);
      const longitude = Number(req.body.longitude);
      if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
        fs.unlink(req.file.path, () => {});
        res.status(400).json({ message: 'Valid GPS coordinates are required' });
        return;
      }

      const dateKey = getTodayKey();
      const activeSession = await Attendance.findOne({
        employeeRef: req.user.employeeRef,
        dateKey,
        status: 'punched_in',
      });

      if (!activeSession) {
        fs.unlink(req.file.path, () => {});
        res.status(400).json({ message: 'No active punch-in session found for today' });
        return;
      }

      const settings = await getOrCreateSettings();
      const distanceMeters = calculateDistanceMeters(
        latitude,
        longitude,
        settings.latitude,
        settings.longitude
      );

      const geofencePassed = !settings.geofencingEnabled || distanceMeters <= settings.allowedRadiusMeters;
      if (!geofencePassed) {
        fs.unlink(req.file.path, () => {});
        res.status(403).json({
          message: `Outside allowed geofence (${distanceMeters}m away, max ${settings.allowedRadiusMeters}m from ${settings.locationName})`,
          distanceMeters,
          allowedRadiusMeters: settings.allowedRadiusMeters,
        });
        return;
      }

      const now = new Date();
      const totalMinutes = Math.max(
        1,
        Math.round((now.getTime() - new Date(activeSession.punchIn.timestamp).getTime()) / 60000)
      );

      activeSession.status = 'punched_out';
      activeSession.punchOut = {
        timestamp: now,
        latitude,
        longitude,
        distanceMeters,
        photoUrl: `/uploads/attendance/${req.file.filename}`,
        geofencePassed: true,
      };
      activeSession.totalMinutes = totalMinutes;
      await activeSession.save();

      res.json({ attendance: activeSession });
    } catch (err) {
      console.error('Punch-out error:', err);
      res.status(500).json({ message: 'Failed to record punch-out' });
    }
  }
);

router.get('/history', requireRole('employee'), async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));

    const filter = { employeeRef: req.user?.employeeRef };
    const [items, total] = await Promise.all([
      Attendance.find(filter)
        .sort({ dateKey: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Attendance.countDocuments(filter),
    ]);

    res.json({
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  } catch (err) {
    console.error('Attendance history error:', err);
    res.status(500).json({ message: 'Failed to load attendance history' });
  }
});

router.get('/all', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const dateKey = String(req.query.dateKey || '').trim();
    const employeeId = String(req.query.employeeId || '').trim();
    const status = String(req.query.status || '').trim();

    const filter: Record<string, unknown> = {};
    if (dateKey) filter.dateKey = dateKey;
    if (employeeId) filter.employeeId = employeeId;
    if (status === 'punched_in' || status === 'punched_out') filter.status = status;

    const [items, total] = await Promise.all([
      Attendance.find(filter)
        .populate('employeeRef', 'fullName designation mobile')
        .sort({ dateKey: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Attendance.countDocuments(filter),
    ]);

    res.json({
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  } catch (err) {
    console.error('Admin attendance list error:', err);
    res.status(500).json({ message: 'Failed to load attendance records' });
  }
});

export default router;
