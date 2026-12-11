import { addDays, formatDate, type TimelineCategory, type TimelineEntry } from '../../../data/drugs';

/* ------------------------------------------------------------------ */
/* Colours: one per category, from the built-in Tailwind palette       */
/* ------------------------------------------------------------------ */

export interface CategoryStyle {
    bar: string; // solid bar
    fade: string; // ongoing bar that trails off to the right
    dot: string; // small dot and milestone marker
    chip: string; // soft label background
    accentBorder: string; // coloured left edge on agenda cards
}

export const categoryStyles: Record<TimelineCategory, CategoryStyle> = {
    adverse_events: {
        bar: 'bg-rose-400',
        fade: 'bg-linear-to-r from-rose-400 to-rose-100',
        dot: 'bg-rose-500',
        chip: 'bg-rose-50 text-rose-700 border-rose-200',
        accentBorder: 'border-l-rose-400'
    },
    adverse_event_monitoring: {
        bar: 'bg-sky-400',
        fade: 'bg-linear-to-r from-sky-400 to-sky-100',
        dot: 'bg-sky-500',
        chip: 'bg-sky-50 text-sky-700 border-sky-200',
        accentBorder: 'border-l-sky-400'
    },
    adverse_event_triggered: {
        bar: 'bg-amber-400',
        fade: 'bg-linear-to-r from-amber-400 to-amber-100',
        dot: 'bg-amber-500',
        chip: 'bg-amber-50 text-amber-700 border-amber-200',
        accentBorder: 'border-l-amber-400'
    },
    adverse_event_other: {
        bar: 'bg-emerald-400',
        fade: 'bg-linear-to-r from-emerald-400 to-emerald-100',
        dot: 'bg-emerald-500',
        chip: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        accentBorder: 'border-l-emerald-400'
    }
};

/* ------------------------------------------------------------------ */
/* Where an entry stands relative to today                             */
/* ------------------------------------------------------------------ */

export type EntryStatus = 'upcoming' | 'active' | 'completed';

export interface StatusInfo {
    status: EntryStatus;
    text: string; // e.g. "Starts in 3 days"
}

function pluralDays(count: number): string {
    return count === 1 ? '1 day' : `${count} days`;
}

// todayDay is today's day number counted from the treatment start date.
export function getEntryStatus(entry: TimelineEntry, todayDay: number): StatusInfo {
    if (todayDay < entry.startDay) {
        const daysUntil = entry.startDay - todayDay;
        return { status: 'upcoming', text: daysUntil === 1 ? 'Tomorrow' : `In ${pluralDays(daysUntil)}` };
    }

    if (entry.endDay !== null && todayDay > entry.endDay) {
        const daysSince = todayDay - entry.endDay;
        return { status: 'completed', text: `Ended ${pluralDays(daysSince)} ago` };
    }

    if (entry.endDay === null) {
        return { status: 'active', text: 'Ongoing' };
    }

    if (entry.endDay === entry.startDay) {
        return { status: 'active', text: 'Today' };
    }

    const dayOfWindow = todayDay - entry.startDay + 1;
    const windowLength = entry.endDay - entry.startDay + 1;
    return { status: 'active', text: `Day ${dayOfWindow} of ${windowLength}` };
}

export const statusStyles: Record<EntryStatus, string> = {
    upcoming: 'bg-primary text-text-secondary border-border',
    active: 'bg-interactive text-text-inverse border-interactive',
    completed: 'bg-secondary text-text-disabled border-border-subtle'
};

/* ------------------------------------------------------------------ */
/* Labels                                                              */
/* ------------------------------------------------------------------ */

export function getDayLabel(entry: TimelineEntry): string {
    if (entry.endDay === null) return `Day ${entry.startDay}+`;
    if (entry.endDay === entry.startDay) return `Day ${entry.startDay}`;
    return `Days ${entry.startDay}–${entry.endDay}`;
}

export function getDateLabel(entry: TimelineEntry, startDate: Date): string {
    const firstDate = formatDate(addDays(startDate, entry.startDay));
    if (entry.endDay === null) return `${firstDate} onwards`;
    if (entry.endDay === entry.startDay) return firstDate;
    return `${firstDate} – ${formatDate(addDays(startDate, entry.endDay))}`;
}

// For a triggered entry placed on the timeline: "After the last dose · Dec 20, 2026"
export function getTriggerNote(entry: TimelineEntry, startDate: Date): string | null {
    if (entry.triggeredOnDay === null) return null;
    const triggerText = entry.trigger ?? 'Triggering event';
    return `${triggerText} · ${formatDate(addDays(startDate, entry.triggeredOnDay))}`;
}

/* ------------------------------------------------------------------ */
/* Chart scale                                                         */
/* ------------------------------------------------------------------ */

export type ScaleMode = 'compressed' | 'linear';

// "Nice" day values used for axis ticks on the compressed scale
const COMPRESSED_TICK_CANDIDATES = [0, 1, 3, 7, 14, 30, 60, 90, 180, 365, 730, 1095, 1825, 3650];

/**
 * Converts a day number into a position from 0 to 100 (percent of chart width).
 * The compressed scale uses a logarithm so that a 2-day window and a 2-year
 * window are both visible on the same chart.
 */
export function dayToPercent(day: number, lastChartDay: number, mode: ScaleMode): number {
    // Anything before the treatment start (e.g. a trigger dated earlier) sits at the left edge
    if (day < 0) day = 0;

    if (mode === 'linear') {
        return (day / lastChartDay) * 100;
    }
    return (Math.log(1 + day) / Math.log(1 + lastChartDay)) * 100;
}

export function getTicks(lastChartDay: number, mode: ScaleMode): number[] {
    if (mode === 'linear') {
        const tickCount = 5;
        const ticks: number[] = [];
        for (let index = 0; index < tickCount; index++) {
            ticks.push(Math.round((lastChartDay / (tickCount - 1)) * index));
        }
        return ticks;
    }

    // Keep ticks that fit on the chart and are not crowded together
    const minimumGapPercent = 8;
    const ticks: number[] = [];
    for (const candidate of COMPRESSED_TICK_CANDIDATES) {
        if (candidate > lastChartDay) break;

        const lastTick = ticks[ticks.length - 1];
        const isFarEnough =
            lastTick === undefined ||
            dayToPercent(candidate, lastChartDay, mode) - dayToPercent(lastTick, lastChartDay, mode) >= minimumGapPercent;

        if (isFarEnough) ticks.push(candidate);
    }
    return ticks;
}

// "Dec 15" style date for tight spaces such as axis labels
export function formatShortDate(date: Date): string {
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// Shorter tick text for long time spans: "Day 365" reads better as "1 yr"
export function formatTickDay(day: number): string {
    if (day >= 365 && day % 365 === 0) return `${day / 365} yr`;
    if (day >= 60 && day % 30 === 0) return `${day / 30} mo`;
    return `Day ${day}`;
}
