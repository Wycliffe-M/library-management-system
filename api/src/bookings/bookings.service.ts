import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateBookingDto) {
    if (dto.startTime >= dto.endTime) {
      throw new BadRequestException('startTime must be before endTime');
    }

    const date = new Date(`${dto.date}T00:00:00.000Z`);
    // Round-trip check: rejects invalid dates AND ones that roll over (2026-02-31)
    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== dto.date
    ) {
      throw new BadRequestException('Invalid booking date');
    }

    // Uses UTC calendar date; near UTC midnight, local and UTC dates can briefly differ.
    const todayUtc = new Date().toISOString().slice(0, 10);
    if (dto.date < todayUtc) {
      throw new BadRequestException('Booking date cannot be in the past');
    }

    const space = await this.prisma.space.findUnique({
      where: { id: dto.spaceId },
    });

    if (!space) {
      throw new NotFoundException(`Space with id ${dto.spaceId} not found`);
    }

    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        date,
        status: BookingStatus.CONFIRMED,
        startTime: { lt: dto.endTime },
        endTime: { gt: dto.startTime },
      },
    });

    if (conflict) {
      throw new ConflictException('This space is already booked for that time');
    }

    return this.prisma.booking.create({
      data: {
        spaceId: dto.spaceId,
        userId,
        date,
        startTime: dto.startTime,
        endTime: dto.endTime,
      },
    });
  }

  findAll() {
    return this.prisma.booking.findMany({
      orderBy: [{ date: 'desc' }, { startTime: 'desc' }],
      include: { space: { select: { name: true } } },
    });
  }
}