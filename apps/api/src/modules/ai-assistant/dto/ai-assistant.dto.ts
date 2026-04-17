import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class ProductionSuggestionQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  productId?: string;
}
