import { PromoDiscountType } from '@ff/database';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Request,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { type CreatePromoInput, PromosService, type UpdatePromoInput } from './promos.service';

@Controller()
export class PromosController {
  constructor(
    private readonly promosService: PromosService,
    private readonly jwtService: JwtService,
  ) {}

  private extractOptionalUserId(req: any): string | undefined {
    try {
      const authHeader = req?.headers?.authorization as string | undefined;
      const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
      const cookieToken = req?.cookies?.accessToken as string | undefined;
      const token = bearer || cookieToken;
      if (!token) {
        return undefined;
      }
      const payload = this.jwtService.verify(token);
      return typeof payload?.sub === 'string' ? payload.sub : undefined;
    } catch {
      return undefined;
    }
  }

  @Post('promos/validate')
  async validatePromo(
    @Body() body: { code?: string; subtotal?: number },
    @Request() req: any,
  ) {
    if (!body?.code) {
      throw new BadRequestException('Promo code is required');
    }
    const subtotal = Number(body?.subtotal ?? 0);
    if (!Number.isFinite(subtotal) || subtotal <= 0) {
      throw new BadRequestException('Valid order subtotal is required');
    }
    const userId = req?.user?.id || this.extractOptionalUserId(req);
    return this.promosService.validatePromo(body.code, subtotal, userId);
  }

  @Get('admin/promos')
  async listAll() {
    return this.promosService.listAll();
  }

  @Get('admin/promos/:id')
  async getById(@Param('id') id: string) {
    return this.promosService.getById(id);
  }

  @Post('admin/promos')
  async create(@Body() body: CreatePromoInput) {
    if (!body?.code || !body?.discountType || body?.discountValue === undefined) {
      throw new BadRequestException('Code, discount type, and discount value are required');
    }
    if (!Object.values(PromoDiscountType).includes(body.discountType)) {
      throw new BadRequestException('Invalid discount type');
    }
    return this.promosService.create({
      ...body,
      discountValue: Number(body.discountValue),
      minOrderAmount: body.minOrderAmount !== undefined ? Number(body.minOrderAmount) : 0,
      maxDiscount:
        body.maxDiscount !== undefined && body.maxDiscount !== null
          ? Number(body.maxDiscount)
          : null,
      usageLimit:
        body.usageLimit !== undefined && body.usageLimit !== null ? Number(body.usageLimit) : null,
      maxPerUser:
        body.maxPerUser !== undefined && body.maxPerUser !== null ? Number(body.maxPerUser) : null,
    });
  }

  @Patch('admin/promos/:id')
  async update(@Param('id') id: string, @Body() body: UpdatePromoInput) {
    return this.promosService.update(id, {
      ...body,
      ...(body.discountValue !== undefined ? { discountValue: Number(body.discountValue) } : {}),
      ...(body.minOrderAmount !== undefined ? { minOrderAmount: Number(body.minOrderAmount) } : {}),
      ...(body.maxDiscount !== undefined
        ? { maxDiscount: body.maxDiscount !== null ? Number(body.maxDiscount) : null }
        : {}),
      ...(body.usageLimit !== undefined
        ? { usageLimit: body.usageLimit !== null ? Number(body.usageLimit) : null }
        : {}),
      ...(body.maxPerUser !== undefined
        ? { maxPerUser: body.maxPerUser !== null ? Number(body.maxPerUser) : null }
        : {}),
    });
  }

  @Delete('admin/promos/:id')
  async remove(@Param('id') id: string) {
    return this.promosService.remove(id);
  }
}
