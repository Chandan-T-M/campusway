import mongoose, { Document, Schema } from 'mongoose';
import type { LocationCategory } from '../../src/types/campus.ts';

export interface ILocation extends Document {
  name: string;
  code: string;
  category: LocationCategory;
  description: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  facilities: string[];
  isAccessible: boolean;
  openHours: string;
  floorCount: number;
  createdAt: Date;
}

const locationSchema = new Schema<ILocation>(
  {
    name: {
      type: String,
      required: [true, 'Location name is required'],
      trim: true,
      unique: true,
    },
    code: {
      type: String,
      required: [true, 'Building code is required'],
      trim: true,
      uppercase: true,
    },
    category: {
      type: String,
      enum: ['Gate', 'Administration', 'Academic', 'Facility', 'Recreation', 'Parking'],
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    facilities: {
      type: [String],
      default: [],
    },
    isAccessible: {
      type: Boolean,
      default: true,
    },
    openHours: {
      type: String,
      default: '07:00 AM - 08:00 PM',
    },
    floorCount: {
      type: Number,
      default: 1,
      min: 0,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  },
);

locationSchema.index({ name: 'text', description: 'text' });

export const LocationModel =
  mongoose.models.Location || mongoose.model<ILocation>('Location', locationSchema);
