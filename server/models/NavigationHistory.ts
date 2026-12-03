import mongoose, { Document, Schema } from 'mongoose';

export interface INavigationHistory extends Document {
  userId?: mongoose.Types.ObjectId | string | null;
  userName?: string;
  userEmail?: string;
  startLocationId: string;
  startLocationName: string;
  endLocationId: string;
  endLocationName: string;
  totalDistance: number;
  estimatedTimeMinutes: number;
  accessibleOnly: boolean;
  pathNodes: string[];
  createdAt: Date;
}

const navigationHistorySchema = new Schema<INavigationHistory>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    userName: {
      type: String,
      default: 'Campus Visitor',
    },
    userEmail: {
      type: String,
      default: '',
    },
    startLocationId: {
      type: String,
      required: true,
    },
    startLocationName: {
      type: String,
      required: true,
    },
    endLocationId: {
      type: String,
      required: true,
    },
    endLocationName: {
      type: String,
      required: true,
    },
    totalDistance: {
      type: Number,
      required: true,
    },
    estimatedTimeMinutes: {
      type: Number,
      required: true,
    },
    accessibleOnly: {
      type: Boolean,
      default: false,
    },
    pathNodes: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

navigationHistorySchema.index({ userId: 1, createdAt: -1 });

export const NavigationHistoryModel =
  mongoose.models.NavigationHistory ||
  mongoose.model<INavigationHistory>('NavigationHistory', navigationHistorySchema);
