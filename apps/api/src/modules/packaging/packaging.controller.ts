import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RequestUser } from '../../common/interfaces/request-user.interface';
import { CreatePackagingDto, UpdatePackagingDto } from './dto/packaging.dto';
import { PackagingService } from './packaging.service';

@ApiTags('packaging')
@Controller('packaging')
export class PackagingController {
  constructor(private readonly packagingService: PackagingService) {}

  @Public()
  @Get('product/:productId')
  findByProduct(@Param('productId') productId: string) {
    return this.packagingService.findByProduct(productId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR)
  @Post()
  create(@Body() dto: CreatePackagingDto, @CurrentUser() user: RequestUser) {
    return this.packagingService.create(dto, user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePackagingDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.packagingService.update(id, dto, user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.packagingService.softDelete(id, user.id);
  }
}
