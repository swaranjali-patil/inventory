import mongoose, { Schema, Document } from 'mongoose';

export interface IEmployee extends Document {
  employeeId: string;
  fullName: string;
  mobile: string;
  email: string;
  address: string;
  designation: string;
  joiningDate: Date;
  status: 'active' | 'inactive';
  userRef: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const employeeSchema = new Schema<IEmployee>(
  {
    employeeId: { type: String, required: true, unique: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    address: { type: String, default: '', trim: true },
    designation: { type: String, required: true, trim: true },
    joiningDate: { type: Date, required: true, default: Date.now },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    userRef: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

employeeSchema.index({ fullName: 1 });
employeeSchema.index({ status: 1 });

export const Employee = mongoose.model<IEmployee>('Employee', employeeSchema);
