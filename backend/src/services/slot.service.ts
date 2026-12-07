import mongoose from 'mongoose';
import { AdminSettingsModel } from '../models/AdminSettings.model';
import { BlockedSlotModel } from '../models/BlockedSlot.model';
import { ISlot, SlotModel } from '../models/Slot.model';
import { SlotStatus } from '../types/enums';
import { AppError } from '../utils/AppError';

export interface TimeWindow {
  startTime: string;
  endTime: string;
}

export interface DayAvailabilityItem extends TimeWindow {
  status: SlotStatus;
  reason?: string;
}

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function minutesToTime(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function generateTimeWindows(
  start = '09:00',
  end = '17:00',
  durationMinutes = 30
): TimeWindow[] {
  const windows: TimeWindow[] = [];
  let cursor = timeToMinutes(start);
  const endMin = timeToMinutes(end);
  while (cursor + durationMinutes <= endMin) {
    windows.push({
      startTime: minutesToTime(cursor),
      endTime: minutesToTime(cursor + durationMinutes)
    });
    cursor += durationMinutes;
  }
  return windows;
}

export function daysBetweenUtc(targetDateStr: string, fromDate: Date = new Date()): number {
  const todayUtc = Date.UTC(
    fromDate.getUTCFullYear(),
    fromDate.getUTCMonth(),
    fromDate.getUTCDate()
  );
  const [y, m, d] = targetDateStr.split('-').map(Number);
  const targetUtc = Date.UTC(y, m - 1, d);
  return Math.floor((targetUtc - todayUtc) / (24 * 60 * 60 * 1000));
}

export async function getOrCreateSettings() {
  let settings = await AdminSettingsModel.findOne();
  if (!settings) {
    settings = await AdminSettingsModel.create({});
  }
  return settings;
}

export const slotService = {
  async assertAdvanceRule(
    slotDate: string,
    canOverride: boolean,
    exceptionOverride: boolean
  ): Promise<void> {
    const settings = await getOrCreateSettings();
    const diffDays = daysBetweenUtc(slotDate);
    if (diffDays < settings.minAdvanceDays && !(canOverride && exceptionOverride)) {
      throw new AppError(
        400,
        `Ceremony slots must be booked at least ${settings.minAdvanceDays} days in advance.`,
        'MIN_ADVANCE_DAYS_VIOLATION'
      );
    }
  },

  async assertValidTimeWindow(startTime: string): Promise<TimeWindow> {
    const settings = await getOrCreateSettings();
    const windows = generateTimeWindows(
      settings.operatingHoursStart,
      settings.operatingHoursEnd,
      settings.slotDurationMinutes
    );
    const match = windows.find((w) => w.startTime === startTime);
    if (!match) {
      throw new AppError(
        400,
        `Slot ${startTime} is outside mosque operating hours (${settings.operatingHoursStart} to ${settings.operatingHoursEnd}).`,
        'INVALID_SLOT_TIME'
      );
    }
    return match;
  },

  async getAvailability(date: string): Promise<{
    date: string;
    minAdvanceDays: number;
    meetsAdvanceRule: boolean;
    slots: DayAvailabilityItem[];
  }> {
    const settings = await getOrCreateSettings();
    const windows = generateTimeWindows(
      settings.operatingHoursStart,
      settings.operatingHoursEnd,
      settings.slotDurationMinutes
    );

    const [blocks, activeSlots] = await Promise.all([
      BlockedSlotModel.find({ date }),
      SlotModel.find({ date, status: { $in: ['Held', 'Confirmed'] } })
    ]);

    const fullDayBlock = blocks.find((b) => b.fullDay);
    const blockByTime = new Map(blocks.filter((b) => b.startTime).map((b) => [b.startTime!, b]));
    const slotByTime = new Map(activeSlots.map((s) => [s.startTime, s]));

    const slots: DayAvailabilityItem[] = windows.map((w) => {
      if (fullDayBlock) {
        return { ...w, status: 'Blocked', reason: fullDayBlock.reason };
      }
      const blk = blockByTime.get(w.startTime);
      if (blk) {
        return { ...w, status: 'Blocked', reason: blk.reason };
      }
      const active = slotByTime.get(w.startTime);
      if (active) {
        return { ...w, status: active.status };
      }
      return { ...w, status: 'Available' };
    });

    return {
      date,
      minAdvanceDays: settings.minAdvanceDays,
      meetsAdvanceRule: daysBetweenUtc(date) >= settings.minAdvanceDays,
      slots
    };
  },

  async holdSlot(
    date: string,
    startTime: string,
    applicationId: mongoose.Types.ObjectId,
    session: mongoose.ClientSession | null = null
  ): Promise<ISlot> {
    const window = await this.assertValidTimeWindow(startTime);
    const settings = await getOrCreateSettings();

    const blocked = await BlockedSlotModel.findOne({
      date,
      $or: [{ fullDay: true }, { startTime }]
    }).session(session);
    if (blocked) {
      throw new AppError(
        409,
        `This slot is blocked by mosque administration: ${blocked.reason}.`,
        'SLOT_BLOCKED'
      );
    }

    const heldUntil = new Date(Date.now() + settings.holdDurationHours * 60 * 60 * 1000);

    const existingActive = await SlotModel.findOne({
      date,
      startTime,
      status: { $in: ['Held', 'Confirmed'] }
    }).session(session);
    if (existingActive) {
      throw new AppError(
        409,
        'This 30-minute slot is already held or confirmed.',
        'SLOT_CONFLICT'
      );
    }

    try {
      const reused = await SlotModel.findOneAndUpdate(
        { date, startTime, status: 'Available' },
        {
          $set: {
            endTime: window.endTime,
            status: 'Held',
            heldUntil,
            applicationId
          }
        },
        { new: true, session: session || undefined }
      );
      if (reused) return reused;

      const created = await SlotModel.create(
        [
          {
            date,
            startTime: window.startTime,
            endTime: window.endTime,
            status: 'Held',
            heldUntil,
            applicationId
          }
        ],
        session ? { session } : undefined
      );
      return created[0];
    } catch (err: unknown) {
      const mongoErr = err as { code?: number };
      if (mongoErr && mongoErr.code === 11000) {
        throw new AppError(
          409,
          'This 30-minute slot was just reserved by another applicant.',
          'SLOT_CONFLICT'
        );
      }
      throw err;
    }
  },

  async confirmSlot(
    slotId: mongoose.Types.ObjectId,
    session: mongoose.ClientSession | null = null
  ): Promise<void> {
    await SlotModel.findByIdAndUpdate(
      slotId,
      { $set: { status: 'Confirmed', heldUntil: null } },
      { session: session || undefined }
    );
  },

  async releaseSlot(
    slotId: mongoose.Types.ObjectId,
    session: mongoose.ClientSession | null = null
  ): Promise<void> {
    await SlotModel.findByIdAndUpdate(
      slotId,
      { $set: { status: 'Available', heldUntil: null, applicationId: null } },
      { session: session || undefined }
    );
  },

  async blockSlot(input: {
    date: string;
    startTime?: string;
    endTime?: string;
    fullDay: boolean;
    reason: string;
    createdBy: string;
  }) {
    if (!input.fullDay && !input.startTime) {
      throw new AppError(400, 'Specify startTime or set fullDay to true.', 'VALIDATION_ERROR');
    }

    if (!input.fullDay && input.startTime) {
      const window = await this.assertValidTimeWindow(input.startTime);
      const conflict = await SlotModel.findOne({
        date: input.date,
        startTime: input.startTime,
        status: { $in: ['Held', 'Confirmed'] }
      });
      if (conflict) {
        throw new AppError(
          409,
          'Cannot block a slot that already has an active reservation.',
          'SLOT_CONFLICT'
        );
      }
      return BlockedSlotModel.create({
        date: input.date,
        startTime: window.startTime,
        endTime: input.endTime || window.endTime,
        fullDay: false,
        reason: input.reason,
        createdBy: new mongoose.Types.ObjectId(input.createdBy)
      });
    }

    return BlockedSlotModel.create({
      date: input.date,
      fullDay: true,
      reason: input.reason,
      createdBy: new mongoose.Types.ObjectId(input.createdBy)
    });
  },

  async unblockSlot(blockId: string): Promise<void> {
    const deleted = await BlockedSlotModel.findByIdAndDelete(blockId);
    if (!deleted) {
      throw new AppError(404, 'Blocked slot entry not found.', 'NOT_FOUND');
    }
  }
};
