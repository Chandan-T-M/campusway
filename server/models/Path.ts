import mongoose, { Document, Schema } from 'mongoose';
import type { PathwayType } from '../../src/types/campus.ts';

export interface IPath extends Document {
  fromLocation: mongoose.Types.ObjectId | string;
  toLocation: mongoose.Types.ObjectId | string;
  distance: number;
  isBidirectional: boolean;
  isAccessible: boolean;
  pathwayType: PathwayType;
  surfaceNote: string;
  createdAt: Date;
}

const pathSchema = new Schema<IPath>(
  {
    fromLocation: {
      type: Schema.Types.ObjectId,
      ref: 'Location',
      required: true,
    },
    toLocation: {
      type: Schema.Types.ObjectId,
      ref: 'Location',
      required: true,
    },
    distance: {
      type: Number,
      required: true,
      min: [1, 'Path distance must be at least 1 meter'],
    },
    isBidirectional: {
      type: Boolean,
      default: true,
    },
    isAccessible: {
      type: Boolean,
      default: true,
    },
    pathwayType: {
      type: String,
      enum: ['paved_walkway', 'covered_corridor', 'ramp_route', 'stair_access'],
      default: 'paved_walkway',
    },
    surfaceNote: {
      type: String,
      default: 'Level concrete pedestrian walkway',
      trim: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  },
);

pathSchema.index({ fromLocation: 1, toLocation: 1 });

export const PathModel =
  mongoose.models.Path || mongoose.model<IPath>('Path', pathSchema);
