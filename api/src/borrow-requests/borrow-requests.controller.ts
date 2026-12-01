import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('borrow-requests')
export class BorrowRequestsController {
  constructor(private borrowRequestsService: BorrowRequestsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Body() dto: CreateBorrowRequestDto,
    @Req() req: { user: { userId: number } },
  ) {
    const userId = req.user.userId;
    return this.borrowRequestsService.create(userId, dto);
  }
}