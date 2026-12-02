import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SlugService } from '../shared/slug/slug.service.js';
import type { CreateMaterialDto } from './dto/create-material.dto.js';
import type { UpdateMaterialDto } from './dto/update-material.dto.js';
import { MaterialEntity } from './entities/material.entity.js';

@Injectable()
export class MaterialsService implements OnModuleInit {
  private readonly logger = new Logger(MaterialsService.name);

  constructor(
    @InjectRepository(MaterialEntity)
    private readonly repository: Repository<MaterialEntity>,
    private readonly slugService: SlugService,
  ) {}

  // Викликається, коли модуль повністю ініціалізовано: наповнюємо порожню БД стартовими даними
  async onModuleInit(): Promise<void> {
    const existing = await this.repository.count();
    if (existing > 0) {
      return;
    }

    const seeds = [
      {
        title: 'Цемент М500',
        price: 9,
        unitOfMeasure: 'kg',
        weightPerUnitKg: 1,
        isHeavyCargo: false,
      },
      {
        title: 'Пісок річковий',
        price: 650,
        unitOfMeasure: 'm3',
        weightPerUnitKg: 1600,
        isHeavyCargo: true,
      },
    ] as const;

    const entities = seeds.map((seed) =>
      this.repository.create({
        ...seed,
        slug: this.slugService.generateSlug(seed.title),
      }),
    );
    await this.repository.save(entities);
    this.logger.log('Ініціалізація модуля завершена. Завантажено початкові тестові дані.');
  }

  async findAll(search?: string, limit?: number): Promise<MaterialEntity[]> {
    const items = await this.repository.find({ order: { createdAt: 'ASC' } });

    const filtered = search
      ? items.filter((item) => item.title.toLowerCase().includes(search.toLowerCase()))
      : items;

    return limit !== undefined ? filtered.slice(0, limit) : filtered;
  }

  async findOne(id: string): Promise<MaterialEntity> {
    const item = await this.repository.findOneBy({ id });
    if (!item) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    return item;
  }

  async create(dto: CreateMaterialDto): Promise<MaterialEntity> {
    const item = this.repository.create({
      title: dto.title,
      price: dto.price,
      unitOfMeasure: dto.unitOfMeasure,
      weightPerUnitKg: dto.weightPerUnitKg,
      isHeavyCargo: dto.isHeavyCargo,
      slug: this.slugService.generateSlug(dto.title),
    });
    return this.repository.save(item);
  }

  async update(id: string, dto: UpdateMaterialDto): Promise<MaterialEntity> {
    const item = await this.findOne(id);

    // оновлюємо лише передані поля, id не чіпаємо
    if (dto.title !== undefined) {
      item.title = dto.title;
      item.slug = this.slugService.generateSlug(item.title);
    }
    if (dto.price !== undefined) item.price = dto.price;
    if (dto.unitOfMeasure !== undefined) item.unitOfMeasure = dto.unitOfMeasure;
    if (dto.weightPerUnitKg !== undefined) item.weightPerUnitKg = dto.weightPerUnitKg;
    if (dto.isHeavyCargo !== undefined) item.isHeavyCargo = dto.isHeavyCargo;

    return this.repository.save(item);
  }

  async remove(id: string): Promise<void> {
    const item = await this.findOne(id);
    await this.repository.remove(item);
  }
}
