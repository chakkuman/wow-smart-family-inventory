import { BadRequestException, Body, Controller, Get, Inject, Post } from '@nestjs/common';
import {
  IdentifyItemDto,
  InventoryAiService,
  SearchDuplicateCheckDto,
} from './inventory-ai.service.js';

@Controller('api')
export class InventoryAiController {
  constructor(
    @Inject(InventoryAiService)
    private readonly inventoryAiService: InventoryAiService
  ) {}

  @Get('health')
  healthCheck() {
    return this.inventoryAiService.getHealth();
  }

  @Post('identify-item')
  async identifyItem(@Body() body: IdentifyItemDto) {
    if (!body?.imageBase64) {
      throw new BadRequestException({ error: 'imageBase64 is required' });
    }
    return this.inventoryAiService.identifyItem(body);
  }

  @Post('search-duplicate-check')
  async searchDuplicateCheck(@Body() body: SearchDuplicateCheckDto) {
    if (!body?.query || typeof body.query !== 'string') {
      throw new BadRequestException({ error: 'Search query is required' });
    }
    return this.inventoryAiService.searchDuplicateCheck(body);
  }
}
