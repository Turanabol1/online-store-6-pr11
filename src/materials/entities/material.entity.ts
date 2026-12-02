import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

// Варіант 6: будівельні матеріали
// Об'єкт замість масиву: так class-validator сам виводить у повідомленні список допустимих значень
export const UnitOfMeasures = { Kg: 'kg', M2: 'm2', M3: 'm3' } as const;
export type UnitOfMeasure = (typeof UnitOfMeasures)[keyof typeof UnitOfMeasures];

@Entity('materials')
export class MaterialEntity {
  @ApiProperty({
    description: 'Унікальний ідентифікатор матеріалу (UUID)',
    example: '3f1c2b8e-9a4d-4c1e-8b7a-2d5f6e7a8b9c',
  })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({
    description: 'Назва будівельного матеріалу',
    example: 'Цемент М500',
    maxLength: 100,
  })
  @Column({ type: 'varchar', length: 100 })
  title: string;

  @ApiProperty({
    description: 'URL-дружній ідентифікатор, що генерується з назви',
    example: 'tsement-m500',
  })
  @Column({ type: 'varchar', length: 120, unique: true })
  slug: string;

  @ApiProperty({
    description: 'Ціна за одиницю виміру, грн',
    example: 2200,
    minimum: 0.01,
  })
  @Column({ type: 'real' })
  price: number;

  @ApiProperty({
    description: 'Одиниця виміру матеріалу',
    enum: UnitOfMeasures,
    example: 'm3',
  })
  @Column({ type: 'varchar', length: 10 })
  unitOfMeasure: UnitOfMeasure;

  @ApiProperty({
    description: 'Вага однієї одиниці матеріалу, кг',
    example: 2400,
    minimum: 0.01,
  })
  @Column({ type: 'real' })
  weightPerUnitKg: number;

  @ApiProperty({
    description: 'Чи належить матеріал до великовагових вантажів',
    example: true,
  })
  @Column({ type: 'boolean' })
  isHeavyCargo: boolean;

  @ApiProperty({ description: 'Дата створення запису' })
  @CreateDateColumn()
  createdAt: Date;

  @ApiProperty({ description: 'Дата останнього оновлення запису' })
  @UpdateDateColumn()
  updatedAt: Date;
}
