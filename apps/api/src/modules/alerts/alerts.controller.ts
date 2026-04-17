import {
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RequestUser } from '../../common/interfaces/request-user.interface';
import { AlertsQueryDto } from './dto/alert.dto';
import { AlertsService } from './alerts.service';

@ApiTags('alerts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Roles(RoleCode.ADMIN, RoleCode.OPERATOR)
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  findAll(@Query() query: AlertsQueryDto) {
    return this.alertsService.findAll(query);
  }

  @Patch(':id/resolve')
  resolve(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.alertsService.resolve(id, user.id);
  }

  @Patch('refresh/generated')
  refresh(@CurrentUser() user: RequestUser) {
    return this.alertsService.refreshOperationalAlerts(user.id);
  }
}
