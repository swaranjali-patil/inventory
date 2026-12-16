import { Router, Response } from 'express';
import { z } from 'zod';
import { Product } from '../models/Product.js';
import { Sale, ISaleItem } from '../models/Sale.js';
import { StockMovement } from '../models/StockMovement.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';
import { generateCode } from '../utils/idGenerator.js';

const router = Router();
router.use(authenticate);

const createSaleSchema = z.object({
  customerName: z.string().min(2, 'Customer name is required'),
  customerMobile: z.string().min(7, 'Customer mobile number is required'),
  customerNotes: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive('Quantity must be at least 1'),
      })
    )
    .min(1, 'At least one product is required'),
});

router.post('/', requireRole('employee'), async (req: AuthRequest, res: Response) => {
  const deducted: Array<{ productId: string; quantity: number }> = [];
  try {
    if (!req.user?.employeeRef || !req.user.employeeId) {
      res.status(400).json({ message: 'Employee profile not linked' });
      return;
    }

    const parsed = createSaleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid sale data' });
      return;
    }

    const { customerName, customerMobile, customerNotes, items } = parsed.data;
    const saleItems: ISaleItem[] = [];
    const movementsToCreate: Array<Record<string, unknown>> = [];
    let totalUnits = 0;
    let subtotal = 0;

    for (const item of items) {
      const updatedProduct = await Product.findOneAndUpdate(
        { _id: item.productId, availableQuantity: { $gte: item.quantity } },
        { $inc: { availableQuantity: -item.quantity } },
        { new: true }
      );

      if (!updatedProduct) {
        // Rollback previous deductions in this request
        for (const prev of deducted) {
          await Product.findByIdAndUpdate(prev.productId, {
            $inc: { availableQuantity: prev.quantity },
          });
        }
        const existing = await Product.findById(item.productId).select('name availableQuantity').lean();
        const msg = existing
          ? `Insufficient stock for ${existing.name} (Available: ${existing.availableQuantity})`
          : 'One or more selected products were not found';
        res.status(400).json({ message: msg });
        return;
      }

      deducted.push({ productId: item.productId, quantity: item.quantity });

      const lineTotal = updatedProduct.sellingPrice * item.quantity;
      totalUnits += item.quantity;
      subtotal += lineTotal;

      saleItems.push({
        productRef: updatedProduct._id,
        productId: updatedProduct.productId,
        sku: updatedProduct.sku,
        productName: updatedProduct.name,
        quantity: item.quantity,
        unitPrice: updatedProduct.sellingPrice,
        lineTotal,
      });

      const qtyAfter = updatedProduct.availableQuantity;
      const qtyBefore = qtyAfter + item.quantity;

      movementsToCreate.push({
        productRef: updatedProduct._id,
        productSku: updatedProduct.sku,
        productName: updatedProduct.name,
        movementType: 'sale_stock_out',
        quantityBefore: qtyBefore,
        quantityChanged: -item.quantity,
        quantityAfter: qtyAfter,
        employeeRef: req.user.employeeRef,
        employeeId: req.user.employeeId,
        employeeName: req.user.fullName,
      });
    }

    const saleId = generateCode('SAL');
    const sale = await Sale.create({
      saleId,
      customerName: customerName.trim(),
      customerMobile: customerMobile.trim(),
      customerNotes: customerNotes?.trim(),
      employeeRef: req.user.employeeRef,
      employeeId: req.user.employeeId,
      employeeName: req.user.fullName,
      items: saleItems,
      totalUnits,
      subtotal,
      totalAmount: subtotal,
      status: 'completed',
      saleDate: new Date(),
    });

    await StockMovement.insertMany(
      movementsToCreate.map((m) => ({ ...m, referenceNumber: saleId, notes: `Sale to ${customerName}` }))
    );

    res.status(201).json({ sale });
  } catch (err) {
    for (const prev of deducted) {
      await Product.findByIdAndUpdate(prev.productId, {
        $inc: { availableQuantity: prev.quantity },
      }).catch(() => {});
    }
    console.error('Create sale error:', err);
    res.status(500).json({ message: 'Failed to complete sale' });
  }
});

router.get('/my', requireRole('employee'), async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
    const search = String(req.query.search || '').trim();

    const filter: Record<string, unknown> = { employeeRef: req.user?.employeeRef };
    if (search) {
      filter.$or = [
        { saleId: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { customerMobile: { $regex: search, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      Sale.find(filter)
        .sort({ saleDate: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Sale.countDocuments(filter),
    ]);

    res.json({
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  } catch (err) {
    console.error('My sales error:', err);
    res.status(500).json({ message: 'Failed to load your sales' });
  }
});

router.get('/all', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const employeeId = String(req.query.employeeId || '').trim();
    const search = String(req.query.search || '').trim();

    const filter: Record<string, unknown> = {};
    if (employeeId && employeeId !== 'all') filter.employeeId = employeeId;
    if (search) {
      filter.$or = [
        { saleId: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { customerMobile: { $regex: search, $options: 'i' } },
        { employeeName: { $regex: search, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      Sale.find(filter)
        .sort({ saleDate: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Sale.countDocuments(filter),
    ]);

    res.json({
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  } catch (err) {
    console.error('All sales error:', err);
    res.status(500).json({ message: 'Failed to load sales' });
  }
});

export default router;
