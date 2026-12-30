import { z } from 'zod';

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,32}$/, 'Username must be 3–32 chars (letters, numbers, . _ -).');

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const changePasswordSchema = z
  .object({
    newPassword: z.string().min(8, 'New password must be at least 8 characters.'),
    confirmPassword: z.string().min(8, 'Please confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const enquirySchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d\s-]{8,16}$/, 'Please enter a valid phone number.'),
  grade: z.enum(['7th', '8th', '9th', '10th', '11th', '12th', 'Other']),
  board: z.enum(['Matric', 'CBSE', 'Other']),
  message: z
    .string()
    .trim()
    .min(5, 'Tell us briefly what you need.')
    .max(1000, 'Message is too long (max 1000 chars).'),
  // Honeypot anti-spam field (must stay empty)
  website: z.string().max(0).optional(),
});

export const qrCheckInSchema = z.object({
  token: z.string().trim().min(10).max(512),
});

export const academySettingsSchema = z.object({
  academy_name: z.string().trim().min(2).max(120),
  founder_signatory: z.string().trim().min(2).max(80),
  address_line1: z.string().trim().min(3).max(160),
  address_line2: z.string().trim().min(3).max(160),
  phone: z.string().trim().min(8).max(20),
  default_staff_cutoff_time: z
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}$/, 'Use 24-hour HH:MM format (e.g., 18:10).'),
  default_batch_timing: z.string().trim().min(3).max(80),
  receipt_footer_note: z.string().trim().min(3).max(240),
});

export const createBatchSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,32}$/, 'Use 3–32 uppercase letters, numbers, or dashes.'),
  name: z.string().trim().min(2).max(100),
  grade: z.coerce.number().int().min(7).max(12),
  board_code: z.enum(['MATRIC', 'CBSE']),
  capacity: z.coerce.number().int().min(1).max(200).default(35),
  schedule_summary: z.string().trim().min(2).max(120).default('6:00 PM – 8:00 PM'),
});

export const createStudentSchema = z.object({
  username: usernameSchema,
  temp_password: z.string().min(6, 'Temporary password must be at least 6 characters.'),
  full_name: z.string().trim().min(2).max(100),
  admission_no: z.string().trim().toUpperCase().min(3).max(32),
  grade: z.coerce.number().int().min(7).max(12),
  board_code: z.enum(['MATRIC', 'CBSE']),
  email: z.string().trim().email().optional().or(z.literal('')),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  parent_name: z.string().trim().min(2).max(100),
  parent_phone: z.string().trim().min(8).max(20),
  school_name: z.string().trim().max(120).optional().or(z.literal('')),
  batch_id: z.string().min(1).optional().or(z.literal('')),
  consent_confirmed: z.boolean().refine((v) => v === true, {
    message: 'Parental/guardian consent confirmation is required for minor students.',
  }),
});

export const createStaffSchema = z.object({
  username: usernameSchema,
  temp_password: z.string().min(6, 'Temporary password must be at least 6 characters.'),
  full_name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().optional().or(z.literal('')),
  phone: z.string().trim().min(8).max(20),
  specialization: z.string().trim().max(120).optional().or(z.literal('')),
  batch_id: z.string().min(1).optional().or(z.literal('')),
  subject_id: z.string().min(1).optional().or(z.literal('')),
});

export const createSessionSchema = z.object({
  batch_id: z.string().min(1),
  subject_id: z.string().min(1),
  staff_id: z.string().min(1),
  starts_at: z.string().min(10),
  ends_at: z.string().min(10),
  room: z.string().trim().max(60).optional().or(z.literal('')),
  repeat_weeks: z.coerce.number().int().min(1).max(16).default(1),
});

export const updateEnquirySchema = z.object({
  status: z.enum(['NEW', 'CONTACTED', 'ENROLLED', 'CLOSED']),
  internal_notes: z.string().trim().max(500).optional(),
});

export const attendanceStatusSchema = z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']);

export const saveAttendanceRosterSchema = z.object({
  entries: z
    .array(
      z.object({
        student_id: z.string().min(1),
        status: attendanceStatusSchema,
      }),
    )
    .min(1),
});

export const createProgressSchema = z.object({
  batch_id: z.string().min(1),
  subject_id: z.string().min(1),
  taught_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  topic_covered: z.string().trim().min(2).max(180),
  lesson_description: z.string().trim().max(1000).optional().or(z.literal('')),
  syllabus_percent: z.coerce.number().min(0).max(100).optional(),
  homework: z.string().trim().max(500).optional().or(z.literal('')),
  remarks: z.string().trim().max(500).optional().or(z.literal('')),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type EnquiryInput = z.infer<typeof enquirySchema>;
