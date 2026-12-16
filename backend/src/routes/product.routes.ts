import { Router, Response } from 'express';
import { z } from 'zod';
import { Product } from '../models/Product.js';
import { StockMovement } from '../models/StockMovement.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';
import { generateCode } from '../utils/idGenerator.js';

const router = Router();
router.use(authenticate);

router.get('/categories', async (_req: AuthRequest, res: Response) => {
  try {
    const categories = await Product.distinct('category');
    res.json({ categories: categories.sort() });
  } catch (err) {
    console.error('Categories error:', err);
    res.status(500).json({ message: 'Failed to load categories' });
  }
});

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim();
    const lowStockOnly = req.query.lowStock === 'true';
    const sortBy = String(req.query.sortBy || 'updatedAt');
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

    const filter: Record<string, unknown> = {};
    if (category && category !== 'all') {
      filter.category = category;
    }
    if (lowStockOnly) {
      filter.$expr = { $lte: ['$availableQuantity', '$minStockLevel'] };
    }
    if (search) {
      const normalized = search.toLowerCase();
      filter.$or = [
        { normalizedName: { $regex: normalized, $options: 'i' } },
        { sku: { $regex: search.toUpperCase(), $options: 'i' } },
        { barcode: { $regex: search, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort({ [sortBy]: sortOrder })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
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
    console.error('List products error:', err);
    res.status(500).json({ message: 'Failed to search products' });
  }
});

const createProductSchema = z.object({
  sku: z.string().min(2, 'SKU is required'),
  barcode: z.string().optional(),
  name: z.string().min(2, 'Product name is required'),
  category: z.string().min(1).default('General'),
  description: z.string().optional().default(''),
  costPrice: z.number().min(0),
  sellingPrice: z.number().min(0),
  availableQuantity: z.number().min(0).default(0),
  minStockLevel: z.number().min(0).default(10),
});

router.post('/', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    const parsed = createProductSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Validation failed' });
      return;
    }

    const data = parsed.data;
    const skuUpper = data.sku.toUpperCase().trim();
    const existing = await Product.findOne({ sku: skuUpper }).lean();
    if (existing) {
      res.status(409).json({ message: `Product with SKU ${skuUpper} already exists` });
      return;
    }

    const product = await Product.create({
      productId: generateCode('PRD'),
      sku: skuUpper,
      barcode: data.barcode?.trim() || undefined,
      name: data.name.trim(),
      normalizedName: data.name.toLowerCase().trim(),
      category: data.category.trim(),
      description: data.description.trim(),
      costPrice: data.costPrice,
      sellingPrice: data.sellingPrice,
      availableQuantity: data.availableQuantity,
      minStockLevel: data.minStockLevel,
    });

    if (data.availableQuantity > 0) {
      await StockMovement.create({
        productRef: product._id,
        productSku: product.sku,
        productName: product.name,
        movementType: 'manual_stock_in',
        quantityBefore: 0,
        quantityChanged: data.availableQuantity,
        quantityAfter: data.availableQuantity,
        employeeRef: req.user?.employeeRef,
        employeeId: req.user?.employeeId || 'ADMIN',
        employeeName: req.user?.fullName || 'Admin',
        referenceNumber: 'INITIAL-STOCK',
        notes: 'Initial stock on product creation',
      });
    }

    res.status(201).json({ product });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(500).json({ message: 'Failed to create product' });
  }
});

const updateProductSchema = createProductSchema.partial().omit({ availableQuantity: true });

router.put('/:id', requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    const parsed = updateProductSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Validation failed' });
      return;
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404).json({ message: 'Product not found' });
      return;
    }

    const data = parsed.data;
    if (data.name !== undefined) {
      product.name = data.name.trim();
      product.normalizedName = data.name.toLowerCase().trim();
    }
    if (data.sku !== undefined) product.sku = data.sku.toUpperCase().trim();
    if (data.barcode !== undefined) product.barcode = data.barcode.trim() || undefined;
    if (data.category !== undefined) product.category = data.category.trim();
    if (data.description !== undefined) product.description = data.description.trim();
    if (data.costPrice !== undefined) product.costPrice = data.costPrice;
    if (data.sellingPrice !== undefined) product.sellingPrice = data.sellingPrice;
    if (data.minStockLevel !== undefined) product.minStockLevel = data.minStockLevel;

    await product.save();
    res.json({ product });
  } catch (err) {
    console.error('Update product error:', err);
    res.status(500).json({ message: 'Failed to update product' });
  }
});

const manualStockInSchema = z.object({
  productId: z.string().min(1, 'Product is required'),
  quantityToAdd: z.number().int().positive('Quantity to add must be greater than 0'),
  costPrice: z.number().min(0).optional(),
  referenceNumber: z.string().optional(),
  notes: z.string().optional(),
});

router.post('/stock-in', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = manualStockInSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid stock-in payload' });
      return;
    }

    const { productId, quantityToAdd, costPrice, referenceNumber, notes } = parsed.data;
    const product = await Product.findById(productId);
    if (!product) {
      res.status(404).json({ message: 'Product not found' });
      return;
    }

    const quantityBefore = product.availableQuantity;
    const quantityAfter = quantityBefore + quantityToAdd;

    product.availableQuantity = quantityAfter;
    if (costPrice !== undefined && req.user?.role === 'admin') {
      product.costPrice = costPrice;
    }
    await product.save();

    const movement = await StockMovement.create({
      productRef: product._id,
      productSku: product.sku,
      productName: product.name,
      movementType: 'manual_stock_in',
      quantityBefore,
      quantityChanged: quantityToAdd,
      quantityAfter,
      employeeRef: req.user?.employeeRef,
      employeeId: req.user?.employeeId || 'ADMIN',
      employeeName: req.user?.fullName || 'Admin',
      referenceNumber: referenceNumber?.trim() || undefined,
      notes: notes?.trim() || undefined,
    });

    res.status(201).json({ product, movement });
  } catch (err) {
    console.error('Manual stock-in error:', err);
    res.status(500).json({ message: 'Failed to record stock-in' });
  }
});

router.get('/movements', async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const movementType = String(req.query.movementType || '').trim();
    const search = String(req.query.search || '').trim();
    const employeeId = String(req.query.employeeId || '').trim();

    const filter: Record<string, unknown> = {};
    if (req.user?.role === 'employee') {
      filter.employeeRef = req.user.employeeRef;
    } else if (employeeId) {
      filter.employeeId = employeeId;
    }

    if (movementType && movementType !== 'all') {
      filter.movementType = movementType;
    }
    if (search) {
      filter.$or = [
        { productSku: { $regex: search.toUpperCase(), $options: 'i' } },
        { productName: { $regex: search, $options: 'i' } },
        { referenceNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      StockMovement.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      StockMovement.countDocuments(filter),
    ]);

    res.json({
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  } catch (err) {
    console.error('Stock movements error:', err);
    res.status(500).json({ message: 'Failed to load stock movements' });
  }
});

export default router;
