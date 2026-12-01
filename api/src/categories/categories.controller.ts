import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/current-user.decorator';
import { CategoriesService } from './categories.service';
import type { CategoryResponse } from './category-rules';
import { CategoryDto } from './category.dto';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOkResponse({ type: [CategoryDto] })
  findAll(@CurrentUser() user: AuthUser): Promise<CategoryResponse[]> {
    return this.categoriesService.findAll(user.id);
  }
}
