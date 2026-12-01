import { Module } from '@nestjs/common';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';
import { CategoryRulesController } from './category-rules.controller';

@Module({
  controllers: [CategoriesController, CategoryRulesController],
  providers: [CategoriesService],
  exports: [CategoriesService],
})
export class CategoriesModule {}
