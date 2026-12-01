import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  it('returns 0 when returned on time', () => {
    const due = new Date('2026-01-10T10:00:00');
    const returned = new Date('2026-01-10T10:00:00');

    expect(calculateFine(due, returned)).toBe(0);
  });

  it('charges for each day late', () => {
    const due = new Date('2026-01-10T10:00:00');
    const returned = new Date('2026-01-13T10:00:00');

    expect(calculateFine(due, returned)).toBe(30);
  });

  it('returns 0 when returned early', () => {
    const due = new Date('2026-01-10T10:00:00');
    const returned = new Date('2026-01-08T10:00:00');

    expect(calculateFine(due, returned)).toBe(0);
  });

  it('rounds partial overdue days up to a full day', () => {
    const due = new Date('2026-01-10T10:00:00');
    const returned = new Date('2026-01-10T11:00:00');

    expect(calculateFine(due, returned)).toBe(10);
  });
});
