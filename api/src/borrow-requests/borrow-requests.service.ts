import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine } from './fine-calculator';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const LOAN_DAYS = 14;

// allowed moves: key = current status, value = statuses it may move to
const ALLOWED_TRANSITIONS: Record<BorrowStatus, BorrowStatus[]> = {
  REQUESTED: [BorrowStatus.APPROVED, BorrowStatus.CANCELLED],
  APPROVED: [BorrowStatus.BORROWED, BorrowStatus.CANCELLED],
  BORROWED: [BorrowStatus.RETURNED, BorrowStatus.OVERDUE],
  OVERDUE: [BorrowStatus.RETURNED],
  RETURNED: [],
  CANCELLED: [],
};

@Injectable()
export class BorrowRequestsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.book.findUnique({
      where: { id: dto.bookId },
    });

    if (!book) {
      throw new NotFoundException(`Book with id ${dto.bookId} not found`);
    }

    return this.prisma.borrowRequest.create({
      data: {
        userId,
        bookId: book.id,
        bookTitle: book.title,
        bookAuthor: book.author,
      },
    });
  }

  findAll() {
    return this.prisma.borrowRequest.findMany({
      orderBy: { requestDate: 'desc' },
    });
  }

  async updateStatus(id: number, dto: UpdateBorrowRequestDto) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id },
    });

    if (!request) {
      throw new NotFoundException(`BorrowRequest with id ${id} not found`);
    }

    if (!ALLOWED_TRANSITIONS[request.status].includes(dto.status)) {
      throw new BadRequestException(
        `Cannot transition BorrowRequest from ${request.status} to ${dto.status}`,
      );
    }

    if (dto.status === BorrowStatus.BORROWED) {
      const dueDate = new Date(Date.now() + LOAN_DAYS * MS_PER_DAY);

      return this.prisma.$transaction(async (tx) => {
        // Claim the request: only succeeds if its status is still what we read.
        const claimed = await tx.borrowRequest.updateMany({
          where: { id, status: request.status },
          data: { status: BorrowStatus.BORROWED, dueDate },
        });

        if (claimed.count === 0) {
          throw new ConflictException(
            `BorrowRequest ${id} was changed by someone else. Refresh and try again`,
          );
        }

        const decremented = await tx.book.updateMany({
          where: {
            id: request.bookId,
            availableCopies: { gt: 0 },
          },
          data: {
            availableCopies: { decrement: 1 },
          },
        });

        if (decremented.count === 0) {
          throw new ConflictException(
            `No available copies left for book ${request.bookId}`,
          );
        }

        return tx.borrowRequest.findUniqueOrThrow({ where: { id } });
      });
    }

    if (dto.status === BorrowStatus.RETURNED) {
      if (!request.dueDate) {
        throw new BadRequestException(
          `Cannot mark BorrowRequest ${id} as RETURNED when dueDate is null`,
        );
      }

      const returnDate = new Date();
      const fineAmount = calculateFine(request.dueDate, returnDate);

      return this.prisma.$transaction(async (tx) => {
        const claimed = await tx.borrowRequest.updateMany({
          where: { id, status: request.status },
          data: {
            status: BorrowStatus.RETURNED,
            returnDate,
            fineAmount,
          },
        });

        if (claimed.count === 0) {
          throw new ConflictException(
            `BorrowRequest ${id} was changed by someone else. Refresh and try again`,
          );
        }

        await tx.book.update({
          where: { id: request.bookId },
          data: {
            availableCopies: { increment: 1 },
          },
        });

        return tx.borrowRequest.findUniqueOrThrow({ where: { id } });
      });
    }

    return this.prisma.borrowRequest.update({
      where: { id },
      data: {
        status: dto.status,
      },
    });
  }
}