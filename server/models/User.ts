import mongoose, { Document, Schema } from 'mongoose';
import type { UserRole } from '../../src/types/campus.ts';

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  department: string;
  createdAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password hash is required'],
      minlength: 6,
    },
    role: {
      type: String,
      enum: ['student', 'faculty', 'visitor', 'admin'],
      default: 'student',
    },
    department: {
      type: String,
      trim: true,
      default: 'General Campus',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  },
);

export const UserModel =
  mongoose.models.User || mongoose.model<IUser>('User', userSchema);
