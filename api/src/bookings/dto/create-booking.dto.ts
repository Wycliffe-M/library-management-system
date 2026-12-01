import { IsInt, Matches, Min } from 'class-validator';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateBookingDto {
  @IsInt()
  @Min(1)
  spaceId: number;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date must be in YYYY-MM-DD format',
  })
  date: string;

  @Matches(TIME_PATTERN, { message: 'startTime must be in HH:MM format' })
  startTime: string;

  @Matches(TIME_PATTERN, { message: 'endTime must be in HH:MM format' })
  endTime: string;
}
