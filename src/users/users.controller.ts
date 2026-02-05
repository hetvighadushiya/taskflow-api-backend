import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';

const EXAMPLE_USER_ID = '2afb156a-f75a-48e3-9b59-1300166d924e';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @ApiOperation({ summary: 'List all users' })
  @ApiResponse({
    status: 200,
    description: 'Users list',
    example: [
      {
        id: EXAMPLE_USER_ID,
        name: 'Admin One',
        email: 'admin@test.com',
        role: 'ADMIN',
        createdAt: '2026-02-04T06:54:48.734Z',
      },
    ],
  })
  @Get()
  findAll() {
    return this.users.findAll();
  }

  @ApiOperation({ summary: 'Get user by id' })
  @ApiParam({
    name: 'id',
    description: 'User UUID',
    example: EXAMPLE_USER_ID,
  })
  @ApiResponse({
    status: 200,
    description: 'User found',
    example: {
      id: EXAMPLE_USER_ID,
      name: 'Admin One',
      email: 'admin@test.com',
      role: 'ADMIN',
      createdAt: '2026-02-04T06:54:48.734Z',
    },
  })
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.users.findOne(id);
  }

  @ApiOperation({ summary: 'Update user by id' })
  @ApiParam({
    name: 'id',
    description: 'User UUID',
    example: EXAMPLE_USER_ID,
  })
  @ApiResponse({
    status: 200,
    description: 'User updated',
    example: {
      id: EXAMPLE_USER_ID,
      name: 'Updated Admin One',
      email: 'admin@test.com',
      role: 'ADMIN',
      createdAt: '2026-02-04T06:54:48.734Z',
      updatedAt: '2026-02-05T07:30:00.000Z',
    },
  })
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.users.update(id, dto);
  }

  @ApiOperation({ summary: 'Soft delete user by id' })
  @ApiParam({
    name: 'id',
    description: 'User UUID',
    example: EXAMPLE_USER_ID,
  })
  @ApiResponse({
    status: 200,
    description: 'User soft deleted',
    example: {
      message: 'User deleted successfully',
    },
  })
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.users.remove(id);
  }
}
