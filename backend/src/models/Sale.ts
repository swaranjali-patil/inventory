import mongoose, { Schema, Document } from 'mongoose';

export interface ISaleItem {
  productRef: mongoose.Types.ObjectId;
  productId: string;
  sku: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface ISale extends Document {
  saleId: string;
  customerName: string;
  customerMobile: string;
  customerNotes?: string;
  employeeRef: mongoose.Types.ObjectId;
  employeeId: string;
  employeeName: string;
  items: ISaleItem[];
  totalUnits: number;
  subtotal: number;
  totalAmount: number;
  status: 'completed' | 'cancelled';
  saleDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

const saleItemSchema = new Schema<ISaleItem>(
  {
    productRef: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productId: { type: String, required: true },
    sku: { type: String, required: true },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const saleSchema = new Schema<ISale>(
  {
    saleId: { type: String, required: true, unique: true, trim: true },
    customerName: { type: String, required: true, trim: true },
    customerMobile: { type: String, required: true, trim: true },
    customerNotes: { type: String, trim: true },
    employeeRef: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    employeeId: { type: String, required: true },
    employeeName: { type: String, required: true },
    items: { type: [saleItemSchema], required: true, validate: [(v: ISaleItem[]) => v.length > 0, 'At least one item is required'] },
    totalUnits: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['completed', 'cancelled'], default: 'completed' },
    saleDate: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true }
);

saleSchema.index({ employeeRef: 1, saleDate: -1 });
saleSchema.index({ saleDate: -1 });

export const Sale = mongoose.model<ISale>('Sale', saleSchema);
