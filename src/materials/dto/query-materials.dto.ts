import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class QueryMaterialsDto {
  @ApiPropertyOptional({
    description: 'Підрядок для пошуку за назвою матеріалу (без урахування регістру)',
    example: 'цемент',
  })
  @IsOptional()
  @IsString()
  readonly search?: string;

  @ApiPropertyOptional({
    description: 'Максимальна кількість записів у відповіді',
    example: 5,
    minimum: 1,
  })
  // з рядка "5" у query робимо число 5
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  readonly limit?: number;
}
