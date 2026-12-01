const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay = 10,
): number {
  const diffMs = returnDate.getTime() - dueDate.getTime();
  const rawDays = diffMs / MS_PER_DAY;
  const overdueDays = Math.max(0, Math.ceil(rawDays));

  return overdueDays * ratePerDay;
}
