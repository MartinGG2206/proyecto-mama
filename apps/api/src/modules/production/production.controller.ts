import {
  Body,
  Controller,
  Get,
  Param,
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
  AllocateLotToOrderDto,
  CreateIngredientDto,
  CreateIngredientLotDto,
  CreateProductionLotDto,
  IngredientLotsQueryDto,
  IngredientsQueryDto,
  ProductionLotsQueryDto,
  RecordLotConsumptionDto,
  RecordLotWasteDto,
} from './dto/production.dto';
import { ProductionService } from './production.service';

@ApiTags('production')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Roles(RoleCode.ADMIN, RoleCode.OPERATOR)
@Controller('production')
export class ProductionController {
  constructor(private readonly productionService: ProductionService) {}

  @Get('lots')
  findLots(@Query() query: ProductionLotsQueryDto) {
    return this.productionService.findLots(query);
  }

  @Get('ingredients')
  findIngredients(@Query() query: IngredientsQueryDto) {
    return this.productionService.findIngredients(query);
  }

  @Post('ingredients')
  createIngredient(
    @Body() dto: CreateIngredientDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.productionService.createIngredient(dto, user.id);
  }

  @Get('ingredient-lots')
  findIngredientLots(@Query() query: IngredientLotsQueryDto) {
    return this.productionService.findIngredientLots(query);
  }

  @Post('ingredient-lots')
  createIngredientLot(
    @Body() dto: CreateIngredientLotDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.productionService.createIngredientLot(dto, user.id);
  }

  @Get('lots/:id')
  findLot(@Param('id') id: string) {
    return this.productionService.findLot(id);
  }

  @Post('lots')
  createLot(
    @Body() dto: CreateProductionLotDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.productionService.createLot(dto, user.id);
  }

  @Post('consumptions')
  recordConsumption(
    @Body() dto: RecordLotConsumptionDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.productionService.recordConsumption(dto, user.id);
  }

  @Post('wastes')
  recordWaste(
    @Body() dto: RecordLotWasteDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.productionService.recordWaste(dto, user.id);
  }

  @Post('allocations')
  allocateToOrder(
    @Body() dto: AllocateLotToOrderDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.productionService.allocateToOrder(dto, user.id);
  }

  @Get('stock-summary')
  stockSummary() {
    return this.productionService.stockSummary();
  }

  @Get('ingredient-stock-summary')
  ingredientStockSummary() {
    return this.productionService.ingredientStockSummary();
  }
}
