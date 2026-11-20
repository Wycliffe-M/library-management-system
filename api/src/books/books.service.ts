import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';

@Injectable()
export class BooksService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateBookDto) {
    // Check the genre exists first, so a bad genreId gives a clear 400
    const genre = await this.prisma.genre.findUnique({
      where: { id: dto.genreId },
    });
    if (!genre) {
      throw new BadRequestException(`Genre ${dto.genreId} does not exist`);
    }

    try {
      return await this.prisma.book.create({
        data: {
          title: dto.title,
          author: dto.author,
          isbn: dto.isbn,
          totalCopies: dto.totalCopies,
          availableCopies: dto.totalCopies, // a new book is fully available
          genreId: dto.genreId,
        },
      });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException('A book with this ISBN already exists');
      }
      throw e;
    }
  }

  async findOne(id: number) {
    const book = await this.prisma.book.findUnique({
      where: { id },
      include: { genre: true },
    });
    if (!book) throw new NotFoundException(`Book ${id} not found`);
    return book;
  }

  async findAll(genreId?: number, search?: string, page = 1, limit = 10) {
    // Guard against bad values: page is at least 1, limit is between 1 and 50
    page = Math.max(1, page);
    limit = Math.min(Math.max(1, limit), 50);

    // Shared filter so both queries use exactly the same conditions
    const where: Prisma.BookWhereInput = {
      ...(genreId && { genreId }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { author: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [books, total] = await this.prisma.$transaction([
      this.prisma.book.findMany({
        where,
        include: { genre: true },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' }, // consistent ordering across pages
      }),
      this.prisma.book.count({ where }),
    ]);

    return {
      data: books,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async update(id: number, dto: UpdateBookDto) {
    // 404 if the book doesn't exist, and gives us the current copy counts
    const book = await this.findOne(id);

    // genreId is optional on update, so only check it when it was sent
    if (dto.genreId !== undefined) {
      const genre = await this.prisma.genre.findUnique({
        where: { id: dto.genreId },
      });
      if (!genre) {
        throw new BadRequestException(`Genre ${dto.genreId} does not exist`);
      }
    }

    const data: Prisma.BookUncheckedUpdateInput = { ...dto };

    // Keep availableCopies in step with totalCopies
    if (dto.totalCopies !== undefined) {
      const diff = dto.totalCopies - book.totalCopies;
      const newAvailable = book.availableCopies + diff;
      if (newAvailable < 0) {
        throw new BadRequestException(
          'Cannot reduce totalCopies below the number of copies currently borrowed',
        );
      }
      data.availableCopies = newAvailable;
    }

    try {
      return await this.prisma.book.update({ where: { id }, data });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException('A book with this ISBN already exists');
      }
      throw e;
    }
  }

  async remove(id: number) {
    // 404 if the book doesn't exist
    await this.findOne(id);

    // TODO (Week 5): once borrow records exist, refuse to delete a book
    // that is currently borrowed, as we did for genres with books.
    return this.prisma.book.delete({ where: { id } });
  }
}