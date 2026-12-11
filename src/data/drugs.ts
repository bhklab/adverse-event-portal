import drugJson from '../../data/drug_adverse_events.json';
import ctcaeJson from '../../data/ctcae.json';

/* ------------------------------------------------------------------ */
/* Types describing the shape of the JSON files in /data               */
/* ------------------------------------------------------------------ */

export interface DailyMedLabel {
    unii: string | null;
    setid: string | null;
    spl_version: number | null;
    published_date: string | null;
    document_type: string | null;
    application_number: string | null;
    boxed_warning: string | null;
    warnings_and_precautions: string | null;
    adverse_reactions: string | null;
}

// Each timeline group maps a day range (e.g. "1-4", "21", "28+") to a description.
export type TimelineGroup = Record<string, string>;

export interface DrugTimeline {
    adverse_events: TimelineGroup;
    adverse_event_monitoring: TimelineGroup;
    adverse_event_triggered: TimelineGroup;
    adverse_event_other: TimelineGroup;
}

export interface Drug {
    cid: number;
    title: string;
    molecule_chembl_id: string | null;
    fda_approval: boolean | null;
    atc_code: string | null;
    dailymed_label: DailyMedLabel;
    ctcae_ae: string[];
    timeline: DrugTimeline;
}

// A CTCAE term with the source column names renamed to friendlier ones.
export interface CtcaeTerm {
    term: string;
    meddraCode: number;
    soc: string;
    definition: string;
    grades: string[]; // Grade 1 to Grade 5, in order
}

/* ------------------------------------------------------------------ */
/* Loading the data                                                    */
/* ------------------------------------------------------------------ */

export const allDrugs = drugJson as unknown as Drug[];

// Only drugs that have a DailyMed label are listed in the index.
export const indexedDrugs = allDrugs
    .filter(drug => drug.dailymed_label.setid !== null)
    .sort((first, second) => first.title.localeCompare(second.title));

export function findDrugByCid(cid: number): Drug | undefined {
    return allDrugs.find(drug => drug.cid === cid);
}

interface RawCtcaeRow {
    'CTCAE v6.0 MedDRA 28.0 LLT Code': number;
    'CTCAE v6.0 MedDRA 28.0 SOC': string;
    'CTCAE v6.0 MedDRA 28.0 Term': string;
    'Grade 1': string;
    'Grade 2': string;
    'Grade 3': string;
    'Grade 4': string;
    'Grade 5': string;
    Definition: string;
}

// Lookup table keyed by lower-cased term, so "Dry eye" and "Dry Eye" both match.
const ctcaeByTerm = new Map<string, CtcaeTerm>();

for (const row of ctcaeJson as unknown as RawCtcaeRow[]) {
    const term = row['CTCAE v6.0 MedDRA 28.0 Term'].trim();
    ctcaeByTerm.set(term.toLowerCase(), {
        term: term,
        meddraCode: row['CTCAE v6.0 MedDRA 28.0 LLT Code'],
        soc: row['CTCAE v6.0 MedDRA 28.0 SOC'],
        definition: row.Definition,
        grades: [row['Grade 1'], row['Grade 2'], row['Grade 3'], row['Grade 4'], row['Grade 5']]
    });
}

export function findCtcaeTerm(term: string): CtcaeTerm | undefined {
    return ctcaeByTerm.get(term.trim().toLowerCase());
}

/* ------------------------------------------------------------------ */
/* Timeline helpers                                                    */
/* ------------------------------------------------------------------ */

export type TimelineCategory = keyof DrugTimeline;

export const timelineCategories: { key: TimelineCategory; label: string }[] = [
    { key: 'adverse_events', label: 'Adverse events' },
    { key: 'adverse_event_monitoring', label: 'Monitoring' },
    { key: 'adverse_event_triggered', label: 'Triggered precautions' },
    { key: 'adverse_event_other', label: 'Other' }
];

/*
 * What each category means:
 *   adverse_events            events to watch for, and the day ranges they may occur in
 *   adverse_event_monitoring  general recurring monitoring
 *   adverse_event_triggered   actions or monitoring that start only after a specific
 *                             event happens (e.g. "After the last dose"). Their day
 *                             ranges count from that event, not from the treatment start.
 *   adverse_event_other       anything outside the other categories
 */
export interface TimelineEntry {
    category: TimelineCategory;
    rangeLabel: string; // the original key, e.g. "7-14"
    startDay: number;
    endDay: number | null; // null means "ongoing" (keys like "28+")
    description: string;
    // Triggered entries only: the event that starts the clock, e.g. "After the last dose".
    // null when the text does not name it in a recognisable way.
    trigger: string | null;
    // The description with the trigger phrase removed (same as description otherwise)
    details: string;
    // Set only once the user has entered when the trigger happened: the treatment
    // day it happened on. startDay and endDay are then already shifted by this amount.
    triggeredOnDay: number | null;
}

// Matches a leading trigger phrase such as "After the last dose: ..."
const TRIGGER_PREFIX = /^\s*((?:after|following|upon|when|if|once|from)\b[^:]{1,140}):\s*/i;

export function splitTrigger(description: string): { trigger: string | null; details: string } {
    const match = description.match(TRIGGER_PREFIX);
    if (!match) {
        return { trigger: null, details: description };
    }
    return { trigger: match[1].trim(), details: description.slice(match[0].length) };
}

// A stable id for an entry within one drug (day ranges are unique per category)
export function getEntryKey(entry: TimelineEntry): string {
    return `${entry.category}-${entry.rangeLabel}`;
}

/**
 * Turns a timeline key into start and end days.
 *   "21"   -> day 21 only
 *   "7-14" -> day 7 to day 14
 *   "28+"  -> day 28 onwards
 */
export function parseDayRange(rangeLabel: string): { startDay: number; endDay: number | null } {
    if (rangeLabel.endsWith('+')) {
        return { startDay: Number(rangeLabel.slice(0, -1)), endDay: null };
    }

    if (rangeLabel.includes('-')) {
        const [start, end] = rangeLabel.split('-');
        return { startDay: Number(start), endDay: Number(end) };
    }

    const day = Number(rangeLabel);
    return { startDay: day, endDay: day };
}

export function getTimelineEntries(drug: Drug): TimelineEntry[] {
    const entries: TimelineEntry[] = [];

    for (const category of timelineCategories) {
        const group = drug.timeline[category.key];

        for (const [rangeLabel, description] of Object.entries(group)) {
            const { startDay, endDay } = parseDayRange(rangeLabel);

            let trigger: string | null = null;
            let details = description;
            if (category.key === 'adverse_event_triggered') {
                const split = splitTrigger(description);
                trigger = split.trigger;
                details = split.details;
            }

            entries.push({
                category: category.key,
                rangeLabel,
                startDay,
                endDay,
                description,
                trigger,
                details,
                triggeredOnDay: null
            });
        }
    }

    // Earliest events first
    return entries.sort((first, second) => first.startDay - second.startDay);
}

/* ------------------------------------------------------------------ */
/* Date helpers (all dates are local, with no time of day)            */
/* ------------------------------------------------------------------ */

export function addDays(date: Date, days: number): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function formatDate(date: Date): string {
    return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function isSameDay(first: Date, second: Date): boolean {
    return (
        first.getFullYear() === second.getFullYear() &&
        first.getMonth() === second.getMonth() &&
        first.getDate() === second.getDate()
    );
}

export function daysBetween(from: Date, to: Date): number {
    const millisecondsPerDay = 1000 * 60 * 60 * 24;
    // Math.round handles daylight-saving shifts of one hour
    return Math.round((to.getTime() - from.getTime()) / millisecondsPerDay);
}
