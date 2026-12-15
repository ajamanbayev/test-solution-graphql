import { Controller, Get } from '@nestjs/common';
import { hostname } from 'node:os';
import { PrismaService } from './prisma/prisma.service.js';

@Controller()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  async health(): Promise<{ status: string; hostname: string }> {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok', hostname: hostname() };
  }
}
