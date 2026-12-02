import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';
import { UnitOfMeasures } from '../entities/material.entity.js';
import type { UnitOfMeasure } from '../entities/material.entity.js';

export class CreateMaterialDto {
  @ApiProperty({
    description: 'Назва будівельного матеріалу',
    example: 'Цемент М500',
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  readonly title: string;

  @ApiProperty({
    description: 'Ціна за одиницю виміру, грн',
    example: 2200,
    minimum: 0.01,
  })
  @IsNumber()
  @IsPositive()
  readonly price: number;

  @ApiProperty({
    description: 'Одиниця виміру: kg — кілограм, m2 — квадратний метр, m3 — кубічний метр',
    enum: UnitOfMeasures,
    example: 'm3',
  })
  @IsEnum(UnitOfMeasures)
  readonly unitOfMeasure: UnitOfMeasure;

  @ApiProperty({
    description: 'Вага однієї одиниці матеріалу, кг',
    example: 2400,
    minimum: 0.01,
  })
  @IsNumber()
  @IsPositive()
  readonly weightPerUnitKg: number;

  @ApiProperty({
    description: 'Чи належить матеріал до великовагових вантажів',
    example: true,
  })
  @IsBoolean()
  readonly isHeavyCargo: boolean;
}
