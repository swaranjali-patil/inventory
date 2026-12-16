import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  productId: string;
  sku: string;
  barcode?: string;
  name: string;
  normalizedName: string;
  category: string;
  description: string;
  costPrice: number;
  sellingPrice: number;
  availableQuantity: number;
  minStockLevel: number;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    productId: { type: String, required: true, unique: true, trim: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    barcode: { type: String, trim: true, sparse: true },
    name: { type: String, required: true, trim: true },
    normalizedName: { type: String, required: true, lowercase: true, trim: true },
    category: { type: String, required: true, default: 'General', trim: true },
    description: { type: String, default: '', trim: true },
    costPrice: { type: Number, required: true, min: 0, default: 0 },
    sellingPrice: { type: Number, required: true, min: 0, default: 0 },
    availableQuantity: { type: Number, required: true, min: 0, default: 0 },
    minStockLevel: { type: Number, required: true, min: 0, default: 10 },
  },
  { timestamps: true }
);

// Indexes optimized for lakh-scale product catalogues
productSchema.index({ normalizedName: 1 });
productSchema.index({ category: 1, availableQuantity: 1 });
productSchema.index({ availableQuantity: 1, minStockLevel: 1 });
productSchema.index({ name: 'text', sku: 'text', barcode: 'text' });

productSchema.pre('validate', function () {
  if (this.name) {
    this.normalizedName = this.name.toLowerCase().trim();
  }
  if (this.sku) {
    this.sku = this.sku.toUpperCase().trim();
  }
});

export const Product = mongoose.model<IProduct>('Product', productSchema);
