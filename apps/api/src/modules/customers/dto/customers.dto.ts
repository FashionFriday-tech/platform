import { CreateCustomerAdminSchema } from '@ff/schemas';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class CreateCustomerDto extends createZodDto(CreateCustomerAdminSchema) {}

export const ShippingAddressInputSchema = z.object({
  id: z.string().optional(),
  fullName: z.string().optional(),
  phoneNumber: z.string().optional(),
  altPhoneNumber: z.string().optional().nullable(),
  label: z.string().optional(),
  building: z.string().optional().nullable(),
  street: z.string().optional(),
  city: z.string().optional(),
  district: z.string().optional().nullable(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  landmark: z.string().optional().nullable(),
});

export const CreateCustomerOrderSchema = z.object({
  productId: z.string().optional(),
  productName: z.string().min(1),
  image: z.string().optional(),
  size: z.string().min(1),
  color: z.string().optional().default('Standard'),
  price: z.number().min(0.01),
  quantity: z.number().int().min(1),
  paymentMethod: z.enum(['COD', 'RAZORPAY', 'STRIPE', 'WALLET', 'MANUAL']),
  paymentStatus: z.enum(['PENDING', 'SUCCESS', 'FAILED']),
  promoCode: z.string().optional().nullable(),
  manualPaymentNote: z.string().optional(),
  addressId: z.string().optional(),
  shippingAddress: ShippingAddressInputSchema.optional(),
  addressLine: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pinCode: z.string().optional(),
});

export class CreateCustomerOrderDto extends createZodDto(CreateCustomerOrderSchema) {}

export const CheckoutCustomerCartSchema = z.object({
  addressId: z.string().optional(),
  shippingAddress: ShippingAddressInputSchema.optional(),
  paymentMethod: z
    .enum(['COD', 'RAZORPAY', 'STRIPE', 'WALLET', 'MANUAL'])
    .optional()
    .default('COD'),
  paymentStatus: z.enum(['PENDING', 'SUCCESS', 'FAILED']).optional().default('PENDING'),
  manualPaymentNote: z.string().optional(),
});

export class CheckoutCustomerCartDto extends createZodDto(CheckoutCustomerCartSchema) {}
