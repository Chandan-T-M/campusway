import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import type { UserRole } from '../../src/types/campus.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { signAuthToken } from '../middleware/authMiddleware.ts';
import { Repository } from '../services/repository.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_SIGNUP_ROLES: UserRole[] = ['student', 'faculty', 'visitor'];

export async function registerUser(req: Request, res: Response): Promise<void> {
  try {
    const { name, email, password, role, department } = req.body ?? {};

    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }

    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const existing = await Repository.findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const assignedRole: UserRole = ALLOWED_SIGNUP_ROLES.includes(role) ? role : 'student';
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await Repository.createUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role: assignedRole,
      department: typeof department === 'string' && department.trim() ? department.trim() : 'General Campus',
    });

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    res.status(201).json({ token, user });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to register account.',
    });
  }
}

export async function loginUser(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    if (typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const record = await Repository.findUserByEmail(email);
    if (!record) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, record.passwordHash);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const { passwordHash: _, ...user } = record;
    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    res.json({ token, user });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Login failed.',
    });
  }
}

export async function getProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    const user = await Repository.findUserById(req.user.userId);
    if (!user) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    res.json({ user });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to load profile.',
    });
  }
}
