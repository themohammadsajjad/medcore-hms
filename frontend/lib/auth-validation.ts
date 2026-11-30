import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(8, 'Enter at least 8 characters.'),
});

export type LoginValues = z.infer<typeof loginSchema>;

export const registrationSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter a fictional name.').max(80),
    email: z
      .string()
      .trim()
      .email('Enter a valid email address.')
      .max(120)
      .refine(
        (value) => value.toLowerCase().endsWith('.example'),
        'Use a fictional .example email address.',
      ),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9]{10,15}$/, 'Enter a demo phone number with 10–15 digits.'),
    password: z.string().min(8, 'Enter at least 8 characters.').max(128),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export type RegistrationValues = z.infer<typeof registrationSchema>;

export const recoverySchema = z.object({
  email: z
    .string()
    .trim()
    .email('Enter a valid email address.')
    .max(120)
    .refine(
      (value) => value.toLowerCase().endsWith('.example'),
      'Use a fictional .example email address.',
    ),
});
export const resetSchema = z
  .object({
    password: z.string().min(8, 'Enter at least 8 characters.').max(128),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });
export type RecoveryValues = z.infer<typeof recoverySchema>;
export type ResetValues = z.infer<typeof resetSchema>;
