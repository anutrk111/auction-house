import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Basic health check' })
  getHealth() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }

  @Get('db')
  @ApiOperation({ summary: 'Database health check' })
  async checkDb() {
    const start = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', dbLatencyMs: Date.now() - start };
    } catch (e: any) {
      throw new ServiceUnavailableException({ status: 'error', message: e.message });
    }
  }


  @Get('ready')
  @ApiOperation({ summary: 'Readiness check' })
  async getReady() {
    const services = [];
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      services.push('db');
    } catch { /* db down */ }

    const allOk = services.length > 0;
    return { status: allOk ? 'ok' : 'degraded', services };
  }
}
