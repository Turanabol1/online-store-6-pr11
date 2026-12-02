import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RequestIdService } from '../shared/request-id.service.js';
import { CreateMaterialDto } from './dto/create-material.dto.js';
import { QueryMaterialsDto } from './dto/query-materials.dto.js';
import { UpdateMaterialDto } from './dto/update-material.dto.js';
import { MaterialEntity } from './entities/material.entity.js';
import { MaterialsService } from './materials.service.js';

@ApiTags('Будівельні матеріали')
@Controller('materials')
export class MaterialsController {
  private readonly logger = new Logger(MaterialsController.name);

  constructor(
    private readonly materialsService: MaterialsService,
    private readonly requestId: RequestIdService,
  ) {}

  @Get()
  @Header('X-API-Version', '1.0')
  @Header('X-Service-Status', 'operational')
  @ApiOperation({ summary: 'Отримати список будівельних матеріалів' })
  @ApiResponse({
    status: 200,
    description: 'Список матеріалів успішно отримано',
    type: [MaterialEntity],
  })
  @ApiResponse({ status: 400, description: 'Некоректні параметри пошуку або ліміту' })
  findAll(@Query() query: QueryMaterialsDto) {
    this.logger.log(
      `[req ${this.requestId.id}] GET /materials (limit: ${String(query.limit)}, тип: ${typeof query.limit})`,
    );
    return this.materialsService.findAll(query.search, query.limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Отримати будівельний матеріал за ідентифікатором' })
  @ApiParam({ name: 'id', description: 'UUID матеріалу', example: '3f1c2b8e-9a4d-4c1e-8b7a-2d5f6e7a8b9c' })
  @ApiResponse({ status: 200, description: 'Матеріал знайдено', type: MaterialEntity })
  @ApiResponse({ status: 404, description: 'Матеріал із таким ID не знайдено' })
  findOne(@Param('id') id: string) {
    this.logger.log(`[req ${this.requestId.id}] GET /materials/${id}`);
    return this.materialsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Створити новий будівельний матеріал (потрібен JWT)' })
  @ApiResponse({ status: 201, description: 'Матеріал успішно створено', type: MaterialEntity })
  @ApiResponse({ status: 400, description: 'Помилка валідації вхідних даних' })
  @ApiResponse({ status: 401, description: 'Відсутній або недійсний Bearer-токен' })
  @ApiResponse({ status: 403, description: 'Недостатньо прав для виконання операції' })
  create(@Body() createDto: CreateMaterialDto) {
    this.logger.log(`[req ${this.requestId.id}] POST /materials`);
    return this.materialsService.create(createDto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Частково оновити будівельний матеріал (потрібен JWT)' })
  @ApiParam({ name: 'id', description: 'UUID матеріалу' })
  @ApiResponse({ status: 200, description: 'Матеріал успішно оновлено', type: MaterialEntity })
  @ApiResponse({ status: 400, description: 'Помилка валідації вхідних даних' })
  @ApiResponse({ status: 401, description: 'Відсутній або недійсний Bearer-токен' })
  @ApiResponse({ status: 403, description: 'Недостатньо прав для виконання операції' })
  @ApiResponse({ status: 404, description: 'Матеріал із таким ID не знайдено' })
  update(@Param('id') id: string, @Body() updateDto: UpdateMaterialDto) {
    this.logger.log(`[req ${this.requestId.id}] PATCH /materials/${id}`);
    return this.materialsService.update(id, updateDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Видалити будівельний матеріал (потрібен JWT)' })
  @ApiParam({ name: 'id', description: 'UUID матеріалу' })
  @ApiResponse({ status: 204, description: 'Матеріал успішно видалено' })
  @ApiResponse({ status: 401, description: 'Відсутній або недійсний Bearer-токен' })
  @ApiResponse({ status: 403, description: 'Недостатньо прав для виконання операції' })
  @ApiResponse({ status: 404, description: 'Матеріал із таким ID не знайдено' })
  remove(@Param('id') id: string) {
    this.logger.log(`[req ${this.requestId.id}] DELETE /materials/${id}`);
    return this.materialsService.remove(id);
  }
}
