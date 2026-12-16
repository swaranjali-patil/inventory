import mongoose, { Schema, Document } from 'mongoose';

export interface IPunchRecord {
  timestamp: Date;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  photoUrl: string;
  geofencePassed: boolean;
}

export interface IAttendance extends Document {
  employeeRef: mongoose.Types.ObjectId;
  employeeId: string;
  dateKey: string; // YYYY-MM-DD
  status: 'punched_in' | 'punched_out';
  punchIn: IPunchRecord;
  punchOut?: IPunchRecord;
  totalMinutes?: number;
  createdAt: Date;
  updatedAt: Date;
}

const punchRecordSchema = new Schema<IPunchRecord>(
  {
    timestamp: { type: Date, required: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    distanceMeters: { type: Number, required: true },
    photoUrl: { type: String, required: true },
    geofencePassed: { type: Boolean, required: true },
  },
  { _id: false }
);

const attendanceSchema = new Schema<IAttendance>(
  {
    employeeRef: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    employeeId: { type: String, required: true },
    dateKey: { type: String, required: true },
    status: { type: String, enum: ['punched_in', 'punched_out'], required: true, default: 'punched_in' },
    punchIn: { type: punchRecordSchema, required: true },
    punchOut: { type: punchRecordSchema },
    totalMinutes: { type: Number },
  },
  { timestamps: true }
);

attendanceSchema.index({ employeeRef: 1, dateKey: -1 });
attendanceSchema.index({ dateKey: -1, status: 1 });
attendanceSchema.index({ employeeRef: 1, status: 1 });

export const Attendance = mongoose.model<IAttendance>('Attendance', attendanceSchema);
