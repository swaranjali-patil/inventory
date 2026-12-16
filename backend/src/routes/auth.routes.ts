import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest, signToken } from '../middleware/auth.js';

const router = Router();

const demoAccounts: Array<{ email: string; password: string; user: AuthRequest['user'] }> = [
  {
    email: 'admin@workforce.demo',
    password: 'Admin@123',
    user: {
      userId: 'demo-admin',
      email: 'admin@workforce.demo',
      role: 'admin',
      fullName: 'Vikram Mehta (Admin)',
    },
  },
  {
    email: 'rahul@workforce.demo',
    password: 'Employee@123',
    user: {
      userId: 'demo-employee-1',
      email: 'rahul@workforce.demo',
      role: 'employee',
      fullName: 'Rahul Sharma',
      employeeId: 'EMP-0001',
    },
  },
  {
    email: 'priya@workforce.demo',
    password: 'Employee@123',
    user: {
      userId: 'demo-employee-2',
      email: 'priya@workforce.demo',
      role: 'employee',
      fullName: 'Priya Nair',
      employeeId: 'EMP-0002',
    },
  },
];

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

router.post('/login', (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid credentials format' });
    return;
  }

  const { email, password } = parsed.data;
  const account = demoAccounts.find(
    (candidate) => candidate.email === email.toLowerCase().trim() && candidate.password === password
  );
  if (!account?.user) {
    res.status(401).json({ message: 'Invalid email or password' });
    return;
  }

  const payload = account.user;
  const token = signToken(payload);
  res.json({ token, user: payload });
});

router.get('/me', authenticate, (req: AuthRequest, res: Response) => {
  res.json({ user: req.user, employee: null });
});

router.post('/logout', authenticate, (_req: Request, res: Response) => {
  res.json({ message: 'Logged out successfully' });
});

export default router;
