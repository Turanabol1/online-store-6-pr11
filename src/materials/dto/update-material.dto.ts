import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';
import { UnitOfMeasures } from '../entities/material.entity.js';
import type { UnitOfMeasure } from '../entities/material.entity.js';

// Ті самі правила, що й у CreateMaterialDto, але кожне поле необов'язкове
export class UpdateMaterialDto {
  @ApiPropertyOptional({
    description: 'Нова назва будівельного матеріалу',
    example: 'Цемент М600',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  readonly title?: string;

  @ApiPropertyOptional({
    description: 'Нова ціна за одиницю виміру, грн',
    example: 2450,
    minimum: 0.01,
  })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  readonly price?: number;

  @ApiPropertyOptional({
    description: 'Нова одиниця виміру',
    enum: UnitOfMeasures,
    example: 'm3',
  })
  @IsOptional()
  @IsEnum(UnitOfMeasures)
  readonly unitOfMeasure?: UnitOfMeasure;

  @ApiPropertyOptional({
    description: 'Нова вага однієї одиниці матеріалу, кг',
    example: 2500,
    minimum: 0.01,
  })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  readonly weightPerUnitKg?: number;

  @ApiPropertyOptional({
    description: 'Чи належить матеріал до великовагових вантажів',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  readonly isHeavyCargo?: boolean;
}
