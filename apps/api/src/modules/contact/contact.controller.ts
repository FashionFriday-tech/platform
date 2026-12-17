import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

import { AdminGuard } from '../auth/guards/admin.guard';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { ContactService } from './contact.service';
import { CreateContactInquiryDto } from './dto/create-contact-inquiry.dto';

@Controller('contact')
export class ContactController {
  constructor(private readonly service: ContactService) {}

  @Post()
  @UseGuards(ThrottlerGuard)
  async createInquiry(@Body() dto: CreateContactInquiryDto) {
    const inquiry = await this.service.createInquiry(dto);
    return {
      success: true,
      id: inquiry.id,
      message: 'Your inquiry has been received. Our team will get back to you shortly.',
    };
  }

  @Get('admin')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getAllInquiries(@Query('limit') limit?: string, @Query('offset') offset?: string) {
    const parsedLimit = limit ? parseInt(limit, 10) : 50;
    const parsedOffset = offset ? parseInt(offset, 10) : 0;
    return this.service.getAllInquiries(parsedLimit, parsedOffset);
  }
}
