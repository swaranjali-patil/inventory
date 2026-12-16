import bcrypt from 'bcryptjs';
import { User } from './models/User.js';
import { Employee } from './models/Employee.js';
import { AttendanceSettings } from './models/AttendanceSettings.js';

export async function seedDemoData(): Promise<void> {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    return;
  }

  console.log('[SEED] Seeding demo database...');

  const adminPass = await bcrypt.hash('Admin@123', 10);
  const empPass = await bcrypt.hash('Employee@123', 10);

  await User.create({
    email: 'admin@workforce.demo',
    passwordHash: adminPass,
    role: 'admin',
    fullName: 'Vikram Mehta (Admin)',
    isActive: true,
  });

  const rahulUser = await User.create({
    email: 'rahul@workforce.demo',
    passwordHash: empPass,
    role: 'employee',
    fullName: 'Rahul Sharma',
    isActive: true,
  });

  const rahulEmp = await Employee.create({
    employeeId: 'EMP-0001',
    fullName: 'Rahul Sharma',
    mobile: '+91 98765 43210',
    email: 'rahul@workforce.demo',
    address: 'Indiranagar, Bengaluru',
    designation: 'Senior Sales Executive',
    joiningDate: new Date('2025-01-15'),
    status: 'active',
    userRef: rahulUser._id,
  });
  rahulUser.employeeRef = rahulEmp._id;
  await rahulUser.save();

  const priyaUser = await User.create({
    email: 'priya@workforce.demo',
    passwordHash: empPass,
    role: 'employee',
    fullName: 'Priya Nair',
    isActive: true,
  });

  const priyaEmp = await Employee.create({
    employeeId: 'EMP-0002',
    fullName: 'Priya Nair',
    mobile: '+91 98765 43211',
    email: 'priya@workforce.demo',
    address: 'Koramangala, Bengaluru',
    designation: 'Inventory & Sales Specialist',
    joiningDate: new Date('2025-03-10'),
    status: 'active',
    userRef: priyaUser._id,
  });
  priyaUser.employeeRef = priyaEmp._id;
  await priyaUser.save();

  await AttendanceSettings.create({
    locationName: 'Main Office',
    locationAddress: 'Corporate HQ, MG Road, Bengaluru',
    latitude: 12.9716,
    longitude: 77.5946,
    allowedRadiusMeters: 100,
    geofencingEnabled: true,
  });

  console.log('[SEED] Demo data seeded successfully.');
}
