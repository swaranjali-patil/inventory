import mongoose, { Schema, Document } from 'mongoose';

export type MovementType = 'manual_stock_in' | 'excel_stock_in' | 'sale_stock_out' | 'adjustment';

export interface IStockMovement extends Document {
  productRef: mongoose.Types.ObjectId;
  productSku: string;
  productName: string;
  movementType: MovementType;
  quantityBefore: number;
  quantityChanged: number;
  quantityAfter: number;
  employeeRef?: mongoose.Types.ObjectId;
  employeeId: string;
  employeeName: string;
  referenceNumber?: string;
  notes?: string;
  createdAt: Date;
}

const stockMovementSchema = new Schema<IStockMovement>(
  {
    productRef: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productSku: { type: String, required: true, uppercase: true, trim: true },
    productName: { type: String, required: true, trim: true },
    movementType: {
      type: String,
      enum: ['manual_stock_in', 'excel_stock_in', 'sale_stock_out', 'adjustment'],
      required: true,
    },
    quantityBefore: { type: Number, required: true },
    quantityChanged: { type: Number, required: true },
    quantityAfter: { type: Number, required: true },
    employeeRef: { type: Schema.Types.ObjectId, ref: 'Employee' },
    employeeId: { type: String, required: true },
    employeeName: { type: String, required: true },
    referenceNumber: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

stockMovementSchema.index({ productRef: 1, createdAt: -1 });
stockMovementSchema.index({ employeeRef: 1, createdAt: -1 });
stockMovementSchema.index({ movementType: 1, createdAt: -1 });
stockMovementSchema.index({ createdAt: -1 });

export const StockMovement = mongoose.model<IStockMovement>('StockMovement', stockMovementSchema);
