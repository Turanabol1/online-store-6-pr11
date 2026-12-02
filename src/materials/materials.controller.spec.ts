import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RequestIdService } from '../shared/request-id.service.js';
import { MaterialsController } from './materials.controller.js';
import { MaterialsService } from './materials.service.js';

describe('MaterialsController', () => {
  let controller: MaterialsController;
  let mockService: any;

  const material = {
    id: 'uuid-1',
    title: 'Цемент М500',
    slug: 'tsement-m500',
    price: 2200,
    unitOfMeasure: 'm3',
    weightPerUnitKg: 2400,
    isHeavyCargo: true,
  };

  beforeEach(async () => {
    mockService = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [MaterialsController],
      providers: [
        { provide: MaterialsService, useValue: mockService },
        { provide: RequestIdService, useValue: { id: 'test-req' } },
      ],
    })
      // у модульному тесті контролера перевіряємо лише делегування сервісу,
      // тому JWT-гард підміняємо дозвільним mock-об'єктом
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<MaterialsController>(MaterialsController);
  });

  it('повинен бути визначений', () => {
    expect(controller).toBeDefined();
  });

  it('findAll повинен передати search і limit у сервіс', async () => {
    mockService.findAll.mockResolvedValue([material]);

    await expect(controller.findAll({ search: 'цемент', limit: 5 })).resolves.toEqual([material]);
    expect(mockService.findAll).toHaveBeenCalledWith('цемент', 5);
  });

  it('findOne повинен викликати сервіс з правильним ID', async () => {
    mockService.findOne.mockResolvedValue(material);

    await expect(controller.findOne('uuid-1')).resolves.toEqual(material);
    expect(mockService.findOne).toHaveBeenCalledWith('uuid-1');
  });

  it('create повинен делегувати створення сервісу', async () => {
    const dto = {
      title: 'Цемент М500',
      price: 2200,
      unitOfMeasure: 'm3',
      weightPerUnitKg: 2400,
      isHeavyCargo: true,
    };
    mockService.create.mockResolvedValue(material);

    await expect(controller.create(dto as any)).resolves.toEqual(material);
    expect(mockService.create).toHaveBeenCalledWith(dto);
  });

  it('update повинен делегувати оновлення сервісу', async () => {
    mockService.update.mockResolvedValue(material);

    await expect(controller.update('uuid-1', { price: 2450 })).resolves.toEqual(material);
    expect(mockService.update).toHaveBeenCalledWith('uuid-1', { price: 2450 });
  });

  it('remove повинен делегувати видалення сервісу', async () => {
    mockService.remove.mockResolvedValue(undefined);

    await controller.remove('uuid-1');

    expect(mockService.remove).toHaveBeenCalledWith('uuid-1');
  });
});
