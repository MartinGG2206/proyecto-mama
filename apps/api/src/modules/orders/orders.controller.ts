import {
  Body,
  Controller,
  Delete,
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
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RequestUser } from '../../common/interfaces/request-user.interface';
import {
  CreateOrderDto,
  OrdersQueryDto,
  UpdateOrderDto,
  UpdateOrderStatusDto,
} from './dto/order.dto';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR)
  @Get()
  findAll(@Query() query: OrdersQueryDto) {
    return this.ordersService.findAll(query);
  }

  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR, RoleCode.CUSTOMER)
  @Get('my/list')
  myOrders(@CurrentUser() user: RequestUser) {
    return this.ordersService.myOrders(user.customerId ?? user.id);
  }

  @Public()
  @Get('tracking/:id')
  findTracking(@Param('id') id: string) {
    return this.ordersService.findPublicTracking(id);
  }

  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR, RoleCode.CUSTOMER)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ordersService.findOne(id);
  }

  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR, RoleCode.CUSTOMER)
  @Post()
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: RequestUser) {
    return this.ordersService.create(dto, user);
  }

  @Roles(RoleCode.ADMIN)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateOrderDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.ordersService.update(id, dto, user);
  }

  @Public()
  @Post('public')
  createPublic(@Body() dto: CreateOrderDto) {
    return this.ordersService.create(dto);
  }

  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR)
  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.ordersService.updateStatus(id, dto, user.id);
  }

  @Roles(RoleCode.ADMIN, RoleCode.OPERATOR, RoleCode.CUSTOMER)
  @Post(':id/reorder')
  reorder(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.ordersService.reorder(id, user);
  }

  @Roles(RoleCode.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.ordersService.softDelete(id, user.id);
  }
}
