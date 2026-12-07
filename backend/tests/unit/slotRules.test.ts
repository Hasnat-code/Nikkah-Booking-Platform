import { describe, expect, it } from 'vitest';
import { daysBetweenUtc, generateTimeWindows, slotService } from '../../src/services/slot.service';
import { futureDateStr } from '../setup';

describe('Slot Generator & 15-Day Advance Rules', () => {
  it('generates 30-minute windows from 09:00 to 17:00', () => {
    const windows = generateTimeWindows('09:00', '17:00', 30);
    expect(windows).toHaveLength(16);
    expect(windows[0]).toEqual({ startTime: '09:00', endTime: '09:30' });
    expect(windows[15]).toEqual({ startTime: '16:30', endTime: '17:00' });
  });

  it('calculates advance days accurately and rejects dates under 15 days without override', async () => {
    const tooSoon = futureDateStr(5);
    expect(daysBetweenUtc(tooSoon)).toBe(5);
    await expect(slotService.assertAdvanceRule(tooSoon, false, false)).rejects.toThrow(
      /15 days/i
    );
  });

  it('allows advance rule override only when authorized flag is set', async () => {
    const tooSoon = futureDateStr(5);
    await expect(slotService.assertAdvanceRule(tooSoon, true, true)).resolves.toBeUndefined();
    await expect(slotService.assertAdvanceRule(tooSoon, false, true)).rejects.toThrow(
      /15 days/i
    );
  });
});
