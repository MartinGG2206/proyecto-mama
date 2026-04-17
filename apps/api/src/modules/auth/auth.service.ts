import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { RoleCode } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { normalizeWhatsapp } from '@anita-platform/shared-utils';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import {
  AdminLoginDto,
  CustomerLoginDto,
  CustomerRegisterDto,
  RefreshTokenDto,
} from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  async adminLogin(dto: AdminLoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user || user.deletedAt || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const matches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.issueTokens({
      sub: user.id,
      email: user.email,
      role: user.role.code,
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        refreshTokenHash: await bcrypt.hash(tokens.refreshToken, 10),
      },
    });

    await this.auditService.record({
      actorUserId: user.id,
      action: 'AUTH_LOGIN',
      entityType: 'User',
      entityId: user.id,
      source: 'admin-login',
      afterData: { role: user.role.code },
    });

    return {
      ...tokens,
      role: user.role.code,
      userId: user.id,
    };
  }

  async customerRegister(dto: CustomerRegisterDto) {
    const whatsapp = normalizeWhatsapp(dto.whatsapp);
    const existingCustomer = await this.prisma.customer.findUnique({
      where: { whatsapp },
    });

    const customer = existingCustomer
      ? await this.prisma.customer.update({
          where: { id: existingCustomer.id },
          data: {
            firstName: dto.firstName ?? existingCustomer.firstName,
            lastName: dto.lastName ?? existingCustomer.lastName,
            whatsapp,
            deletedAt: null,
            passwordHash: null,
            isActive: true,
            updatedBy: 'customer-register',
          },
        })
      : await this.prisma.customer.create({
          data: {
            whatsapp,
            firstName: dto.firstName ?? 'Cliente',
            lastName: dto.lastName,
            createdBy: 'customer-register',
          },
        });

    const accessToken = await this.jwtService.signAsync({
      sub: customer.id,
      role: RoleCode.CUSTOMER,
      customerId: customer.id,
    });

    await this.auditService.record({
      actorCustomerId: customer.id,
      action: 'CUSTOMER_REGISTER',
      entityType: 'Customer',
      entityId: customer.id,
      source: 'customer-whatsapp-register',
    });

    return {
      accessToken,
      role: RoleCode.CUSTOMER,
      userId: customer.id,
      customerId: customer.id,
    };
  }

  async customerLogin(dto: CustomerLoginDto) {
    const whatsapp = normalizeWhatsapp(dto.whatsapp);
    const customer = await this.prisma.customer.findUnique({
      where: { whatsapp },
    });

    if (
      !customer ||
      customer.deletedAt ||
      !customer.isActive
    ) {
      throw new UnauthorizedException('No encontramos una cuenta con ese WhatsApp');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: customer.id,
      role: RoleCode.CUSTOMER,
      customerId: customer.id,
    });

    await this.auditService.record({
      actorCustomerId: customer.id,
      action: 'CUSTOMER_LOGIN',
      entityType: 'Customer',
      entityId: customer.id,
      source: 'customer-whatsapp-login',
    });

    return {
      accessToken,
      role: RoleCode.CUSTOMER,
      userId: customer.id,
      customerId: customer.id,
    };
  }

  async refresh(dto: RefreshTokenDto) {
    const payload = await this.jwtService.verifyAsync<{
      sub: string;
      role: RoleCode;
    }>(dto.refreshToken, {
      secret: this.configService.get<string>('JWT_SECRET', 'super-secret-key'),
    });

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: { role: true },
    });

    if (!user?.refreshTokenHash) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const matches = await bcrypt.compare(
      dto.refreshToken,
      user.refreshTokenHash,
    );
    if (!matches) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokens = await this.issueTokens({
      sub: user.id,
      email: user.email,
      role: user.role.code,
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        refreshTokenHash: await bcrypt.hash(tokens.refreshToken, 10),
      },
    });

    return {
      ...tokens,
      role: user.role.code,
      userId: user.id,
    };
  }

  async me(userId: string, role: RoleCode) {
    if (role === RoleCode.CUSTOMER) {
      return this.prisma.customer.findUnique({
        where: { id: userId },
        include: {
          addresses: { where: { deletedAt: null } },
          orders: {
            where: { deletedAt: null },
            orderBy: { createdAt: 'desc' },
            include: { items: true, payments: true },
          },
        },
      });
    }

    return this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });
  }

  private async issueTokens(payload: {
    sub: string;
    email?: string;
    role: RoleCode;
  }) {
    const accessToken = await this.jwtService.signAsync(payload);
    const refreshToken = await this.jwtService.signAsync(payload, {
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
    });

    return { accessToken, refreshToken };
  }
}
