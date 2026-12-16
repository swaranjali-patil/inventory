import mongoose, { Schema, Document } from 'mongoose';

export interface IImportError {
  row: number;
  sku: string;
  reason: string;
}

export interface IImportJob extends Document {
  jobId: string;
  fileName: string;
  employeeRef?: mongoose.Types.ObjectId;
  employeeId: string;
  employeeName: string;
  status: 'processing' | 'completed' | 'failed';
  totalRows: number;
  processedRows: number;
  successCount: number;
  failedCount: number;
  rowErrors: IImportError[];
  createdAt: Date;
  updatedAt: Date;
}

const importJobSchema = new Schema<IImportJob>(
  {
    jobId: { type: String, required: true, unique: true },
    fileName: { type: String, required: true },
    employeeRef: { type: Schema.Types.ObjectId, ref: 'Employee' },
    employeeId: { type: String, required: true },
    employeeName: { type: String, required: true },
    status: { type: String, enum: ['processing', 'completed', 'failed'], default: 'processing' },
    totalRows: { type: Number, default: 0 },
    processedRows: { type: Number, default: 0 },
    successCount: { type: Number, default: 0 },
    failedCount: { type: Number, default: 0 },
    rowErrors: [
      {
        row: Number,
        sku: String,
        reason: String,
      },
    ],
  },
  { timestamps: true }
);

importJobSchema.index({ employeeRef: 1, createdAt: -1 });

export const ImportJob = mongoose.model<IImportJob>('ImportJob', importJobSchema);
