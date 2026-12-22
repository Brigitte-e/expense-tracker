import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiQuery } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/current-user.decorator';
import { ParseOptionalCurrencyPipe } from '../statistics/parse-currency.pipe';
import {
  CreateRecurringBody,
  RecurringPatternDto,
  toRecurringDto,
  UpdateRecurringBody,
} from './recurring.dto';
import {
  ParseCreateRecurringPipe,
  ParseUpdateRecurringPipe,
  type CreateRecurringInput,
  type UpdateRecurringInput,
} from './recurring.pipes';
import { RecurringService } from './recurring.service';

@Controller('recurring-transactions')
export class RecurringController {
  constructor(private readonly recurring: RecurringService) {}

  @Get()
  @ApiQuery({ name: 'currency', required: false, schema: { type: 'string', pattern: '^[A-Z]{3}$' } })
  @ApiOkResponse({ type: [RecurringPatternDto] })
  async list(
    @CurrentUser() user: AuthUser,
    @Query('currency', ParseOptionalCurrencyPipe) currency?: string,
  ): Promise<RecurringPatternDto[]> {
    return (await this.recurring.list(user.id, currency)).map(toRecurringDto);
  }

  /** Confirm, reject, cancel or adjust a detected or manual pattern. */
  @Patch(':key')
  @ApiOkResponse({ type: RecurringPatternDto })
  async update(
    @CurrentUser() user: AuthUser,
    @Param('key') key: string,
    @Body(ParseUpdateRecurringPipe) body: UpdateRecurringBody,
  ): Promise<RecurringPatternDto> {
    return toRecurringDto(await this.recurring.update(user.id, key, body as UpdateRecurringInput));
  }

  /** Add a recurring payment that is not in the history yet. */
  @Post()
  @ApiOkResponse({ type: RecurringPatternDto })
  async create(
    @CurrentUser() user: AuthUser,
    @Body(ParseCreateRecurringPipe) body: CreateRecurringBody,
  ): Promise<RecurringPatternDto> {
    return toRecurringDto(await this.recurring.create(user.id, body as CreateRecurringInput));
  }

  /** Forget the user's decision about a detected pattern, or delete a manual one. */
  @Delete(':key')
  @HttpCode(204)
  @ApiNoContentResponse()
  async remove(@CurrentUser() user: AuthUser, @Param('key') key: string): Promise<void> {
    await this.recurring.remove(user.id, key);
  }
}
