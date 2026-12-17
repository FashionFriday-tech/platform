import { z } from 'zod';

export const CONTACT_INQUIRY_TYPES = [
  'Customer Support',
  'Influencer / Content Creator',
  'Brand / Seller Application',
  'Strategic Partner / Collab',
  'Press / Media',
] as const;

export const ContactInquirySchema = z.object({
  id: z.string().uuid(),
  inquiryType: z.enum(CONTACT_INQUIRY_TYPES),
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(150),
  websiteUrl: z
    .string()
    .trim()
    .url('Please enter a valid URL (e.g. https://example.com)')
    .max(300)
    .or(z.literal(''))
    .nullable()
    .optional(),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
  status: z.string(),
  createdAt: z.union([z.string(), z.date()]),
});

export type ContactInquiry = z.infer<typeof ContactInquirySchema>;

export const CreateContactInquirySchema = ContactInquirySchema.omit({
  id: true,
  status: true,
  createdAt: true,
});

export type CreateContactInquiry = z.infer<typeof CreateContactInquirySchema>;
