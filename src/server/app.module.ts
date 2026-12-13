import { Module } from '@nestjs/common';
import { InventoryAiController } from './inventory-ai/inventory-ai.controller.js';
import { InventoryAiService } from './inventory-ai/inventory-ai.service.js';

@Module({
  controllers: [InventoryAiController],
  providers: [InventoryAiService],
})
export class AppModule {}
