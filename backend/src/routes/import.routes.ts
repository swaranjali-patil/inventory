import { Router, Response } from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { Product } from '../models/Product.js';
import { StockMovement } from '../models/StockMovement.js';
import { ImportJob } from '../models/ImportJob.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { generateCode } from '../utils/idGenerator.js';

const router = Router();
router.use(authenticate);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: (Number(process.env.MAX_UPLOAD_SIZE_MB) || 10) * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
    ];
    if (allowed.includes(file.mimetype) || /\.(xlsx|xls)$/i.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Only .xlsx and .xls Excel files are supported'));
    }
  },
});

router.get('/template', (_req: AuthRequest, res: Response) => {
  const sampleRows = [
    {
      SKU: 'SKU-1001',
      'Product Name': 'Wireless Barcode Scanner',
      Category: 'Hardware',
      Quantity: 25,
      'Cost Price': 1450,
    },
    {
      SKU: 'SKU-1002',
      'Product Name': 'Thermal Receipt Printer',
      Category: 'Hardware',
      Quantity: 10,
      'Cost Price': 3200,
    },
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  XLSX.utils.book_append_sheet(wb, ws, 'StockInTemplate');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader('Content-Disposition', 'attachment; filename="stock-in-template.xlsx"');
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.send(buf);
});

interface ParsedRow {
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

router.post('/preview', upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ message: 'Please upload an Excel (.xlsx or .xls) file' });
      return;
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const firstSheet = workbook.SheetNames[0];
    if (!firstSheet) {
      res.status(400).json({ message: 'The uploaded Excel file has no sheets' });
      return;
    }

    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[firstSheet], {
      defval: '',
    });

    if (rawRows.length === 0) {
      res.status(400).json({ message: 'The uploaded Excel sheet is empty' });
      return;
    }

    const skusInFile = rawRows
      .map((r) => String(r['SKU'] ?? r['sku'] ?? '').trim().toUpperCase())
      .filter(Boolean);

    const existingProducts = await Product.find({ sku: { $in: skusInFile } })
      .select('sku name category availableQuantity costPrice')
      .lean();
    const existingMap = new Map(existingProducts.map((p) => [p.sku, p]));

    const seenSkus = new Set<string>();
    const previewRows: ParsedRow[] = [];

    rawRows.forEach((raw, idx) => {
      const rowNumber = idx + 2; // 1-indexed + header row
      const sku = String(raw['SKU'] ?? raw['sku'] ?? '').trim().toUpperCase();
      const productName = String(raw['Product Name'] ?? raw['productName'] ?? raw['Name'] ?? '').trim();
      const category = String(raw['Category'] ?? raw['category'] ?? 'General').trim() || 'General';
      const qtyRaw = raw['Quantity'] ?? raw['quantity'];
      const quantity = Number(qtyRaw);
      const costRaw = raw['Cost Price'] ?? raw['costPrice'] ?? 0;
      const costPrice = Number(costRaw) || 0;

      const existing = sku ? existingMap.get(sku) : undefined;
      let error: string | undefined;

      if (!sku) {
        error = 'Missing SKU';
      } else if (seenSkus.has(sku)) {
        error = 'Duplicate SKU in file';
      } else if (!existing && !productName) {
        error = 'Missing Product Name for new SKU';
      } else if (qtyRaw === '' || Number.isNaN(quantity) || !Number.isInteger(quantity) || quantity <= 0) {
        error = 'Quantity must be a positive whole number';
      } else if (costPrice < 0) {
        error = 'Cost Price cannot be negative';
      }

      if (sku) seenSkus.add(sku);

      previewRows.push({
        rowNumber,
        sku,
        productName: productName || existing?.name || '',
        category: category || existing?.category || 'General',
        quantity: Number.isNaN(quantity) ? 0 : quantity,
        costPrice: costPrice || existing?.costPrice || 0,
        isExisting: Boolean(existing),
        currentStock: existing?.availableQuantity ?? 0,
        valid: !error,
        error,
      });
    });

    const validCount = previewRows.filter((r) => r.valid).length;
    const invalidCount = previewRows.length - validCount;

    res.json({
      fileName: req.file.originalname,
      totalRows: previewRows.length,
      validCount,
      invalidCount,
      rows: previewRows,
    });
  } catch (err) {
    console.error('Excel preview error:', err);
    res.status(500).json({ message: 'Failed to parse Excel file' });
  }
});

router.post('/confirm', async (req: AuthRequest, res: Response) => {
  try {
    const { fileName, rows } = req.body as { fileName: string; rows: ParsedRow[] };
    if (!Array.isArray(rows) || rows.length === 0) {
      res.status(400).json({ message: 'No rows provided for import' });
      return;
    }

    const validRows = rows.filter((r) => r.valid && r.sku && r.quantity > 0);
    const invalidRows = rows.filter((r) => !r.valid);

    const job = await ImportJob.create({
      jobId: generateCode('IMP'),
      fileName: fileName || 'bulk-stock-in.xlsx',
      employeeRef: req.user?.employeeRef,
      employeeId: req.user?.employeeId || 'ADMIN',
      employeeName: req.user?.fullName || 'Admin',
      status: 'processing',
      totalRows: rows.length,
      processedRows: 0,
      successCount: 0,
      failedCount: invalidRows.length,
      rowErrors: invalidRows.map((r) => ({
        row: r.rowNumber,
        sku: r.sku || 'N/A',
        reason: r.error || 'Validation failed',
      })),
    });

    const BATCH_SIZE = 500;
    let successCount = 0;

    for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
      const batch = validRows.slice(i, i + BATCH_SIZE);
      const skus = batch.map((b) => b.sku.toUpperCase());
      const existingProducts = await Product.find({ sku: { $in: skus } }).lean();
      const existingMap = new Map(existingProducts.map((p) => [p.sku, p]));

      const bulkOps: Parameters<typeof Product.bulkWrite>[0] = [];

      for (const item of batch) {
        const skuUpper = item.sku.toUpperCase();
        const existing = existingMap.get(skuUpper);

        if (existing) {
          bulkOps.push({
            updateOne: {
              filter: { _id: existing._id },
              update: {
                $inc: { availableQuantity: item.quantity },
              },
            },
          });
        } else {
          bulkOps.push({
            insertOne: {
              document: {
                productId: generateCode('PRD'),
                sku: skuUpper,
                name: item.productName,
                normalizedName: item.productName.toLowerCase().trim(),
                category: item.category || 'General',
                description: '',
                costPrice: item.costPrice || 0,
                sellingPrice: item.costPrice ? Math.round(item.costPrice * 1.25) : 0,
                availableQuantity: item.quantity,
                minStockLevel: 10,
              },
            },
          });
        }
      }

      if (bulkOps.length > 0) {
        await Product.bulkWrite(bulkOps);
      }

      const updatedProducts = await Product.find({ sku: { $in: skus } }).lean();
      const updatedMap = new Map(updatedProducts.map((p) => [p.sku, p]));

      const movements = batch
        .map((item) => {
          const prod = updatedMap.get(item.sku.toUpperCase());
          if (!prod) return null;
          const prev = existingMap.get(item.sku.toUpperCase())?.availableQuantity ?? 0;
          return {
            productRef: prod._id,
            productSku: prod.sku,
            productName: prod.name,
            movementType: 'excel_stock_in' as const,
            quantityBefore: prev,
            quantityChanged: item.quantity,
            quantityAfter: prev + item.quantity,
            employeeRef: req.user?.employeeRef,
            employeeId: req.user?.employeeId || 'ADMIN',
            employeeName: req.user?.fullName || 'Admin',
            referenceNumber: job.jobId,
            notes: `Excel bulk import (${job.fileName})`,
          };
        })
        .filter((m): m is NonNullable<typeof m> => m !== null);

      if (movements.length > 0) {
        await StockMovement.insertMany(movements);
      }

      successCount += batch.length;
    }

    job.status = 'completed';
    job.processedRows = rows.length;
    job.successCount = successCount;
    await job.save();

    res.status(201).json({ job });
  } catch (err) {
    console.error('Excel confirm error:', err);
    res.status(500).json({ message: 'Failed to process Excel import' });
  }
});

router.get('/jobs', async (req: AuthRequest, res: Response) => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.user?.role === 'employee') {
      filter.employeeRef = req.user.employeeRef;
    }
    const jobs = await ImportJob.find(filter).sort({ createdAt: -1 }).limit(20).lean();
    res.json({ jobs });
  } catch (err) {
    console.error('Import jobs error:', err);
    res.status(500).json({ message: 'Failed to load import history' });
  }
});

export default router;
