import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/current-user.decorator';
import { AccountDto } from './account.dto';
import { AccountsService, type AccountResponse } from './accounts.service';

@Controller('accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get()
  @ApiOkResponse({ type: [AccountDto] })
  findAll(@CurrentUser() user: AuthUser): Promise<AccountResponse[]> {
    return this.accountsService.findAll(user.id);
  }
}
