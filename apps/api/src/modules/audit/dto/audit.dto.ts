import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class AuditQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entityType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entityId?: string;
}

export interface RecordAuditInput {
  actorUserId?: string;
  actorCustomerId?: string;
  action: string;
  entityType: string;
  entityId: string;
  route?: string;
  httpMethod?: string;
  source?: string;
  beforeData?: unknown;
  afterData?: unknown;
  metadata?: unknown;
}
