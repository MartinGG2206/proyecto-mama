import { Injectable } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateBusinessConfigurationDto } from './dto/configuration.dto';

@Injectable()
export class ConfigurationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  getConfiguration() {
    return this.prisma.businessConfiguration.upsert({
      where: { singletonKey: 'default' },
      update: {},
      create: {
        singletonKey: 'default',
        businessName: 'Anita',
        businessWhatsapp: '',
      },
    });
  }

  async update(dto: UpdateBusinessConfigurationDto, actorId?: string) {
    const updated = await this.prisma.businessConfiguration.upsert({
      where: { singletonKey: 'default' },
      update: { ...dto, updatedBy: actorId },
      create: {
        singletonKey: 'default',
        businessName: dto.businessName ?? 'Anita',
        businessWhatsapp: dto.businessWhatsapp ?? '',
        businessEmail: dto.businessEmail,
        businessAddress: dto.businessAddress,
        deliveryCapacityPerDay: dto.deliveryCapacityPerDay ?? 50,
        defaultLeadTimeHours: dto.defaultLeadTimeHours ?? 24,
        lowStockThreshold: dto.lowStockThreshold ?? 10,
        lotExpiryAlertDays: dto.lotExpiryAlertDays ?? 7,
        allowGuestCheckout: dto.allowGuestCheckout ?? true,
        createdBy: actorId,
      },
    });
    await this.auditService.record({
      actorUserId: actorId,
      action: 'BUSINESS_CONFIGURATION_UPDATE',
      entityType: 'BusinessConfiguration',
      entityId: updated.id,
    });
    return updated;
  }
}
