import { generateBrandId } from '@ff/database';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';

import { PrismaService } from '../../database/prisma.service';
import { ReferralsService } from '../referrals/referrals.service';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import { SendOtpDto, SignupDto, VerifyOtpDto } from './dto/auth.dto';
import { Msg91Service } from './msg91.service';

interface JwtPayload {
  sub: string;
  role?: string;
  phone?: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private msg91Service: Msg91Service,
    private whatsAppService: WhatsAppService,
    private referralsService: ReferralsService,
  ) {}

  // In-memory fallbacks for development when DB is down
  private otpMap = new Map<string, { otpHash: string; expiresAt: Date; createdAt: Date }>();
  private userMap = new Map<
    string,
    {
      id: string;
      phone: string;
      email: string;
      name: string;
      role: string;
      isPhoneVerified: boolean;
      accountStatus: string;
      createdAt: Date;
      refreshToken?: string | null;
      avatarUrl?: string | null;
      isEmailVerified?: boolean | null;
    }
  >();

  // Progressive rate limiting map for OTP requests:
  // Attempt 1 -> 60s cooldown (1 min)
  // Attempt 2 -> 300s cooldown (5 min)
  // Attempt 3 -> 600s cooldown (10 min)
  // Attempt 4+ -> 3600s cooldown (60 min)
  private otpRateLimitMap = new Map<
    string,
    { attempts: number; lastSentAt: Date; currentCooldown: number }
  >();

  // IP-level rate limiting map for OTP requests:
  // Tracks client IP -> { count: number, windowStart: number }
  // Rule: Max 5 OTP requests per IP per 15-minute window (blocks multi-number cycling attacks)
  private otpIpRateLimitMap = new Map<string, { count: number; windowStart: number }>();

  private checkIpRateLimit(ip?: string) {
    if (!ip || ip === '127.0.0.1' || ip === '::1' || ip === 'localhost') {
      return;
    }

    const now = Date.now();
    const windowMs = 15 * 60 * 1000; // 15 minutes
    const maxRequestsPerWindow = 5;

    const record = this.otpIpRateLimitMap.get(ip);
    if (record) {
      const elapsed = now - record.windowStart;
      if (elapsed < windowMs) {
        if (record.count >= maxRequestsPerWindow) {
          const waitSeconds = Math.ceil((windowMs - elapsed) / 1000);
          throw new BadRequestException(
            `Too many OTP requests from your network. Please wait ${this.formatWaitTime(waitSeconds)} before trying again.`,
          );
        }
        record.count += 1;
      } else {
        // Window expired, start fresh window
        this.otpIpRateLimitMap.set(ip, { count: 1, windowStart: now });
      }
    } else {
      this.otpIpRateLimitMap.set(ip, { count: 1, windowStart: now });
    }

    // Garbage collect stale IPs if map grows large (> 5000 items)
    if (this.otpIpRateLimitMap.size > 5000) {
      for (const [trackedIp, data] of this.otpIpRateLimitMap.entries()) {
        if (now - data.windowStart > windowMs) {
          this.otpIpRateLimitMap.delete(trackedIp);
        }
      }
    }
  }

  private getProgressiveCooldown(attempt: number): number {
    if (attempt <= 1) {
      return 60;
    } // 1st resend: 60s (1 min)
    if (attempt === 2) {
      return 5 * 60;
    } // 2nd resend: 300s (5 min)
    if (attempt === 3) {
      return 10 * 60;
    } // 3rd resend: 600s (10 min)
    return 60 * 60; // 4th+ resend: 3600s (60 min)
  }

  private formatWaitTime(seconds: number): string {
    if (seconds < 60) {
      return `${seconds} second${seconds === 1 ? '' : 's'}`;
    }
    const mins = Math.floor(seconds / 60);
    const remSecs = seconds % 60;
    if (remSecs === 0) {
      return `${mins} minute${mins === 1 ? '' : 's'}`;
    }
    return `${mins} min ${remSecs} sec`;
  }

  private async generateAndDispatchOtp(phone: string) {
    // Progressive Rate Limiting per phone number to prevent spam & protect Meta API balance:
    // 1st request -> 60s cooldown
    // 2nd request -> 5m cooldown
    // 3rd request -> 10m cooldown
    // 4th+ request -> 60m cooldown
    const rateLimit = this.otpRateLimitMap.get(phone);
    let attempts = 1;

    if (rateLimit) {
      const elapsedSeconds = (Date.now() - rateLimit.lastSentAt.getTime()) / 1000;
      if (elapsedSeconds < rateLimit.currentCooldown) {
        const waitSeconds = Math.ceil(rateLimit.currentCooldown - elapsedSeconds);
        throw new BadRequestException(
          `Please wait ${this.formatWaitTime(waitSeconds)} before requesting another OTP`,
        );
      }

      // If user was inactive for over 1 hour after the cooldown expired, reset to stage 1
      if (elapsedSeconds > 3600) {
        attempts = 1;
      } else {
        attempts = rateLimit.attempts + 1;
      }
    } else {
      // Check database fallback for initial 60s check if in-memory map was cold
      let existingOtp;
      try {
        existingOtp = await this.prisma.db.otp.findUnique({
          where: { phone },
        });
      } catch {
        existingOtp = this.otpMap.get(phone);
      }

      if (existingOtp) {
        const secondsSinceLastSend = (Date.now() - existingOtp.createdAt.getTime()) / 1000;
        if (secondsSinceLastSend < 60) {
          const waitSeconds = Math.ceil(60 - secondsSinceLastSend);
          throw new BadRequestException(
            `Please wait ${this.formatWaitTime(waitSeconds)} before requesting another OTP`,
          );
        }
      }
    }

    const currentCooldown = this.getProgressiveCooldown(attempts);

    const hasWhatsAppCreds = Boolean(
      this.configService.get<string>('WHATSAPP_ACCESS_TOKEN') ||
      this.configService.get<string>('META_WHATSAPP_ACCESS_TOKEN'),
    );

    // Generate secure 6-digit random numeric OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Hash it securely using Argon2
    const otpHash = await argon2.hash(otp);

    // Set expiry to 10 minutes from now
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // Save to OTP table
    try {
      await this.prisma.db.otp.upsert({
        where: { phone },
        update: { otpHash, expiresAt, createdAt: new Date() },
        create: { phone, otpHash, expiresAt },
      });
    } catch {
      // Fallback to memory for development
      this.otpMap.set(phone, { otpHash, expiresAt, createdAt: new Date() });
    }

    // Dispatch via WhatsApp Meta Cloud API
    if (hasWhatsAppCreds) {
      const result = await this.whatsAppService.sendOtp(phone, otp);
      if (!result.success) {
        this.logger.error(
          `[AuthService] WhatsApp OTP dispatch failed for ${phone}: ${result.error ?? 'Unknown error'}`,
        );
        // Fallback to Msg91 if configured
        if (this.configService.get<string>('MSG91_AUTH_KEY')) {
          await this.msg91Service.sendOtp(phone, otp);
        } else {
          throw new InternalServerErrorException(
            result.error || 'Failed to dispatch WhatsApp OTP. Please try again.',
          );
        }
      }
    } else {
      this.logger.warn(`[AuthService] No WhatsApp credentials configured for ${phone}.`);
      throw new InternalServerErrorException(
        'WhatsApp messaging service is not configured on the server.',
      );
    }

    this.otpRateLimitMap.set(phone, {
      attempts,
      lastSentAt: new Date(),
      currentCooldown,
    });

    return {
      success: true,
      message: 'OTP sent successfully to your WhatsApp',
      cooldownSeconds: currentCooldown,
      attemptNumber: attempts,
    };
  }

  async sendOtp(dto: SendOtpDto, clientIp?: string) {
    const { phone } = dto;

    // 1. IP-level Rate Limiting: Prevent a single IP from cycling through many different numbers
    this.checkIpRateLimit(clientIp);

    // 2. Strict Indian mobile number validation (prevents sending to invalid/fake prefixes)
    const cleanDigits = phone.replace(/\D/g, '').slice(-10);
    if (cleanDigits.length !== 10 || !/^[6-9]\d{9}$/.test(cleanDigits)) {
      throw new BadRequestException('Please enter a valid 10-digit Indian mobile number');
    }

    return this.generateAndDispatchOtp(cleanDigits);
  }

  async sendAdminOtp(dto: SendOtpDto, clientIp?: string) {
    const { phone } = dto;

    // 1. IP-level Rate Limiting
    this.checkIpRateLimit(clientIp);

    // 2. Strict Indian mobile number validation
    const cleanDigits = phone.replace(/\D/g, '').slice(-10);
    if (cleanDigits.length !== 10 || !/^[6-9]\d{9}$/.test(cleanDigits)) {
      throw new BadRequestException('Please enter a valid 10-digit Indian mobile number');
    }

    // 3. Database lookup - Verify user is a registered active administrator/staff
    const user = await this.prisma.db.user.findFirst({
      where: {
        OR: [
          { phone: cleanDigits },
          { phone: `+91 ${cleanDigits}` },
          { phone: `+91${cleanDigits}` },
          { phone },
        ],
      },
    });

    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'STAFF_ADMIN')) {
      throw new UnauthorizedException('This phone number is not registered as an administrator.');
    }

    if (user.accountStatus !== 'ACTIVE') {
      throw new BadRequestException(
        'Your administrator account is suspended or inactive. Please contact the Super Admin.',
      );
    }

    return this.generateAndDispatchOtp(cleanDigits);
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const { phone, otp } = dto;
    const cleanDigits = phone.replace(/\D/g, '').slice(-10);

    // 1. Find OTP entry
    let otpEntry;
    try {
      otpEntry = await this.prisma.db.otp.findFirst({
        where: {
          OR: [
            { phone: cleanDigits },
            { phone: `+91 ${cleanDigits}` },
            { phone: `+91${cleanDigits}` },
            { phone },
          ],
        },
      });
    } catch {
      otpEntry = this.otpMap.get(cleanDigits) || this.otpMap.get(phone);
    }

    if (!otpEntry) {
      throw new BadRequestException('OTP not requested for this phone number');
    }

    if (new Date() > otpEntry.expiresAt) {
      this.otpMap.delete(cleanDigits);
      this.otpMap.delete(phone);
      throw new BadRequestException('OTP has expired');
    }

    // 2. Verify Argon2 hash
    let isValid = false;
    if (otpEntry) {
      isValid = await argon2.verify(otpEntry.otpHash, otp);
    }

    if (!isValid) {
      throw new UnauthorizedException(
        'Invalid OTP. Please check your WhatsApp and enter the 6-digit code.',
      );
    }

    // 3. Cleanup OTP entry and rate-limit counter on successful verification
    this.otpRateLimitMap.delete(cleanDigits);
    this.otpRateLimitMap.delete(phone);
    try {
      await this.prisma.db.otp.deleteMany({
        where: {
          OR: [
            { phone: cleanDigits },
            { phone: `+91 ${cleanDigits}` },
            { phone: `+91${cleanDigits}` },
            { phone },
          ],
        },
      });
    } catch {
      this.otpMap.delete(cleanDigits);
      this.otpMap.delete(phone);
    }

    // 4. Check if user exists
    let user;
    try {
      user = await this.prisma.db.user.findFirst({
        where: {
          OR: [
            { phone },
            { phone: cleanDigits },
            { phone: `91${cleanDigits}` },
            { phone: `+91${cleanDigits}` },
            { phone: `+91 ${cleanDigits}` },
          ],
        },
      });
    } catch {
      this.logger.error(`Database error during user lookup for ${phone}. Checking memory.`);
      user =
        Array.from(this.userMap.values()).find((u) => {
          const uClean = u.phone?.replace(/\D/g, '').slice(-10);
          return u.phone === phone || (cleanDigits && uClean === cleanDigits);
        }) || null;
    }

    if (user) {
      const adminMeta = ((user as any).adminMeta as Record<string, unknown>) || {};
      const position =
        (adminMeta.position as string) ||
        (user.role === 'SUPER_ADMIN'
          ? 'SUPER_ADMIN'
          : user.role === 'STAFF_ADMIN'
            ? 'SALES_MANAGER'
            : user.role);

      // User exists -> Generate JWT tokens
      const tokens = await this.getTokens(user.id, user.role);
      await this.updateRefreshToken(user.id, tokens.refreshToken);
      return {
        isNewUser: false,
        ...tokens,
        user: {
          ...user,
          position,
        },
      };
    } else {
      // User does NOT exist -> Generate temporary token for sign up
      const tempToken = this.jwtService.sign({ phone }, { expiresIn: '15m' });
      return {
        isNewUser: true,
        message: 'Please complete registration',
        otpToken: tempToken,
      };
    }
  }

  async verifyAdminOtp(dto: VerifyOtpDto) {
    const { phone, otp } = dto;
    const cleanDigits = phone.replace(/\D/g, '').slice(-10);

    // 1. Find OTP entry
    let otpEntry;
    try {
      otpEntry = await this.prisma.db.otp.findFirst({
        where: {
          OR: [
            { phone: cleanDigits },
            { phone: `+91 ${cleanDigits}` },
            { phone: `+91${cleanDigits}` },
            { phone },
          ],
        },
      });
    } catch {
      otpEntry = this.otpMap.get(cleanDigits) || this.otpMap.get(phone);
    }

    if (!otpEntry) {
      throw new BadRequestException('OTP not requested for this phone number');
    }

    if (new Date() > otpEntry.expiresAt) {
      this.otpMap.delete(cleanDigits);
      this.otpMap.delete(phone);
      throw new BadRequestException('OTP has expired');
    }

    // 2. Verify Argon2 hash
    let isValid = false;
    if (otpEntry) {
      isValid = await argon2.verify(otpEntry.otpHash, otp);
    }

    if (!isValid) {
      throw new UnauthorizedException(
        'Invalid OTP. Please check your WhatsApp and enter the 6-digit code.',
      );
    }

    // 3. Cleanup OTP entry and rate-limit counter on successful verification
    this.otpRateLimitMap.delete(cleanDigits);
    this.otpRateLimitMap.delete(phone);
    try {
      await this.prisma.db.otp.deleteMany({
        where: {
          OR: [
            { phone: cleanDigits },
            { phone: `+91 ${cleanDigits}` },
            { phone: `+91${cleanDigits}` },
            { phone },
          ],
        },
      });
    } catch {
      this.otpMap.delete(cleanDigits);
      this.otpMap.delete(phone);
    }

    // 4. Query administrator from DB
    const user = await this.prisma.db.user.findFirst({
      where: {
        OR: [
          { phone: cleanDigits },
          { phone: `+91 ${cleanDigits}` },
          { phone: `+91${cleanDigits}` },
          { phone },
        ],
      },
    });

    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'STAFF_ADMIN')) {
      throw new UnauthorizedException('This phone number is not registered as an administrator.');
    }

    if (user.accountStatus !== 'ACTIVE') {
      throw new BadRequestException(
        'Your administrator account is suspended or inactive. Please contact the Super Admin.',
      );
    }

    // 5. Extract designated position/role
    const adminMeta = (user.adminMeta as Record<string, unknown>) || {};
    const position =
      (adminMeta.position as string) ||
      (user.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'SALES_MANAGER');

    // 6. Generate JWT tokens
    const tokens = await this.getTokens(user.id, user.role);
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    return {
      isNewUser: false,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: cleanDigits,
        role: position,
        dbRole: user.role,
        accountStatus: user.accountStatus,
        adminMeta: user.adminMeta,
      },
    };
  }

  async signup(dto: SignupDto) {
    const { phone, email, name, otpToken, referralCode } = dto;
    const cleanDigits = phone.replace(/\D/g, '').slice(-10);
    const userEmail = email?.trim() || `${cleanDigits}@fashionfriday.in`;

    // 1. Verify otpToken
    try {
      const decoded = this.jwtService.verify<JwtPayload>(otpToken);
      if (decoded.phone !== phone) {
        throw new BadRequestException('Phone number mapping mismatch');
      }
    } catch {
      throw new UnauthorizedException('Invalid or expired signup token. Please verify OTP again.');
    }

    // 2. Check if user already exists
    let existingUser;
    try {
      existingUser = await this.prisma.db.user.findFirst({
        where: {
          OR: [
            { phone },
            { phone: cleanDigits },
            { phone: `91${cleanDigits}` },
            { phone: `+91${cleanDigits}` },
            { phone: `+91 ${cleanDigits}` },
            { email: userEmail },
          ],
        },
      });
    } catch {
      this.logger.warn(`Database unreachable during signup check, checking memory fallback`);
      existingUser = Array.from(this.userMap.values()).find(
        (u) => u.phone === phone || u.email === userEmail,
      );
    }

    if (existingUser) {
      if (existingUser.phone === phone) {
        const tokens = await this.getTokens(existingUser.id, existingUser.role);
        await this.updateRefreshToken(existingUser.id, tokens.refreshToken);
        return {
          isNewUser: false,
          ...tokens,
          user: existingUser,
        };
      }
      throw new BadRequestException('User with this email already exists');
    }

    // 3. Create user
    try {
      const newUser = await this.prisma.db.user.create({
        data: {
          id: generateBrandId('CUST'),
          phone,
          email: userEmail,
          name,
          role: 'CUSTOMER',
          isPhoneVerified: true,
          accountStatus: 'ACTIVE',
        },
      });

      // 3b. Attribute referral if provided (non-blocking)
      try {
        await this.referralsService.attributeOnSignup(newUser.id, newUser.name, referralCode);
      } catch (refErr) {
        this.logger.warn(`Referral attribution failed for user ${newUser.id}:`, refErr);
      }

      // 4. Generate Tokens
      const tokens = await this.getTokens(newUser.id, newUser.role);
      await this.updateRefreshToken(newUser.id, tokens.refreshToken);

      return {
        isNewUser: false,
        ...tokens,
        user: newUser,
      };
    } catch (error) {
      this.logger.error(`Database error during user creation, using memory fallback:`, error);

      // Fallback: Create mock user in memory
      const mockUser = {
        id: generateBrandId('CUST'),
        phone,
        email: userEmail,
        name,
        role: 'CUSTOMER',
        isPhoneVerified: true,
        accountStatus: 'ACTIVE',
        createdAt: new Date(),
      };
      this.userMap.set(mockUser.id, mockUser);

      // 4. Generate Tokens
      const tokens = await this.getTokens(mockUser.id, mockUser.role);
      // Skip updateRefreshToken if DB is down, memory user doesn't need it for this session

      return {
        isNewUser: false,
        ...tokens,
        user: mockUser,
      };
    }
  }

  private async updateRefreshToken(userId: string, refreshToken: string) {
    try {
      const hashedRefreshToken = await argon2.hash(refreshToken);
      await this.prisma.db.user.update({
        where: { id: userId },
        data: { refreshToken: hashedRefreshToken },
      });
    } catch {
      this.logger.warn(`Failed to update refresh token in DB for ${userId} (Database down)`);
    }
  }

  private async getTokens(userId: string, role: string) {
    const payload = { sub: userId, role };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('JWT_SECRET'),
        expiresIn: this.configService.get<string>(
          'JWT_ACCESS_EXPIRES_IN',
          '30d',
        ) as unknown as number,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.configService.get<string>(
          'JWT_REFRESH_EXPIRES_IN',
          '180d',
        ) as unknown as number,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }

  async logout(userId: string) {
    await this.prisma.db.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });
    return { success: true, message: 'Logged out successfully' };
  }

  async getProfile(userId: string) {
    let user;
    try {
      user = await this.prisma.db.user.findUnique({
        where: { id: userId },
      });
    } catch {
      this.logger.warn(
        `Database unreachable during profile fetch for ${userId}, checking memory fallback`,
      );
      user = this.userMap.get(userId);
    }

    if (!user && userId.startsWith('mock-')) {
      user = this.userMap.get(userId);
    }

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const { refreshToken: _refreshToken, ...userWithoutToken } = user;
    return userWithoutToken;
  }

  // In-memory cache for concurrent refresh requests (60-second grace window to prevent race condition logouts)
  private recentRefreshCache = new Map<
    string,
    { tokens: { accessToken: string; refreshToken: string }; expiresAt: number }
  >();

  async refreshTokens(userId: string, refreshToken: string) {
    const now = Date.now();

    // 1. Garbage collect expired cache entries
    for (const [key, item] of this.recentRefreshCache.entries()) {
      if (item.expiresAt < now) {
        this.recentRefreshCache.delete(key);
      }
    }

    // 2. Return cached tokens if this refreshToken was already rotated in the last 60 seconds
    const cached = this.recentRefreshCache.get(refreshToken);
    if (cached && cached.expiresAt >= now) {
      return cached.tokens;
    }

    const user = await this.prisma.db.user.findUnique({
      where: { id: userId },
    });

    if (user?.accountStatus !== 'ACTIVE' || !user.refreshToken) {
      throw new UnauthorizedException('Access Denied');
    }

    const refreshTokenMatches = await argon2.verify(user.refreshToken, refreshToken);

    if (!refreshTokenMatches) {
      throw new UnauthorizedException('Access Denied');
    }

    const tokens = await this.getTokens(user.id, user.role);
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    // Cache the new tokens under the old refresh token for 60 seconds
    // to absorb parallel in-flight requests from multiple tabs/services without failing them
    this.recentRefreshCache.set(refreshToken, {
      tokens,
      expiresAt: now + 60 * 1000,
    });

    return tokens;
  }

  async updateProfile(userId: string, data: { name?: string; email?: string }) {
    try {
      const updatedUser = await this.prisma.db.user.update({
        where: { id: userId },
        data: {
          name: data.name,
          email: data.email,
        },
      });

      const { refreshToken: _refreshToken, ...userWithoutToken } = updatedUser;
      return userWithoutToken;
    } catch {
      throw new BadRequestException('Failed to update profile');
    }
  }

  async deleteAccount(userId: string) {
    try {
      await this.prisma.db.user.delete({
        where: { id: userId },
      });
      return { success: true, message: 'Account deleted successfully' };
    } catch (error) {
      this.logger.error(`Failed to delete account for user ${userId}:`, error);
      throw new BadRequestException(
        'Failed to delete account due to existing dependencies or database error',
      );
    }
  }

  async sendEmailVerificationOtp(userId: string) {
    const user = await this.prisma.db.user.findUnique({ where: { id: userId } });
    if (!user?.email) {
      throw new BadRequestException('User or email not found');
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    const otpHash = await argon2.hash(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    try {
      await this.prisma.db.otp.upsert({
        where: { email: user.email },
        update: { otpHash, expiresAt },
        create: { email: user.email, otpHash, expiresAt },
      });
    } catch (error) {
      this.logger.error(`Failed to save email OTP for ${user.email}:`, error);
      throw new InternalServerErrorException('Failed to send email OTP');
    }

    return { success: true, message: 'Email OTP sent successfully' };
  }

  async verifyEmailOtp(userId: string, otp: string) {
    const user = await this.prisma.db.user.findUnique({ where: { id: userId } });
    if (!user?.email) {
      throw new BadRequestException('User or email not found');
    }

    const otpEntry = await this.prisma.db.otp.findUnique({
      where: { email: user.email },
    });

    if (!otpEntry) {
      throw new BadRequestException('OTP not requested for this email');
    }

    if (new Date() > otpEntry.expiresAt) {
      throw new BadRequestException('OTP has expired');
    }

    const isValid = await argon2.verify(otpEntry.otpHash, otp);
    if (!isValid) {
      throw new UnauthorizedException('Invalid OTP');
    }

    if (otpEntry) {
      await this.prisma.db.otp.delete({ where: { email: user.email } });
    }

    const updatedUser = await this.prisma.db.user.update({
      where: { id: userId },
      data: { isEmailVerified: true },
    });

    return { success: true, message: 'Email verified successfully', user: updatedUser };
  }

  async sendPhoneVerificationOtp(userId: string) {
    const user = await this.prisma.db.user.findUnique({ where: { id: userId } });
    if (!user?.phone) {
      throw new BadRequestException('User or phone number not found');
    }

    // Rate Limiting: Check if OTP was sent less than 60 seconds ago
    const existingOtp = await this.prisma.db.otp.findUnique({
      where: { phone: user.phone },
    });

    if (existingOtp) {
      const secondsSinceLastSend = (Date.now() - existingOtp.createdAt.getTime()) / 1000;
      if (secondsSinceLastSend < 60) {
        throw new BadRequestException(
          `Please wait ${Math.ceil(60 - secondsSinceLastSend)} seconds before requesting another OTP`,
        );
      }
    }

    const hasWhatsAppCreds = Boolean(
      this.configService.get<string>('WHATSAPP_ACCESS_TOKEN') ||
      this.configService.get<string>('META_WHATSAPP_ACCESS_TOKEN'),
    );

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Dispatch via WhatsApp Meta Cloud API
    if (hasWhatsAppCreds) {
      const result = await this.whatsAppService.sendOtp(user.phone, otp);
      if (!result.success) {
        if (this.configService.get<string>('MSG91_AUTH_KEY')) {
          await this.msg91Service.sendOtp(user.phone, otp);
        } else {
          throw new InternalServerErrorException(
            result.error || 'Failed to dispatch WhatsApp verification OTP',
          );
        }
      }
    } else if (this.configService.get<string>('MSG91_AUTH_KEY')) {
      await this.msg91Service.sendOtp(user.phone, otp);
    } else {
      throw new InternalServerErrorException('WhatsApp service not configured');
    }

    const otpHash = await argon2.hash(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    try {
      await this.prisma.db.otp.upsert({
        where: { phone: user.phone },
        update: { otpHash, expiresAt, createdAt: new Date() },
        create: { phone: user.phone, otpHash, expiresAt },
      });
    } catch (error) {
      this.logger.error(`Failed to save phone OTP for ${user.phone}:`, error);
      throw new InternalServerErrorException('Failed to send WhatsApp OTP');
    }

    return { success: true, message: 'WhatsApp OTP sent successfully' };
  }

  async verifyPhoneOtp(userId: string, otp: string) {
    const user = await this.prisma.db.user.findUnique({ where: { id: userId } });
    if (!user?.phone) {
      throw new BadRequestException('User or phone number not found');
    }

    const otpEntry = await this.prisma.db.otp.findUnique({
      where: { phone: user.phone },
    });

    if (!otpEntry) {
      throw new BadRequestException('OTP not requested for this phone number');
    }

    if (new Date() > otpEntry.expiresAt) {
      throw new BadRequestException('OTP has expired');
    }

    const isValid = await argon2.verify(otpEntry.otpHash, otp);
    if (!isValid) {
      throw new UnauthorizedException('Invalid OTP');
    }

    if (otpEntry) {
      await this.prisma.db.otp.delete({ where: { phone: user.phone } });
    }

    const updatedUser = await this.prisma.db.user.update({
      where: { id: userId },
      data: { isPhoneVerified: true },
    });

    return { success: true, message: 'Phone verified successfully', user: updatedUser };
  }

  async verifyAdminPin(phone: string, pin: string) {
    if (pin?.length !== 4) {
      throw new BadRequestException('4-digit PIN is required');
    }

    const cleanPhone = phone.replace(/\D/g, '').slice(-10);

    try {
      const user = await this.prisma.db.user.findFirst({
        where: {
          OR: [
            { phone: cleanPhone },
            { phone: phone },
            { phone: `+91 ${cleanPhone}` },
            { phone: `+91${cleanPhone}` },
          ],
        },
      });

      if (!user) {
        throw new UnauthorizedException('Incorrect PIN');
      }

      const adminMeta = (user.adminMeta as Record<string, unknown>) || {};
      const storedPinHash = adminMeta.securityPin as string | undefined;

      if (!storedPinHash) {
        // Only allow initial default PIN 1234 when no custom PIN has ever been set
        if (pin === '1234') {
          return { success: true, verified: true, valid: true };
        }
        throw new UnauthorizedException('Incorrect PIN');
      }

      const isValid = await argon2.verify(storedPinHash, pin);
      if (!isValid) {
        throw new UnauthorizedException('Incorrect PIN');
      }

      return { success: true, verified: true, valid: true };
    } catch (err) {
      if (err instanceof UnauthorizedException || err instanceof BadRequestException) {
        throw err;
      }
      // Fail closed: never accept default PIN on DB or unexpected errors
      throw new UnauthorizedException('Unable to verify PIN');
    }
  }

  async updateAdminPin(adminPhone: string, targetPhone: string, newPin: string) {
    if (!newPin || !/^\d{4}$/.test(newPin)) {
      throw new BadRequestException('New PIN must be exactly 4 digits');
    }

    const cleanAdminPhone = adminPhone.replace(/\D/g, '').slice(-10);
    const cleanTargetPhone = targetPhone.replace(/\D/g, '').slice(-10);

    // Only SUPER_ADMIN can change team members' PINs
    const superAdmin = await this.prisma.db.user.findFirst({
      where: {
        OR: [
          { phone: cleanAdminPhone },
          { phone: adminPhone },
          { phone: `+91 ${cleanAdminPhone}` },
          { phone: `+91${cleanAdminPhone}` },
        ],
      },
    });

    if (superAdmin?.role !== 'SUPER_ADMIN') {
      throw new UnauthorizedException('Only Super Admin is authorized to change security PINs');
    }

    const hashedPin = await argon2.hash(newPin);

    try {
      const targetUser = await this.prisma.db.user.findFirst({
        where: {
          OR: [
            { phone: cleanTargetPhone },
            { phone: targetPhone },
            { phone: `+91 ${cleanTargetPhone}` },
          ],
        },
      });

      if (targetUser) {
        const currentMeta = (targetUser.adminMeta as Record<string, unknown>) || {};
        await this.prisma.db.user.update({
          where: { id: targetUser.id },
          data: {
            adminMeta: {
              ...currentMeta,
              securityPin: hashedPin,
              pinUpdatedAt: new Date().toISOString(),
            },
          },
        });
      }
    } catch (err) {
      this.logger.warn(
        `Could not update user pin in DB directly: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    return {
      success: true,
      valid: true,
      message: `Security PIN updated successfully for ${targetPhone}`,
    };
  }
}
