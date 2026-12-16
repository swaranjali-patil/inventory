import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Employee } from '../models/Employee.js';
import { User } from '../models/User.js';
import { Attendance } from '../models/Attendance.js';
import { Sale } from '../models/Sale.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, requireRole('admin'));

const createEmployeeSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  mobile: z.string().min(7, 'Valid mobile number is required'),
  email: z.string().email('Valid email is required'),
  address: z.string().optional().default(''),
  designation: z.string().min(2, 'Designation is required'),
  joiningDate: z.string().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  status: z.enum(['active', 'inactive']).optional().default('active'),
});

const updateEmployeeSchema = z.object({
  fullName: z.string().min(2).optional(),
  mobile: z.string().min(7).optional(),
  address: z.string().optional(),
  designation: z.string().min(2).optional(),
  joiningDate: z.string().optional(),
  status: z.enum(['active', 'inactive']).optional(),
  password: z.string().min(6).optional(),
});

async function getNextEmployeeId(): Promise<string> {
  const last = await Employee.findOne().sort({ createdAt: -1 }).select('employeeId').lean();
  if (!last?.employeeId) return 'EMP-0001';
  const match = last.employeeId.match(/(\d+)$/);
  const nextNum = match ? parseInt(match[1], 10) + 1 : 1;
  return `EMP-${String(nextNum).padStart(4, '0')}`;
}

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const sortBy = String(req.query.sortBy || 'createdAt');
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

    const filter: Record<string, unknown> = {};
    if (status === 'active' || status === 'inactive') {
      filter.status = status;
    }
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { mobile: { $regex: search, $options: 'i' } },
        { designation: { $regex: search, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      Employee.find(filter)
        .sort({ [sortBy]: sortOrder })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Employee.countDocuments(filter),
    ]);

    res.json({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    console.error('List employees error:', err);
    res.status(500).json({ message: 'Failed to fetch employees' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = createEmployeeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Validation failed' });
      return;
    }

    const data = parsed.data;
    const existingUser = await User.findOne({ email: data.email.toLowerCase().trim() });
    if (existingUser) {
      res.status(409).json({ message: 'An account with this email already exists' });
      return;
    }

    const employeeId = await getNextEmployeeId();
    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = await User.create({
      email: data.email.toLowerCase().trim(),
      passwordHash,
      role: 'employee',
      fullName: data.fullName.trim(),
      isActive: data.status === 'active',
    });

    const employee = await Employee.create({
      employeeId,
      fullName: data.fullName.trim(),
      mobile: data.mobile.trim(),
      email: data.email.toLowerCase().trim(),
      address: data.address.trim(),
      designation: data.designation.trim(),
      joiningDate: data.joiningDate ? new Date(data.joiningDate) : new Date(),
      status: data.status,
      userRef: user._id,
    });

    user.employeeRef = employee._id;
    await user.save();

    res.status(201).json({ employee });
  } catch (err) {
    console.error('Create employee error:', err);
    res.status(500).json({ message: 'Failed to create employee' });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const employee = await Employee.findById(req.params.id).lean();
    if (!employee) {
      res.status(404).json({ message: 'Employee not found' });
      return;
    }

    const [recentAttendance, salesStats] = await Promise.all([
      Attendance.find({ employeeRef: employee._id }).sort({ dateKey: -1 }).limit(15).lean(),
      Sale.aggregate([
        { $match: { employeeRef: employee._id, status: 'completed' } },
        {
          $group: {
            _id: null,
            totalSales: { $sum: 1 },
            totalUnits: { $sum: '$totalUnits' },
            totalRevenue: { $sum: '$totalAmount' },
          },
        },
      ]),
    ]);

    res.json({
      employee,
      recentAttendance,
      salesSummary: salesStats[0] || { totalSales: 0, totalUnits: 0, totalRevenue: 0 },
    });
  } catch (err) {
    console.error('Get employee error:', err);
    res.status(500).json({ message: 'Failed to load employee details' });
  }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = updateEmployeeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Validation failed' });
      return;
    }

    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      res.status(404).json({ message: 'Employee not found' });
      return;
    }

    const data = parsed.data;
    if (data.fullName !== undefined) employee.fullName = data.fullName.trim();
    if (data.mobile !== undefined) employee.mobile = data.mobile.trim();
    if (data.address !== undefined) employee.address = data.address.trim();
    if (data.designation !== undefined) employee.designation = data.designation.trim();
    if (data.joiningDate !== undefined) employee.joiningDate = new Date(data.joiningDate);
    if (data.status !== undefined) employee.status = data.status;

    await employee.save();

    const userUpdate: Record<string, unknown> = {};
    if (data.fullName !== undefined) userUpdate.fullName = data.fullName.trim();
    if (data.status !== undefined) userUpdate.isActive = data.status === 'active';
    if (data.password) userUpdate.passwordHash = await bcrypt.hash(data.password, 10);

    if (Object.keys(userUpdate).length > 0) {
      await User.findByIdAndUpdate(employee.userRef, userUpdate);
    }

    res.json({ employee });
  } catch (err) {
    console.error('Update employee error:', err);
    res.status(500).json({ message: 'Failed to update employee' });
  }
});

export default router;
