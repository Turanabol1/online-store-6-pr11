import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { SlugService } from '../shared/slug/slug.service.js';
import type { CreateMaterialDto } from './dto/create-material.dto.js';
import { MaterialEntity } from './entities/material.entity.js';
import { MaterialsService } from './materials.service.js';

describe('MaterialsService', () => {
  let service: MaterialsService;
  let mockRepo: any;

  const material: MaterialEntity = {
    id: 'uuid-1',
    title: 'Цемент М500',
    slug: 'tsement-m500',
    price: 2200,
    unitOfMeasure: 'm3',
    weightPerUnitKg: 2400,
    isHeavyCargo: true,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };

  const createDto: CreateMaterialDto = {
    title: 'Цемент М500',
    price: 2200,
    unitOfMeasure: 'm3',
    weightPerUnitKg: 2400,
    isHeavyCargo: true,
  };

  beforeEach(async () => {
    mockRepo = {
      create: jest.fn((dto: Partial<MaterialEntity>) => dto),
      save: jest.fn((item: Partial<MaterialEntity>) => Promise.resolve(item)),
      find: jest.fn(),
      findOneBy: jest.fn(),
      remove: jest.fn(),
      count: jest.fn(() => Promise.resolve(0)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MaterialsService,
        SlugService,
        {
          provide: getRepositoryToken(MaterialEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    service = module.get<MaterialsService>(MaterialsService);
  });

  it('повинен бути визначений', () => {
    expect(service).toBeDefined();
  });

  it('повинен успішно створити новий матеріал', async () => {
    mockRepo.save.mockImplementation((item: Partial<MaterialEntity>) =>
      Promise.resolve({ id: 'uuid-1', ...item }),
    );

    const result = await service.create(createDto);

    expect(result).toMatchObject({
      id: 'uuid-1',
      title: 'Цемент М500',
      slug: 'tsement-m500',
      price: 2200,
    });
    expect(mockRepo.create).toHaveBeenCalledTimes(1);
    expect(mockRepo.save).toHaveBeenCalledTimes(1);
  });

  it('повинен повернути матеріал за коректним ID', async () => {
    mockRepo.findOneBy.mockResolvedValue(material);

    await expect(service.findOne('uuid-1')).resolves.toEqual(material);
    expect(mockRepo.findOneBy).toHaveBeenCalledWith({ id: 'uuid-1' });
  });

  it('повинен викидати NotFoundException, якщо матеріал не знайдено', async () => {
    mockRepo.findOneBy.mockResolvedValue(null);

    await expect(service.findOne('non-existent-id')).rejects.toThrow(NotFoundException);
  });

  it('повинен фільтрувати список за пошуком і застосовувати limit', async () => {
    mockRepo.find.mockResolvedValue([
      material,
      { ...material, id: 'uuid-2', title: 'Пісок річковий', slug: 'pisok-richkovyi' },
    ]);

    const result = await service.findAll('пісок', 1);

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Пісок річковий');
    expect(mockRepo.find).toHaveBeenCalledTimes(1);
  });

  it('повинен повертати весь список без пошуку та ліміту', async () => {
    mockRepo.find.mockResolvedValue([
      material,
      { ...material, id: 'uuid-2', title: 'Пісок річковий', slug: 'pisok-richkovyi' },
    ]);

    const result = await service.findAll();

    expect(result).toHaveLength(2);
  });

  it('повинен оновити всі передані поля матеріалу', async () => {
    mockRepo.findOneBy.mockResolvedValue({ ...material });
    mockRepo.save.mockImplementation((item: Partial<MaterialEntity>) => Promise.resolve(item));

    const result = await service.update('uuid-1', {
      price: 2450,
      unitOfMeasure: 'm2',
      weightPerUnitKg: 2500,
      isHeavyCargo: false,
    });

    expect(result.price).toBe(2450);
    expect(result.unitOfMeasure).toBe('m2');
    expect(result.weightPerUnitKg).toBe(2500);
    expect(result.isHeavyCargo).toBe(false);
    expect(mockRepo.save).toHaveBeenCalledTimes(1);
  });

  it('повинен оновити поля матеріалу та перегенерувати slug', async () => {
    mockRepo.findOneBy.mockResolvedValue({ ...material });
    mockRepo.save.mockImplementation((item: Partial<MaterialEntity>) => Promise.resolve(item));

    const result = await service.update('uuid-1', { title: 'Цемент М600' });

    expect(result.title).toBe('Цемент М600');
    expect(result.slug).toBe('tsement-m600');
    expect(mockRepo.save).toHaveBeenCalledTimes(1);
  });

  it('повинен видалити знайдений матеріал', async () => {
    mockRepo.findOneBy.mockResolvedValue(material);

    await service.remove('uuid-1');

    expect(mockRepo.remove).toHaveBeenCalledWith(material);
  });

  it('повинен кидати NotFoundException під час видалення відсутнього матеріалу', async () => {
    mockRepo.findOneBy.mockResolvedValue(null);

    await expect(service.remove('non-existent-id')).rejects.toThrow(NotFoundException);
  });

  it('повинен наповнювати порожню базу початковими даними під час ініціалізації', async () => {
    mockRepo.count.mockResolvedValue(0);
    mockRepo.save.mockImplementation((items: Partial<MaterialEntity>[]) => Promise.resolve(items));

    await service.onModuleInit();

    expect(mockRepo.count).toHaveBeenCalledTimes(1);
    expect(mockRepo.save).toHaveBeenCalledTimes(1);
  });

  it('не повинен повторно наповнювати базу, якщо в ній уже є записи', async () => {
    mockRepo.count.mockResolvedValue(2);

    await service.onModuleInit();

    expect(mockRepo.save).not.toHaveBeenCalled();
  });
});
