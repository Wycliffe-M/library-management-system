import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGenreDto } from './dto/create-genre.dto';
import { UpdateGenreDto } from './dto/update-genre.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class GenresService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.genre.findMany();
  }

  async findOne(id: number) {
    const genre = await this.prisma.genre.findUnique({ where: { id } });
    if (!genre) throw new NotFoundException(`Genre ${id} not found`);
    return genre;
  }

  async create(dto: CreateGenreDto) {
    try {
      return await this.prisma.genre.create({ data: dto });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException('Genre name or slug already exists');
      }
      throw e;
    }
  }

  async update(id: number, dto: UpdateGenreDto) {
    // Reuse findOne(id) to verify the record exists and throw a 404 if not
    await this.findOne(id);

    // Intercept Prisma unique constraint violations
    try {
      return await this.prisma.genre.update({
        where: { id },
        data: dto,
      });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException(
          'A genre with this name or slug already exists.',
        );
      }
      throw e;
    }
  }

  async remove(id: number) {
    // 404 if the genre doesn't exist
    await this.findOne(id);

    // Refuse to delete a genre that still has books pointing at it
    const bookCount = await this.prisma.book.count({
      where: { genreId: id },
    });
    if (bookCount > 0) {
      throw new ConflictException(
        `Cannot delete genre ${id}: it still has ${bookCount} book(s).`,
      );
    }

    return this.prisma.genre.delete({ where: { id } });
  }
}