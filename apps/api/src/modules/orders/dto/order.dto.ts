import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { CaptureMethod, OrderOrigin, OrderStatus } from '@prisma/client';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class OrderItemInputDto {
  @IsString()
  productId!: string;

  @IsString()
  packagingId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class OrdersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: OrderStatus })
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerId?: string;
}

export class CreateOrderDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerFirstName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerLastName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerWhatsapp?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerEmail?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deliveryAddressId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  requestedDeliveryAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deliverySlot?: string;

  @ApiPropertyOptional({ enum: OrderOrigin })
  @IsOptional()
  @IsEnum(OrderOrigin)
  origin?: OrderOrigin;

  @ApiPropertyOptional({ enum: CaptureMethod })
  @IsOptional()
  @IsEnum(CaptureMethod)
  captureMethod?: CaptureMethod;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  internalNotes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sourceReference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deliveryName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deliveryPhone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deliveryLine1?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deliveryLine2?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deliveryNeighborhood?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deliveryCity?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deliveryState?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deliveryReferences?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];
}

export class UpdateOrderDto extends PartialType(CreateOrderDto) {
  @ApiPropertyOptional({ enum: OrderStatus })
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;
}

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status!: OrderStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
