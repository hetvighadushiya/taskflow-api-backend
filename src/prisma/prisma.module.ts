import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
//Exports PrismaService.
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
