import { createSalaryRecord, type SalaryRecord } from './salary';

const employees = [
  {
    _id: 'demo-employee-1',
    employeeId: 'EMP-0001',
    fullName: 'Rahul Sharma',
    mobile: '+91 98765 43210',
    email: 'rahul@workforce.demo',
    address: 'Indiranagar, Bengaluru',
    designation: 'Senior Sales Executive',
    joiningDate: '2025-01-15T00:00:00.000Z',
    status: 'active',
  },
  {
    _id: 'demo-employee-2',
    employeeId: 'EMP-0002',
    fullName: 'Priya Nair',
    mobile: '+91 98765 43211',
    email: 'priya@workforce.demo',
    address: 'Koramangala, Bengaluru',
    designation: 'Inventory & Sales Specialist',
    joiningDate: '2025-03-10T00:00:00.000Z',
    status: 'active',
  },
  {
    _id: 'demo-employee-3',
    employeeId: 'EMP-0003',
    fullName: 'Aarav Patel',
    mobile: '+91 98765 43212',
    email: 'aarav@workforce.demo',
    address: 'Jayanagar, Bengaluru',
    designation: 'Sales Associate',
    joiningDate: '2025-06-02T00:00:00.000Z',
    status: 'inactive',
  },
];

const products = [
  {
    _id: 'demo-product-1',
    productId: 'PRD-0001',
    sku: 'ELEC-001',
    barcode: '890100000001',
    name: 'Wireless Mouse',
    category: 'Electronics',
    costPrice: 450,
    sellingPrice: 799,
    availableQuantity: 42,
    minStockLevel: 10,
  },
  {
    _id: 'demo-product-2',
    productId: 'PRD-0002',
    sku: 'ELEC-002',
    barcode: '890100000002',
    name: 'Mechanical Keyboard',
    category: 'Electronics',
    costPrice: 2200,
    sellingPrice: 3499,
    availableQuantity: 18,
    minStockLevel: 8,
  },
  {
    _id: 'demo-product-3',
    productId: 'PRD-0003',
    sku: 'OFF-001',
    barcode: '890100000003',
    name: 'A5 Notebook',
    category: 'Stationery',
    costPrice: 55,
    sellingPrice: 99,
    availableQuantity: 6,
    minStockLevel: 15,
  },
  {
    _id: 'demo-product-4',
    productId: 'PRD-0004',
    sku: 'OFF-002',
    barcode: '890100000004',
    name: 'Desk Organizer',
    category: 'Office',
    costPrice: 320,
    sellingPrice: 549,
    availableQuantity: 3,
    minStockLevel: 8,
  },
  {
    _id: 'demo-product-5',
    productId: 'PRD-0005',
    sku: 'ELEC-003',
    barcode: '890100000005',
    name: 'USB-C Hub',
    category: 'Electronics',
    costPrice: 950,
    sellingPrice: 1599,
    availableQuantity: 27,
    minStockLevel: 8,
  },
];

const sales = [
  {
    _id: 'demo-sale-1',
    saleId: 'SALE-20261216-001',
    customerName: 'Ananya Rao',
    customerMobile: '+91 99887 76655',
    employeeId: 'EMP-0001',
    employeeName: 'Rahul Sharma',
    totalUnits: 2,
    totalAmount: 2398,
    saleDate: '2026-12-16T08:30:00.000Z',
  },
  {
    _id: 'demo-sale-2',
    saleId: 'SALE-20261216-002',
    customerName: 'Rohan Iyer',
    customerMobile: '+91 99887 76656',
    employeeId: 'EMP-0002',
    employeeName: 'Priya Nair',
    totalUnits: 1,
    totalAmount: 3499,
    saleDate: '2026-12-16T07:45:00.000Z',
  },
  {
    _id: 'demo-sale-3',
    saleId: 'SALE-20261215-008',
    customerName: 'Meera Shah',
    customerMobile: '+91 99887 76657',
    employeeId: 'EMP-0001',
    employeeName: 'Rahul Sharma',
    totalUnits: 3,
    totalAmount: 2197,
    saleDate: '2026-12-15T11:10:00.000Z',
  },
];

const attendance = [
  {
    _id: 'demo-attendance-1',
    employeeId: 'EMP-0001',
    dateKey: '2026-12-16',
    status: 'punched_in',
    employeeRef: { fullName: 'Rahul Sharma', designation: 'Senior Sales Executive' },
    punchIn: {
      timestamp: '2026-12-16T03:30:00.000Z',
      distanceMeters: 24,
      photoUrl: '',
    },
  },
  {
    _id: 'demo-attendance-2',
    employeeId: 'EMP-0002',
    dateKey: '2026-12-16',
    status: 'punched_out',
    totalMinutes: 480,
    employeeRef: { fullName: 'Priya Nair', designation: 'Inventory & Sales Specialist' },
    punchIn: {
      timestamp: '2026-12-16T03:00:00.000Z',
      distanceMeters: 31,
      photoUrl: '',
    },
    punchOut: {
      timestamp: '2026-12-16T11:00:00.000Z',
      distanceMeters: 28,
      photoUrl: '',
    },
  },
];

const movements = [
  {
    _id: 'demo-movement-1',
    productSku: 'ELEC-001',
    productName: 'Wireless Mouse',
    movementType: 'manual_stock_in',
    quantityBefore: 34,
    quantityChanged: 8,
    quantityAfter: 42,
    employeeId: 'EMP-0001',
    employeeName: 'Rahul Sharma',
    referenceNumber: 'PO-2041',
    createdAt: '2026-12-16T06:30:00.000Z',
  },
  {
    _id: 'demo-movement-2',
    productSku: 'ELEC-002',
    productName: 'Mechanical Keyboard',
    movementType: 'sale_stock_out',
    quantityBefore: 19,
    quantityChanged: -1,
    quantityAfter: 18,
    employeeId: 'EMP-0002',
    employeeName: 'Priya Nair',
    referenceNumber: 'SALE-20261216-002',
    createdAt: '2026-12-16T07:45:00.000Z',
  },
  {
    _id: 'demo-movement-3',
    productSku: 'OFF-001',
    productName: 'A5 Notebook',
    movementType: 'excel_stock_in',
    quantityBefore: 0,
    quantityChanged: 6,
    quantityAfter: 6,
    employeeId: 'EMP-0001',
    employeeName: 'Rahul Sharma',
    referenceNumber: 'IMP-20261215-003',
    createdAt: '2026-12-15T09:15:00.000Z',
  },
  {
    _id: 'demo-movement-4',
    productSku: 'ELEC-001',
    productName: 'Wireless Mouse',
    movementType: 'sale_stock_out',
    quantityBefore: 44,
    quantityChanged: -2,
    quantityAfter: 42,
    employeeId: 'EMP-0001',
    employeeName: 'Rahul Sharma',
    referenceNumber: 'SALE-20261216-001',
    createdAt: '2026-12-16T08:30:00.000Z',
  },
];

const settings = {
  locationName: 'Main Office',
  locationAddress: 'MG Road, Bengaluru',
  latitude: 12.9716,
  longitude: 77.5946,
  allowedRadiusMeters: 100,
  geofencingEnabled: true,
};

const importJobs = [
  {
    _id: 'demo-import-1',
    jobId: 'IMP-20261215-003',
    fileName: 'weekly-stock-update.xlsx',
    employeeName: 'Rahul Sharma',
    status: 'completed',
    totalRows: 12,
    successCount: 11,
    failedCount: 1,
    createdAt: '2026-12-15T09:15:00.000Z',
  },
];

const adminDashboard = {
  kpis: {
    totalEmployees: 3,
    activeEmployees: 2,
    presentToday: 2,
    absentToday: 0,
    totalProducts: products.length,
    totalAvailableStock: products.reduce((sum, product) => sum + product.availableQuantity, 0),
    totalSalesToday: 2,
    todayRevenue: 5897,
    totalRevenue: 284750,
    lowStockCount: products.filter((product) => product.availableQuantity <= product.minStockLevel)
      .length,
  },
  salesTrend: [
    { date: 'Dec 10', revenue: 4350, sales: 3, units: 7 },
    { date: 'Dec 11', revenue: 6200, sales: 4, units: 9 },
    { date: 'Dec 12', revenue: 3750, sales: 2, units: 5 },
    { date: 'Dec 13', revenue: 8100, sales: 5, units: 12 },
    { date: 'Dec 14', revenue: 5100, sales: 3, units: 8 },
    { date: 'Dec 15', revenue: 7225, sales: 4, units: 11 },
    { date: 'Dec 16', revenue: 5897, sales: 2, units: 3 },
  ],
  lowStockProducts: products
    .filter((product) => product.availableQuantity <= product.minStockLevel)
    .map(({ _id, sku, name, availableQuantity, minStockLevel }) => ({
      _id,
      sku,
      name,
      availableQuantity,
      minStockLevel,
    })),
  recentSales: sales.slice(0, 3),
  recentAttendance: attendance,
  topProducts: [
    { _id: 'ELEC-001', productName: 'Wireless Mouse', unitsSold: 48, revenue: 38352 },
    { _id: 'ELEC-002', productName: 'Mechanical Keyboard', unitsSold: 26, revenue: 90974 },
    { _id: 'ELEC-003', productName: 'USB-C Hub', unitsSold: 19, revenue: 30381 },
  ],
  employeePerformance: [
    {
      _id: 'demo-employee-1',
      employeeId: 'EMP-0001',
      employeeName: 'Rahul Sharma',
      totalSales: 42,
      totalUnits: 86,
      totalRevenue: 142300,
    },
    {
      _id: 'demo-employee-2',
      employeeId: 'EMP-0002',
      employeeName: 'Priya Nair',
      totalSales: 38,
      totalUnits: 72,
      totalRevenue: 118450,
    },
  ],
};

const employeeDashboard = {
  kpis: {
    todaySalesCount: 1,
    todayUnitsSold: 2,
    todayRevenue: 2398,
    totalSalesCount: 42,
    totalUnitsSold: 86,
    totalRevenue: 142300,
    stockActivitiesCount: 14,
    attendanceStatus: 'punched_in',
  },
  todayAttendance: attendance[0],
  productWiseSold: [
    { _id: 'ELEC-001', productName: 'Wireless Mouse', quantitySold: 48, revenue: 38352 },
    { _id: 'ELEC-003', productName: 'A5 Notebook', quantitySold: 38, revenue: 3762 },
  ],
  recentSales: sales.filter((sale) => sale.employeeId === 'EMP-0001'),
  stockActivities: movements.filter((movement) => movement.employeeId === 'EMP-0001'),
};

function getCurrentEmployeeId(): string {
  try {
    const savedUser = localStorage.getItem('wf_demo_user');
    const user: unknown = savedUser ? JSON.parse(savedUser) : null;
    if (
      user &&
      typeof user === 'object' &&
      'employeeId' in user &&
      typeof user.employeeId === 'string'
    ) {
      return user.employeeId;
    }
  } catch {
    return 'EMP-0001';
  }
  return 'EMP-0001';
}

const performanceReport = [
  {
    _id: 'demo-employee-1',
    employeeId: 'EMP-0001',
    fullName: 'Rahul Sharma',
    designation: 'Senior Sales Executive',
    status: 'active',
    presentDays: 22,
    absentDays: 1,
    attendancePercentage: 95.7,
    totalSales: 42,
    totalProductsSold: 86,
    totalRevenue: 142300,
    customersServed: 39,
  },
  {
    _id: 'demo-employee-2',
    employeeId: 'EMP-0002',
    fullName: 'Priya Nair',
    designation: 'Inventory & Sales Specialist',
    status: 'active',
    presentDays: 21,
    absentDays: 2,
    attendancePercentage: 91.3,
    totalSales: 38,
    totalProductsSold: 72,
    totalRevenue: 118450,
    customersServed: 35,
  },
];

const salaryRecords: SalaryRecord[] = [
  createSalaryRecord(
    'EMP-0001',
    'Rahul Sharma',
    '2026-12',
    { fullDays: 26, halfDays: 0, absentDays: 0 }
  ),
  createSalaryRecord(
    'EMP-0002',
    'Priya Nair',
    '2026-12',
    { fullDays: 24, halfDays: 2, absentDays: 0 }
  ),
  createSalaryRecord(
    'EMP-0003',
    'Aarav Patel',
    '2026-12',
    { fullDays: 25, halfDays: 0, absentDays: 1 }
  ),
];

function filterSearch<T>(items: T[], query: string, fields: Array<keyof T>): T[] {
  const search = query.trim().toLowerCase();
  if (!search) return items;
  return items.filter((item) =>
    fields.some((field) => String(item[field] ?? '').toLowerCase().includes(search))
  );
}

export function getDemoResponse(endpoint: string): unknown {
  const url = new URL(endpoint, 'https://demo.local');
  const params = url.searchParams;
  const search = params.get('search') || '';
  const employeeId = getCurrentEmployeeId();
  const employeeAttendance = attendance.find((record) => record.employeeId === employeeId) || attendance[0];

  if (url.pathname === '/dashboard/admin') return adminDashboard;
  if (url.pathname === '/dashboard/employee') {
    if (employeeId === 'EMP-0002') {
      return {
        ...employeeDashboard,
        kpis: {
          ...employeeDashboard.kpis,
          todayRevenue: 3499,
          totalSalesCount: 38,
          totalUnitsSold: 72,
          totalRevenue: 118450,
          attendanceStatus: 'punched_out',
        },
        todayAttendance: employeeAttendance,
        productWiseSold: [
          { _id: 'ELEC-002', productName: 'Mechanical Keyboard', quantitySold: 26, revenue: 90974 },
          { _id: 'ELEC-005', productName: 'USB-C Hub', quantitySold: 19, revenue: 30381 },
        ],
        recentSales: sales.filter((sale) => sale.employeeId === employeeId),
        stockActivities: movements.filter((movement) => movement.employeeId === employeeId),
      };
    }
    return { ...employeeDashboard, todayAttendance: employeeAttendance };
  }
  if (url.pathname === '/dashboard/performance') return { report: performanceReport };
  if (url.pathname === '/employees') {
    const filtered = filterSearch(employees, search, ['employeeId', 'fullName', 'email', 'designation']);
    const status = params.get('status');
    const byStatus = status ? filtered.filter((employee) => employee.status === status) : filtered;
    const page = Number(params.get('page') || 1);
    const limit = Number(params.get('limit') || 15);
    return {
      items: byStatus.slice((page - 1) * limit, page * limit),
      pagination: { totalPages: Math.max(1, Math.ceil(byStatus.length / limit)) },
    };
  }
  if (url.pathname === '/attendance/settings') return { settings };
  if (url.pathname === '/attendance/today') return { today: employeeAttendance };
  if (url.pathname === '/attendance/history') {
    return { items: attendance.filter((record) => record.employeeId === employeeId) };
  }
  if (url.pathname === '/attendance/all') {
    const dateKey = params.get('dateKey');
    return { items: dateKey ? attendance.filter((record) => record.dateKey === dateKey) : attendance };
  }
  if (url.pathname === '/products/categories') {
    return { categories: [...new Set(products.map((product) => product.category))] };
  }
  if (url.pathname === '/products') {
    let filtered = filterSearch(products, search, ['name', 'sku', 'barcode', 'category']);
    const category = params.get('category');
    if (category) filtered = filtered.filter((product) => product.category === category);
    if (params.get('lowStock') === 'true') {
      filtered = filtered.filter((product) => product.availableQuantity <= product.minStockLevel);
    }
    const page = Number(params.get('page') || 1);
    const limit = Number(params.get('limit') || 20);
    return {
      items: filtered.slice((page - 1) * limit, page * limit),
      pagination: { totalPages: Math.max(1, Math.ceil(filtered.length / limit)), total: filtered.length },
    };
  }
  if (url.pathname === '/products/movements') {
    let filtered = filterSearch(movements, search, ['productSku', 'productName', 'referenceNumber']);
    const movementType = params.get('movementType');
    if (movementType) filtered = filtered.filter((item) => item.movementType === movementType);
    return { items: filtered };
  }
  if (url.pathname === '/sales/my') {
    const mine = sales.filter((sale) => sale.employeeId === employeeId);
    return {
      items: filterSearch(mine, search, ['saleId', 'customerName', 'customerMobile']),
    };
  }
  if (url.pathname === '/sales/all') {
    return {
      items: filterSearch(sales, search, ['saleId', 'customerName', 'customerMobile', 'employeeName']),
    };
  }
  if (url.pathname === '/import/jobs') return { jobs: importJobs };
  if (url.pathname === '/salary' || url.pathname === '/salary/generate') {
    const month = params.get('month') || '2026-12';
    const items = salaryRecords
      .filter((record) => record.month === month)
      .map((record) => ({ ...record }));
    return { items, month };
  }
  throw new Error(`No sample data is available for ${url.pathname}.`);
}
