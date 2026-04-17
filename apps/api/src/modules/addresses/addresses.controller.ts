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
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RequestUser } from '../../common/interfaces/request-user.interface';
import { AddressesService } from './addresses.service';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto';

@ApiTags('addresses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('addresses')
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  @Get('customer/:customerId')
  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR, RoleCode.CUSTOMER)
  findByCustomer(@Param('customerId') customerId: string) {
    return this.addressesService.findByCustomer(customerId);
  }

  @Get(':id')
  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR, RoleCode.CUSTOMER)
  findOne(@Param('id') id: string) {
    return this.addressesService.findOne(id);
  }

  @Post()
  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR, RoleCode.CUSTOMER)
  create(@Body() dto: CreateAddressDto, @CurrentUser() user: RequestUser) {
    return this.addressesService.create(dto, user.id);
  }

  @Patch(':id')
  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR, RoleCode.CUSTOMER)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateAddressDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.addressesService.update(id, dto, user.id);
  }

  @Delete(':id')
  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR)
  remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.addressesService.softDelete(id, user.id);
  }
}
