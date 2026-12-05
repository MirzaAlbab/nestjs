import {
  Body,
  Controller,
  Post,
  Get,
  Delete,
  Patch,
  Param,
  Query,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { CreateUserDto } from './dtos/create-user.dto';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dtos/update-user.dto';
import { Serialize } from '../interceptors/serialize.interceptor';
import { UserDto } from './dtos/user-dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from './user.entity';
import { AuthGuard } from '../guards/auth.guard';

@Controller('users')
@Serialize(UserDto)
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}
  @Get()
  findAllUsers(@Query('email') email: string, @CurrentUser() user: User) {
    if (email !== user.email) throw new ForbiddenException();
    return this.usersService.find(user.email);
  }

  @Post()
  createUser(@Body() body: CreateUserDto) {
    throw new ForbiddenException('Use /auth/register to create an account');
  }

  @Get('/:id')
  findUser(@Param('id') id: string, @CurrentUser() user: User) {
    this.assertOwner(id, user);
    return this.usersService.findOneBy(parseInt(id));
  }

  @Patch('/:id')
  updateUser(
    @Param('id') id: string,
    @Body() body: Partial<UpdateUserDto>,
    @CurrentUser() user: User,
  ) {
    this.assertOwner(id, user);
    return this.usersService.update(parseInt(id), {
      name: body.name ?? user.name,
      email: body.email ?? user.email,
    });
  }

  @Delete('/:id')
  removeUser(@Param('id') id: string, @CurrentUser() user: User) {
    this.assertOwner(id, user);
    return this.usersService.remove(parseInt(id));
  }

  @Get('/auth/current-user')
  @UseGuards(AuthGuard)
  currentUser(@CurrentUser() user: User) {
    return user;
  }

  private assertOwner(id: string, user: User) {
    if (!/^[1-9]\d*$/.test(id) || Number(id) !== user.id)
      throw new ForbiddenException();
  }
}
