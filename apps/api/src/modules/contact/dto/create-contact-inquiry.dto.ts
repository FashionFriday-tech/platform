import { CreateContactInquirySchema } from '@ff/schemas';
import { createZodDto } from 'nestjs-zod';

export class CreateContactInquiryDto extends createZodDto(CreateContactInquirySchema) {}
