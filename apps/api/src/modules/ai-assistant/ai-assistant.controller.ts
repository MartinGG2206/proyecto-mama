import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ProductionSuggestionQueryDto } from './dto/ai-assistant.dto';
import { AiAssistantService } from './ai-assistant.service';

@ApiTags('ai-assistant')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Roles(RoleCode.ADMIN, RoleCode.OPERATOR)
@Controller('ai-assistant')
export class AiAssistantController {
  constructor(private readonly aiAssistantService: AiAssistantService) {}

  @Get('production-suggestions')
  productionSuggestions(@Query() query: ProductionSuggestionQueryDto) {
    return this.aiAssistantService.productionSuggestions(query);
  }

  @Get('customer-classification')
  customerClassification() {
    return this.aiAssistantService.customerClassification();
  }

  @Get('daily-summary')
  dailySummary() {
    return this.aiAssistantService.dailyOperationalSummary();
  }
}
