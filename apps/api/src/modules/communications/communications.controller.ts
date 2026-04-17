import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RequestUser } from '../../common/interfaces/request-user.interface';
import {
  ContactLogQueryDto,
  CreateContactLogDto,
  CreateFollowUpTaskDto,
  FollowUpQueryDto,
  UpdateFollowUpTaskDto,
} from './dto/communications.dto';
import { CommunicationsService } from './communications.service';

@ApiTags('communications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Roles(RoleCode.ADMIN, RoleCode.OPERATOR)
@Controller('communications')
export class CommunicationsController {
  constructor(private readonly communicationsService: CommunicationsService) {}

  @Get('contact-logs')
  findContactLogs(@Query() query: ContactLogQueryDto) {
    return this.communicationsService.findContactLogs(query);
  }

  @Post('contact-logs')
  createContactLog(
    @Body() dto: CreateContactLogDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.communicationsService.createContactLog(dto, user.id);
  }

  @Get('follow-up-tasks')
  findFollowUps(@Query() query: FollowUpQueryDto) {
    return this.communicationsService.findFollowUps(query);
  }

  @Post('follow-up-tasks')
  createFollowUp(
    @Body() dto: CreateFollowUpTaskDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.communicationsService.createFollowUp(dto, user.id);
  }

  @Patch('follow-up-tasks/:id')
  updateFollowUp(
    @Param('id') id: string,
    @Body() dto: UpdateFollowUpTaskDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.communicationsService.updateFollowUp(id, dto, user.id);
  }
}
