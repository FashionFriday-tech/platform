import {
  AccountStatus,
  generateBrandId,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  UserRole,
} from '@ff/database';
import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';
import { PromosService, type ValidatedPromoResult } from '../promos/promos.service';

@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly promosService?: PromosService,
  ) {}

  async getAllCustomers() {
    const users = await this.prisma.db.user.findMany({
      where: { role: UserRole.CUSTOMER },
      include: {
        orders: {
          where: {
            NOT: {
              AND: [{ status: OrderStatus.PENDING }, { paymentStatus: PaymentStatus.PENDING }],
            },
          },
          orderBy: { createdAt: 'desc' },
          select: {
            createdAt: true,
            finalAmount: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return users.map((user) => {
      const orders = user.orders || [];
      const totalSpent = orders.reduce((sum, order) => sum + Number(order.finalAmount), 0);
      const lastOrderDate =
        orders.length > 0 ? orders[0].createdAt.toISOString() : user.createdAt.toISOString();

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.name)}&backgroundColor=000000&textColor=ffffff`,
        status: user.accountStatus === 'ACTIVE' ? 'active' : 'blocked',
        ordersCount: orders.length,
        totalSpent,
        joinDate: user.createdAt.toISOString(),
        lastOrderDate,
        wishlistCount: 0,
        cartCount: 0,
        addressCount: 0,
      };
    });
  }

  async getCustomerDetails(id: string) {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
      include: {
        orders: {
          where: {
            NOT: {
              AND: [{ status: OrderStatus.PENDING }, { paymentStatus: PaymentStatus.PENDING }],
            },
          },
          orderBy: { createdAt: 'desc' },
          include: {
            items: true,
          },
        },
        _count: {
          select: {
            wishlistItems: true,
            cartItems: true,
            addresses: true,
            searchLogs: true,
            reviews: true,
          },
        },
      },
    });

    if (user?.role !== UserRole.CUSTOMER) {
      throw new NotFoundException('Customer not found');
    }

    const orders = user.orders || [];
    const totalSpent = orders.reduce((sum, order) => sum + Number(order.finalAmount), 0);

    const allProductIds = orders
      .flatMap((o) => o.items.map((i) => i.productId))
      .filter((id) => id && !id.startsWith('prod-manual'));
    const allItemNames = orders
      .flatMap((o) => o.items)
      .map((i) => i.name)
      .filter(Boolean);

    const matchedProducts =
      allProductIds.length > 0 || allItemNames.length > 0
        ? await this.prisma.db.product.findMany({
            where: {
              OR: [
                ...(allProductIds.length > 0 ? [{ id: { in: allProductIds } }] : []),
                ...(allItemNames.length > 0 ? [{ name: { in: allItemNames } }] : []),
              ],
            },
            select: {
              id: true,
              name: true,
              slug: true,
              mainImage: true,
              promoImage: true,
              liveImages: true,
            },
          })
        : [];

    const productById = new Map(matchedProducts.map((p) => [p.id, p]));
    const productByName = new Map(matchedProducts.map((p) => [p.name.toLowerCase(), p]));

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.name)}&backgroundColor=000000&textColor=ffffff`,
      status: user.accountStatus === 'ACTIVE' ? 'active' : 'blocked',
      ordersCount: orders.length,
      totalSpent,
      wishlistCount: user._count.wishlistItems,
      cartCount: user._count.cartItems,
      addressCount: user._count.addresses,
      searchesCount: user._count.searchLogs,
      reviewsCount: user._count.reviews,
      joinDate: user.createdAt.toISOString(),
      orders: orders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        total: Number(order.finalAmount),
        status: order.status.toLowerCase(),
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt.toISOString(),
        items: order.items.map((item) => {
          const prod =
            productById.get(item.productId) || productByName.get(item.name.toLowerCase());
          const prodImg = prod?.mainImage || prod?.promoImage || prod?.liveImages?.[0] || '';
          const resolvedImage =
            item.image && !item.image.includes('photo-1523381210434-271e8be1f52b')
              ? item.image
              : prodImg || '';

          return {
            id: item.id,
            productId: item.productId,
            name: item.name,
            price: Number(item.price),
            quantity: item.quantity,
            size: item.size,
            color: item.color,
            image: resolvedImage,
            slug: prod?.slug || null,
          };
        }),
      })),
    };
  }

  async createCustomer(name: string, phone: string) {
    const cleanDigits = phone.replace(/\D/g, '').slice(-10);
    if (cleanDigits.length !== 10 || !/^[6-9]\d{9}$/.test(cleanDigits)) {
      throw new BadRequestException('Please enter a valid 10-digit Indian mobile number.');
    }

    const normalizedPhone = `+91${cleanDigits}`;
    const email = `nan-${cleanDigits}`;

    // Check if user already exists under any phone format (+91, +91 , 91, or 10-digit)
    const existing = await this.prisma.db.user.findFirst({
      where: {
        OR: [
          { phone: normalizedPhone },
          { phone: `+91 ${cleanDigits}` },
          { phone: `91${cleanDigits}` },
          { phone: cleanDigits },
          { phone },
          { email },
          { email: `nan-91${cleanDigits}` },
          { email: `${cleanDigits}@fashionfriday.in` },
          { email: `91${cleanDigits}@fashionfriday.in` },
        ],
      },
    });

    if (existing) {
      throw new BadRequestException('A customer with this phone number already exists.');
    }

    const shortId = generateBrandId('CUST');

    const newUser = await this.prisma.db.user.create({
      data: {
        id: shortId,
        name,
        email,
        phone: normalizedPhone,
        role: UserRole.CUSTOMER,
        accountStatus: 'ACTIVE',
        isPhoneVerified: true,
      },
    });

    return {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(newUser.name)}&backgroundColor=000000&textColor=ffffff`,
      status: 'active',
      ordersCount: 0,
      totalSpent: 0,
      wishlistCount: 0,
      cartCount: 0,
      addressCount: 0,
      joinDate: newUser.createdAt.toISOString(),
      lastOrderDate: newUser.createdAt.toISOString(),
    };
  }

  private async resolveOrderShippingAddress(
    customerId: string,
    user: { name: string; phone: string | null },
    input: {
      addressId?: string;
      shippingAddress?: {
        id?: string;
        fullName?: string;
        phoneNumber?: string;
        altPhoneNumber?: string | null;
        label?: string;
        building?: string | null;
        street?: string;
        city?: string;
        district?: string | null;
        state?: string;
        pincode?: string;
        landmark?: string | null;
      };
      addressLine?: string;
      city?: string;
      state?: string;
      pinCode?: string;
      manualPaymentNote?: string;
    },
  ) {
    const dbAddr = input.addressId
      ? await this.prisma.db.address.findFirst({
          where: { id: input.addressId, userId: customerId },
        })
      : !input.shippingAddress && !input.addressLine
        ? await this.prisma.db.address.findFirst({
            where: { userId: customerId, isDefault: true },
          })
        : null;

    const s = input.shippingAddress;
    const street = s?.street?.trim() || dbAddr?.street || input.addressLine?.trim() || '';
    const city = s?.city?.trim() || dbAddr?.city || input.city?.trim() || '';
    const state = s?.state?.trim() || dbAddr?.state || input.state?.trim() || '';
    const pincode = s?.pincode?.trim() || dbAddr?.pincode || input.pinCode?.trim() || '';

    if (!street || !city || !state || !pincode) {
      throw new BadRequestException(
        'Complete delivery address (street, city, state, pincode) is required',
      );
    }

    const manualNote = input.manualPaymentNote?.trim();

    return {
      id: s?.id || dbAddr?.id || undefined,
      fullName: s?.fullName?.trim() || dbAddr?.fullName || user.name || 'Customer',
      phoneNumber: s?.phoneNumber?.trim() || dbAddr?.phoneNumber || user.phone || '',
      altPhoneNumber: s?.altPhoneNumber ?? dbAddr?.altPhoneNumber ?? null,
      label: s?.label || dbAddr?.label || 'Home',
      building: s?.building ?? dbAddr?.building ?? null,
      street,
      city,
      district: s?.district ?? dbAddr?.district ?? null,
      state,
      pincode,
      landmark: s?.landmark ?? dbAddr?.landmark ?? null,
      ...(manualNote ? { manualPaymentNote: manualNote } : {}),
    };
  }

  async createCustomerOrder(
    customerId: string,
    details: {
      productId?: string;
      productName: string;
      image?: string;
      size: string;
      color: string;
      price: number;
      quantity: number;
      paymentMethod: 'COD' | 'RAZORPAY' | 'STRIPE' | 'WALLET' | 'MANUAL';
      paymentStatus: 'PENDING' | 'SUCCESS' | 'FAILED';
      promoCode?: string | null;
      manualPaymentNote?: string;
      addressId?: string;
      shippingAddress?: {
        id?: string;
        fullName?: string;
        phoneNumber?: string;
        altPhoneNumber?: string | null;
        label?: string;
        building?: string | null;
        street?: string;
        city?: string;
        district?: string | null;
        state?: string;
        pincode?: string;
        landmark?: string | null;
      };
      addressLine?: string;
      city?: string;
      state?: string;
      pinCode?: string;
    },
  ) {
    const user = await this.prisma.db.user.findUnique({
      where: { id: customerId },
    });

    if (user?.role !== UserRole.CUSTOMER) {
      throw new NotFoundException('Customer not found');
    }

    const orderNumber = generateBrandId('ORD');
    const lineTotal = details.price * details.quantity;
    const isManualPayment = details.paymentMethod === 'MANUAL';

    // Validate promo code server-side for admin-created order (single code only)
    let validatedPromo: ValidatedPromoResult | null = null;
    if (details.promoCode && details.promoCode.trim().length > 0 && this.promosService) {
      validatedPromo = await this.promosService.validatePromo(
        details.promoCode,
        lineTotal,
        customerId,
      );
    }
    const promoDiscount = validatedPromo ? validatedPromo.discountAmount : 0;
    const finalTotal = Math.max(1, lineTotal - promoDiscount);

    const shippingAddress = await this.resolveOrderShippingAddress(customerId, user, {
      addressId: details.addressId,
      shippingAddress: details.shippingAddress,
      addressLine: details.addressLine,
      city: details.city,
      state: details.state,
      pinCode: details.pinCode,
      manualPaymentNote: isManualPayment
        ? details.manualPaymentNote?.trim() || 'Manual Payment (WhatsApp)'
        : details.manualPaymentNote,
    });

    const prismaPaymentMethod =
      details.paymentMethod === 'MANUAL'
        ? PaymentMethod.WALLET
        : PaymentMethod[details.paymentMethod];

    // Use prisma transaction to make sure Order and OrderItem are created together
    return this.prisma.db.$transaction(async (tx) => {
      let resolvedImage =
        (details as any).image &&
        !(details as any).image.includes('photo-1523381210434-271e8be1f52b')
          ? (details as any).image.trim()
          : '';
      let targetProductId = (details as any).productId;

      const dbProduct = targetProductId
        ? await tx.product.findUnique({
            where: { id: targetProductId },
            select: { id: true, mainImage: true, promoImage: true, liveImages: true },
          })
        : await tx.product.findFirst({
            where: { name: { equals: details.productName, mode: 'insensitive' } },
            select: { id: true, mainImage: true, promoImage: true, liveImages: true },
          });

      if (dbProduct) {
        targetProductId = dbProduct.id;
        const dbImage = dbProduct.mainImage || dbProduct.promoImage || dbProduct.liveImages?.[0];
        if (dbImage) {
          resolvedImage = dbImage;
        }
      }

      if (
        !resolvedImage &&
        (details as any).image &&
        !(details as any).image.includes('photo-1523381210434-271e8be1f52b')
      ) {
        resolvedImage = (details as any).image.trim();
      }

      const order = await tx.order.create({
        data: {
          id: orderNumber,
          userId: customerId,
          orderNumber,
          status: OrderStatus.STOCK_CONFIRMED,
          paymentStatus:
            (details.paymentStatus as string) === 'SUCCESS'
              ? PaymentStatus.CAPTURED
              : (PaymentStatus[details.paymentStatus as keyof typeof PaymentStatus] ??
                PaymentStatus.PENDING),
          paymentMethod: prismaPaymentMethod,
          totalAmount: lineTotal,
          discountAmount: promoDiscount,
          promoCode: validatedPromo ? validatedPromo.code : null,
          promoDiscount,
          finalAmount: finalTotal,
          shippingAddress,
          items: {
            create: {
              productId: targetProductId || `prod-manual-${Date.now()}`,
              name: details.productName,
              image: resolvedImage,
              size: details.size,
              color: details.color || 'Standard',
              price: details.price,
              quantity: details.quantity,
            },
          },
        },
        include: {
          items: true,
        },
      });

      if (validatedPromo) {
        await tx.promoRedemption.create({
          data: {
            promoCodeId: validatedPromo.promoId,
            userId: customerId,
            orderId: order.id,
            discountAmount: validatedPromo.discountAmount,
            orderTotal: finalTotal,
          },
        });
      }

      return {
        id: order.id,
        orderNumber: order.orderNumber,
        total: Number(order.finalAmount),
        status: order.status.toLowerCase(),
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt.toISOString(),
        items: order.items.map((item) => ({
          id: item.id,
          name: item.name,
          price: Number(item.price),
          quantity: item.quantity,
          size: item.size,
          color: item.color,
          image: item.image,
        })),
      };
    });
  }

  async toggleCustomerStatus(id: string) {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('Customer not found');
    }

    const nextStatus =
      user.accountStatus === AccountStatus.ACTIVE ? AccountStatus.BANNED : AccountStatus.ACTIVE;

    const updated = await this.prisma.db.user.update({
      where: { id },
      data: { accountStatus: nextStatus },
    });

    return {
      id: updated.id,
      status: updated.accountStatus === 'ACTIVE' ? 'active' : 'blocked',
    };
  }

  async updateCustomer(id: string, data: { name?: string; phone?: string }) {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
    });

    if (user?.role !== UserRole.CUSTOMER) {
      throw new NotFoundException('Customer not found');
    }

    const updateData: any = {};
    if (data.name) {
      updateData.name = data.name;
    }
    if (data.phone) {
      updateData.phone = data.phone;
      if (user.email.startsWith('nan-')) {
        const phoneDigits = data.phone.replace(/[^0-9]/g, '');
        updateData.email = `nan-${phoneDigits}`;
      }
    }

    const updated = await this.prisma.db.user.update({
      where: { id },
      data: updateData,
    });

    return {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      phone: updated.phone,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(updated.name)}`,
      status: updated.accountStatus === 'ACTIVE' ? 'active' : 'blocked',
    };
  }

  async getCustomerCart(id: string) {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
    });

    if (user?.role !== UserRole.CUSTOMER) {
      throw new NotFoundException('Customer not found');
    }

    const items = await this.prisma.db.cartItem.findMany({
      where: { userId: id },
      include: {
        product: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return items.map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.product?.name || 'Unknown Product',
      slug: item.product?.slug || null,
      image: item.product?.mainImage || '',
      price: Number(item.product?.sellingPrice || 0),
      quantity: item.quantity,
      size: item.size,
      color: item.color,
      addedAt: item.createdAt.toISOString(),
    }));
  }

  async getCustomerWishlist(id: string) {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
    });

    if (user?.role !== UserRole.CUSTOMER) {
      throw new NotFoundException('Customer not found');
    }

    const items = await this.prisma.db.wishlistItem.findMany({
      where: { userId: id },
      include: {
        product: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return items.map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.product?.name || 'Unknown Product',
      slug: item.product?.slug || null,
      image: item.product?.mainImage || '',
      price: Number(item.product?.sellingPrice || 0),
      addedAt: item.createdAt.toISOString(),
    }));
  }
  async getCustomerAddresses(id: string) {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
    });

    if (user?.role !== UserRole.CUSTOMER) {
      throw new NotFoundException('Customer not found');
    }

    const addresses = await this.prisma.db.address.findMany({
      where: { userId: id },
      orderBy: { isDefault: 'desc' },
    });

    return addresses;
  }

  async getCustomerSearches(id: string) {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });

    if (user?.role !== UserRole.CUSTOMER) {
      throw new NotFoundException('Customer not found');
    }

    const searches = await this.prisma.db.searchLog.findMany({
      where: { userId: id },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return searches;
  }

  async createCustomerAddress(id: string, dto: any) {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
    });

    if (user?.role !== UserRole.CUSTOMER) {
      throw new NotFoundException('Customer not found');
    }

    const newAddress = await this.prisma.db.address.create({
      data: {
        userId: id,
        fullName: dto.fullName,
        phoneNumber: dto.phoneNumber,
        altPhoneNumber: dto.altPhoneNumber || null,
        label: dto.label || 'Home',
        building: dto.building || null,
        street: dto.street,
        city: dto.city,
        district: dto.district,
        state: dto.state,
        pincode: dto.pincode,
        landmark: dto.landmark || null,
        isDefault: dto.isDefault || false,
      },
    });

    // If this is set to default, unset others
    if (newAddress.isDefault) {
      await this.prisma.db.address.updateMany({
        where: { userId: id, id: { not: newAddress.id } },
        data: { isDefault: false },
      });
    }

    return newAddress;
  }

  async updateCustomerCartItem(id: string, itemId: string, quantity: number) {
    const user = await this.prisma.db.user.findUnique({
      where: { id },
    });

    if (user?.role !== UserRole.CUSTOMER) {
      throw new NotFoundException('Customer not found');
    }

    const cartItem = await this.prisma.db.cartItem.findFirst({
      where: { id: itemId, userId: id },
    });

    if (!cartItem) {
      throw new NotFoundException('Cart item not found');
    }

    if (quantity <= 0) {
      await this.prisma.db.cartItem.delete({
        where: { id: itemId },
      });
    } else {
      await this.prisma.db.cartItem.update({
        where: { id: itemId },
        data: { quantity },
      });
    }

    return this.getCustomerCart(id);
  }

  async checkoutCustomerCart(
    id: string,
    dto?: {
      addressId?: string;
      shippingAddress?: {
        id?: string;
        fullName?: string;
        phoneNumber?: string;
        altPhoneNumber?: string | null;
        label?: string;
        building?: string | null;
        street?: string;
        city?: string;
        district?: string | null;
        state?: string;
        pincode?: string;
        landmark?: string | null;
      };
      paymentMethod?: 'COD' | 'RAZORPAY' | 'STRIPE' | 'WALLET' | 'MANUAL';
      paymentStatus?: 'PENDING' | 'SUCCESS' | 'FAILED';
      manualPaymentNote?: string;
    },
  ) {
    const user = await this.prisma.db.user.findUnique({
      where: { id: id },
    });

    if (user?.role !== UserRole.CUSTOMER) {
      throw new NotFoundException('Customer not found');
    }

    const items = await this.prisma.db.cartItem.findMany({
      where: { userId: id },
      include: { product: true },
    });

    if (items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    const orderNumber = generateBrandId('ORD');
    let totalAmount = 0;

    const orderItems = items.map((item) => {
      const price = Number(item.product?.sellingPrice || 0);
      totalAmount += price * item.quantity;
      return {
        productId: item.productId,
        name: item.product?.name || 'Unknown Product',
        image: item.product?.mainImage || '',
        size: item.size,
        color: item.color,
        price,
        quantity: item.quantity,
      };
    });

    const requestedMethod = dto?.paymentMethod || 'COD';
    const isManualPayment = requestedMethod === 'MANUAL';
    const prismaPaymentMethod =
      requestedMethod === 'MANUAL' ? PaymentMethod.WALLET : PaymentMethod[requestedMethod];

    const requestedStatus = dto?.paymentStatus || 'PENDING';
    const prismaPaymentStatus =
      requestedStatus === 'SUCCESS'
        ? PaymentStatus.CAPTURED
        : (PaymentStatus[requestedStatus as keyof typeof PaymentStatus] ?? PaymentStatus.PENDING);

    const shippingAddress = await this.resolveOrderShippingAddress(id, user, {
      addressId: dto?.addressId,
      shippingAddress: dto?.shippingAddress,
      manualPaymentNote: isManualPayment
        ? dto?.manualPaymentNote?.trim() || 'Manual Payment (WhatsApp)'
        : dto?.manualPaymentNote,
    });

    return this.prisma.db.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          id: orderNumber,
          userId: id,
          orderNumber,
          status: OrderStatus.STOCK_CONFIRMED,
          paymentStatus: prismaPaymentStatus,
          paymentMethod: prismaPaymentMethod,
          totalAmount,
          finalAmount: totalAmount,
          shippingAddress,
          items: {
            create: orderItems,
          },
        },
        include: { items: true },
      });

      await tx.cartItem.deleteMany({
        where: { userId: id },
      });

      return order;
    });
  }

  async getCustomerReviews(customerId: string) {
    const reviews = await this.prisma.db.review.findMany({
      where: { userId: customerId },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            mainImage: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return reviews.map((r) => ({
      id: r.id,
      productId: r.productId,
      userId: r.userId,
      userName: r.userName,
      userAvatar: r.userAvatar,
      rating: r.rating,
      comment: r.comment,
      productImage: r.productImage || r.product?.mainImage || '',
      isActive: r.isActive,
      createdAt: r.createdAt.toISOString(),
      product: r.product,
    }));
  }

  async createCustomerReview(
    customerId: string,
    dto: {
      productId: string;
      rating: number;
      comment: string;
      productImage?: string;
      isActive?: boolean;
    },
  ) {
    const user = await this.prisma.db.user.findUnique({
      where: { id: customerId },
      select: { id: true, name: true },
    });
    if (!user) {
      throw new NotFoundException('Customer not found');
    }

    const product = await this.prisma.db.product.findUnique({
      where: { id: dto.productId },
      select: { id: true, name: true, slug: true, mainImage: true },
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const rating = Math.min(5, Math.max(1, Math.round(Number(dto.rating) || 5)));
    const comment = (dto.comment || '').trim();
    if (!comment) {
      throw new BadRequestException('Review comment is required');
    }

    const created = await this.prisma.db.review.create({
      data: {
        productId: product.id,
        userId: user.id,
        userName: user.name || 'Verified Buyer',
        userAvatar: null,
        rating,
        comment,
        productImage: dto.productImage?.trim() || product.mainImage || null,
        isActive: dto.isActive ?? true,
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            mainImage: true,
          },
        },
      },
    });

    return {
      id: created.id,
      productId: created.productId,
      userId: created.userId,
      userName: created.userName,
      userAvatar: created.userAvatar,
      rating: created.rating,
      comment: created.comment,
      productImage: created.productImage || created.product?.mainImage || '',
      isActive: created.isActive,
      createdAt: created.createdAt.toISOString(),
      product: created.product,
    };
  }
}
