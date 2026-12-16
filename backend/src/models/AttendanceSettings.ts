import mongoose, { Schema, Document } from 'mongoose';

export interface IAttendanceSettings extends Document {
  locationName: string;
  locationAddress: string;
  latitude: number;
  longitude: number;
  allowedRadiusMeters: number;
  geofencingEnabled: boolean;
  updatedBy?: mongoose.Types.ObjectId;
  updatedAt: Date;
}

const attendanceSettingsSchema = new Schema<IAttendanceSettings>(
  {
    locationName: { type: String, required: true, default: 'Main Office' },
    locationAddress: { type: String, default: 'Corporate HQ, Tech Park' },
    latitude: { type: Number, required: true, default: 12.9716 },
    longitude: { type: Number, required: true, default: 77.5946 },
    allowedRadiusMeters: { type: Number, required: true, default: 100, min: 10, max: 50000 },
    geofencingEnabled: { type: Boolean, default: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const AttendanceSettings = mongoose.model<IAttendanceSettings>(
  'AttendanceSettings',
  attendanceSettingsSchema
);
