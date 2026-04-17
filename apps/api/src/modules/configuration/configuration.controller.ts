import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RequestUser } from '../../common/interfaces/request-user.interface';
import { UpdateBusinessConfigurationDto } from './dto/configuration.dto';
import { ConfigurationService } from './configuration.service';

@ApiTags('configuration')
@Controller('configuration')
export class ConfigurationController {
  constructor(private readonly configurationService: ConfigurationService) {}

  @Public()
  @Get('public')
  getPublic() {
    return this.configurationService.getConfiguration();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR)
  @Get()
  getConfiguration() {
    return this.configurationService.getConfiguration();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Roles(RoleCode.ADMIN)
  @Patch()
  update(
    @Body() dto: UpdateBusinessConfigurationDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.configurationService.update(dto, user.id);
  }
}
