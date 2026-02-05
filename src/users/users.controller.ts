// users.controller.ts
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

// ✅ Admin Hetvi ID (updated)
const EXAMPLE_ADMIN_ID = '5ec37f9e-5420-4ca0-9305-868aef8c55ab';

// ✅ Manager Khushi ID (new example)
const EXAMPLE_MANAGER_ID = '3bb282c8-49e1-4a31-8673-96d50418c77e';

// ✅ Member Aashwi ID (new example)
const EXAMPLE_MEMBER_ID = '4af2c964-042a-468f-8189-f85177e747ed';

@ApiTags('users')
@ApiBearerAuth('jwt-access')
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
        id: EXAMPLE_ADMIN_ID,
        name: 'Admin Hetvi',
        email: 'hetvi@test.com',
        role: 'ADMIN',
        createdAt: '2026-02-04T06:54:48.734Z',
      },
      {
        id: EXAMPLE_MANAGER_ID,
        name: 'Manager Khushi',
        email: 'khushi@test.com',
        role: 'MANAGER',
        createdAt: '2026-02-04T07:10:00.000Z',
      },
      {
        id: EXAMPLE_MEMBER_ID,
        name: 'Member Aashwi',
        email: 'aashwi@test.com',
        role: 'MEMBER',
        createdAt: '2026-02-04T07:20:00.000Z',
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
    example: EXAMPLE_ADMIN_ID,
  })
  @ApiResponse({
    status: 200,
    description: 'User found',
    example: {
      id: EXAMPLE_ADMIN_ID,
      name: 'Admin Hetvi',
      email: 'hetvi@test.com',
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
    example: EXAMPLE_ADMIN_ID,
  })
  @ApiResponse({
    status: 200,
    description: 'User updated',
    example: {
      id: EXAMPLE_ADMIN_ID,
      name: 'Updated Admin Hetvi',
      email: 'hetvi@test.com',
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
    example: EXAMPLE_ADMIN_ID,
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
