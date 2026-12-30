import { z } from 'zod';

export const ISSUE_CATEGORIES = [
  'POTHOLE',
  'STREETLIGHT',
  'WATER_LEAK',
  'GARBAGE',
  'SIDEWALK',
  'TRAFFIC_SIGNAL',
  'GRAFFITI',
  'OTHER',
] as const;

export const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export const PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;
export const REPORT_STATUSES = [
  'SUBMITTED',
  'ACKNOWLEDGED',
  'ASSIGNED',
  'IN_PROGRESS',
  'COMPLETED_PENDING_VERIFICATION',
  'RESOLVED',
  'CLOSED',
  'DUPLICATE',
] as const;

export const ROLES = ['CITIZEN', 'STAFF', 'ADMIN'] as const;

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email address required').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const createReportSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(140),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(2000),
  category: z.enum(ISSUE_CATEGORIES).optional(),
  severity: z.enum(SEVERITIES).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  address: z.string().trim().min(3, 'Address or location description required').max(250),
  photoUrl: z
    .string()
    .trim()
    .refine((v) => !v || v.startsWith('/uploads/') || v.startsWith('https://'), {
      message: 'Invalid photo URL',
    })
    .optional()
    .nullable(),
});

export const updateReportSchema = z.object({
  status: z.enum(REPORT_STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  severity: z.enum(SEVERITIES).optional(),
  assignedToId: z.string().cuid().optional().nullable(),
  note: z.string().trim().max(1000).optional(),
  completionNotes: z.string().trim().max(1500).optional(),
  completionPhotoUrl: z
    .string()
    .trim()
    .refine((v) => !v || v.startsWith('/uploads/') || v.startsWith('https://'), {
      message: 'Invalid completion photo URL',
    })
    .optional()
    .nullable(),
  duplicateOfId: z.string().cuid().optional().nullable(),
});

export const aiAnalyzeSchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(5).max(2000),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  imageUrl: z.string().trim().optional().nullable(),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  role: z.enum(ROLES),
  department: z.string().trim().max(80).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
});

export const updateUserSchema = z.object({
  role: z.enum(ROLES).optional(),
  department: z.string().trim().max(80).optional().nullable(),
  active: z.boolean().optional(),
});
