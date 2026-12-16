import { Router, Response } from 'express';
import { Employee } from '../models/Employee.js';
import { Attendance } from '../models/Attendance.js';
import { Product } from '../models/Product.js';
import { Sale } from '../models/Sale.js';
import { StockMovement } from '../models/StockMovement.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

function getStartOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

router.get('/admin', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    const todayKey = new Date().toISOString().slice(0, 10);
    const startOfToday = getStartOfToday();
    const range = String(req.query.range || '7d'); // 7d | 30d | 90d
    const daysBack = range === '90d' ? 90 : range === '30d' ? 30 : 7;
    const rangeStart = new Date();
    rangeStart.setDate(rangeStart.getDate() - daysBack);
    rangeStart.setHours(0, 0, 0, 0);

    const [
      totalEmployees,
      activeEmployees,
      presentTodayIds,
      totalProducts,
      stockAgg,
      lowStockProducts,
      todaySalesAgg,
      totalRevenueAgg,
      salesTrend,
      recentSales,
      recentAttendance,
      topProducts,
      employeePerformance,
    ] = await Promise.all([
      Employee.countDocuments(),
      Employee.countDocuments({ status: 'active' }),
      Attendance.distinct('employeeRef', { dateKey: todayKey }),
      Product.countDocuments(),
      Product.aggregate([{ $group: { _id: null, totalStock: { $sum: '$availableQuantity' } } }]),
      Product.find({ $expr: { $lte: ['$availableQuantity', '$minStockLevel'] } })
        .sort({ availableQuantity: 1 })
        .limit(8)
        .lean(),
      Sale.aggregate([
        { $match: { status: 'completed', saleDate: { $gte: startOfToday } } },
        { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$totalAmount' }, units: { $sum: '$totalUnits' } } },
      ]),
      Sale.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' }, totalSales: { $sum: 1 } } },
      ]),
      Sale.aggregate([
        { $match: { status: 'completed', saleDate: { $gte: rangeStart } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$saleDate' } },
            salesCount: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
            units: { $sum: '$totalUnits' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Sale.find({ status: 'completed' }).sort({ saleDate: -1 }).limit(6).lean(),
      Attendance.find()
        .populate('employeeRef', 'fullName designation')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Sale.aggregate([
        { $match: { status: 'completed' } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.sku',
            productName: { $first: '$items.productName' },
            unitsSold: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.lineTotal' },
          },
        },
        { $sort: { unitsSold: -1 } },
        { $limit: 5 },
      ]),
      Sale.aggregate([
        { $match: { status: 'completed' } },
        {
          $group: {
            _id: '$employeeRef',
            employeeId: { $first: '$employeeId' },
            employeeName: { $first: '$employeeName' },
            totalSales: { $sum: 1 },
            totalUnits: { $sum: '$totalUnits' },
            totalRevenue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { totalRevenue: -1 } },
        { $limit: 10 },
      ]),
    ]);

    const presentToday = presentTodayIds.length;
    const absentToday = Math.max(0, activeEmployees - presentToday);

    res.json({
      kpis: {
        totalEmployees,
        activeEmployees,
        presentToday,
        absentToday,
        totalProducts,
        totalAvailableStock: stockAgg[0]?.totalStock || 0,
        totalSalesToday: todaySalesAgg[0]?.count || 0,
        todayRevenue: todaySalesAgg[0]?.revenue || 0,
        totalRevenue: totalRevenueAgg[0]?.totalRevenue || 0,
        lowStockCount: lowStockProducts.length,
      },
      salesTrend: salesTrend.map((d) => ({
        date: d._id,
        revenue: d.revenue,
        sales: d.salesCount,
        units: d.units,
      })),
      lowStockProducts,
      recentSales,
      recentAttendance,
      topProducts,
      employeePerformance,
    });
  } catch (err) {
    console.error('Admin dashboard error:', err);
    res.status(500).json({ message: 'Failed to load admin dashboard' });
  }
});

router.get('/employee', requireRole('employee'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user?.employeeRef) {
      res.status(400).json({ message: 'Employee profile not linked' });
      return;
    }

    const empRef = req.user.employeeRef;
    const todayKey = new Date().toISOString().slice(0, 10);
    const startOfToday = getStartOfToday();

    const [
      todaySalesAgg,
      allSalesAgg,
      productWiseSold,
      recentSales,
      todayAttendance,
      attendanceHistory,
      stockActivities,
    ] = await Promise.all([
      Sale.aggregate([
        { $match: { employeeRef: empRef, status: 'completed', saleDate: { $gte: startOfToday } } },
        { $group: { _id: null, count: { $sum: 1 }, units: { $sum: '$totalUnits' }, revenue: { $sum: '$totalAmount' } } },
      ]),
      Sale.aggregate([
        { $match: { employeeRef: empRef, status: 'completed' } },
        { $group: { _id: null, count: { $sum: 1 }, units: { $sum: '$totalUnits' }, revenue: { $sum: '$totalAmount' } } },
      ]),
      Sale.aggregate([
        { $match: { employeeRef: empRef, status: 'completed' } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.sku',
            productName: { $first: '$items.productName' },
            quantitySold: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.lineTotal' },
          },
        },
        { $sort: { quantitySold: -1 } },
        { $limit: 10 },
      ]),
      Sale.find({ employeeRef: empRef, status: 'completed' }).sort({ saleDate: -1 }).limit(6).lean(),
      Attendance.findOne({ employeeRef: empRef, dateKey: todayKey }).sort({ createdAt: -1 }).lean(),
      Attendance.find({ employeeRef: empRef }).sort({ dateKey: -1 }).limit(7).lean(),
      StockMovement.find({ employeeRef: empRef }).sort({ createdAt: -1 }).limit(8).lean(),
    ]);

    res.json({
      kpis: {
        todaySalesCount: todaySalesAgg[0]?.count || 0,
        todayUnitsSold: todaySalesAgg[0]?.units || 0,
        todayRevenue: todaySalesAgg[0]?.revenue || 0,
        totalSalesCount: allSalesAgg[0]?.count || 0,
        totalUnitsSold: allSalesAgg[0]?.units || 0,
        totalRevenue: allSalesAgg[0]?.revenue || 0,
        stockActivitiesCount: stockActivities.length,
        attendanceStatus: todayAttendance?.status || 'not_punched_in',
      },
      todayAttendance,
      productWiseSold,
      recentSales,
      attendanceHistory,
      stockActivities,
    });
  } catch (err) {
    console.error('Employee dashboard error:', err);
    res.status(500).json({ message: 'Failed to load employee dashboard' });
  }
});

router.get('/performance', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    const from = req.query.from ? new Date(String(req.query.from)) : new Date(Date.now() - 30 * 86400000);
    const to = req.query.to ? new Date(String(req.query.to)) : new Date();
    to.setHours(23, 59, 59, 999);

    const employees = await Employee.find().sort({ fullName: 1 }).lean();
    const totalDays = Math.max(1, Math.ceil((to.getTime() - from.getTime()) / 86400000));

    const [salesByEmp, attendanceByEmp] = await Promise.all([
      Sale.aggregate([
        { $match: { status: 'completed', saleDate: { $gte: from, $lte: to } } },
        {
          $group: {
            _id: '$employeeRef',
            totalSales: { $sum: 1 },
            totalProductsSold: { $sum: '$totalUnits' },
            totalRevenue: { $sum: '$totalAmount' },
            customersServed: { $addToSet: '$customerMobile' },
          },
        },
      ]),
      Attendance.aggregate([
        { $match: { createdAt: { $gte: from, $lte: to } } },
        {
          $group: {
            _id: '$employeeRef',
            presentDays: { $addToSet: '$dateKey' },
          },
        },
      ]),
    ]);

    const salesMap = new Map(salesByEmp.map((s) => [String(s._id), s]));
    const attMap = new Map(attendanceByEmp.map((a) => [String(a._id), a.presentDays.length]));

    const report = employees.map((emp) => {
      const idStr = emp._id.toString();
      const s = salesMap.get(idStr);
      const presentDays = attMap.get(idStr) || 0;
      const absentDays = Math.max(0, totalDays - presentDays);
      const attendancePercentage = Math.min(100, Math.round((presentDays / totalDays) * 100));

      return {
        _id: emp._id,
        employeeId: emp.employeeId,
        fullName: emp.fullName,
        designation: emp.designation,
        status: emp.status,
        presentDays,
        absentDays,
        attendancePercentage,
        totalSales: s?.totalSales || 0,
        totalProductsSold: s?.totalProductsSold || 0,
        totalRevenue: s?.totalRevenue || 0,
        customersServed: s?.customersServed?.length || 0,
      };
    });

    res.json({ report, period: { from, to, totalDays } });
  } catch (err) {
    console.error('Performance report error:', err);
    res.status(500).json({ message: 'Failed to load performance report' });
  }
});

export default router;
