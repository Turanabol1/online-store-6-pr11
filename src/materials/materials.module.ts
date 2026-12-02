import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { SharedModule } from '../shared/shared.module.js';
import { MaterialEntity } from './entities/material.entity.js';
import { MaterialsController } from './materials.controller.js';
import { MaterialsService } from './materials.service.js';

@Module({
  imports: [SharedModule, AuthModule, TypeOrmModule.forFeature([MaterialEntity])],
  controllers: [MaterialsController],
  providers: [MaterialsService],
  exports: [MaterialsService], // потрібен OrdersModule
})
export class MaterialsModule {}
