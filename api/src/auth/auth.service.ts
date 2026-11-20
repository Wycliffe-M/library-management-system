import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

const SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    // Hash the plain-text password before it goes anywhere near the database
    const hashedPassword = await bcrypt.hash(dto.password, SALT_ROUNDS);

    try {
      // No role is set here: the schema default (PATRON) applies.
      // `select` is an allow-list, so the password hash is never returned.
      return await this.prisma.user.create({
        data: {
          name: dto.name,
          email: dto.email,
          password: hashedPassword,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
        },
      });
    } catch (error) {
      // P2002 = unique constraint violation (email already registered)
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email already in use');
      }
      throw error;
    }
  }

  async login(dto: LoginDto) {
    // 1. Find the user. We need the stored hash here, but it never leaves this method.
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    // 2. Unknown email and wrong password get the SAME error,
    //    so an attacker can't tell which emails have accounts.
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // 3. Compare the typed password with the stored hash
    const passwordMatches = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // 4. Sign the token: `sub` is the user id, plus the role for the RolesGuard.
    //    Never put the password or hash in here, because the payload is readable by anyone.
    const token = this.jwtService.sign({ sub: user.id, role: user.role });

    // 5. Return only the token
    return { access_token: token };
  }
}