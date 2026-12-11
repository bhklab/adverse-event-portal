import { CircleCheck, X, Zap } from 'lucide-react';
import React from 'react';
import { addDays, formatDate, getEntryKey, type TimelineEntry } from '../../../data/drugs';
import DatePickerButton from '../DatePickerButton';

// "Days 0–180 after", "Day 21 after", "Day 21 onwards after"
function getWindowAfterTrigger(entry: TimelineEntry): string {
    if (entry.endDay === null) return `From day ${entry.startDay} after, ongoing`;
    if (entry.endDay === entry.startDay) return `Day ${entry.startDay} after`;
    return `Days ${entry.startDay}–${entry.endDay} after`;
}

interface TriggeredPrecautionsProps {
    entries: TimelineEntry[]; // triggered entries with their original (unshifted) days
    triggerDates: Record<string, Date>;
    onSetDate: (entryKey: string, date: Date) => void;
    onClear: (entryKey: string) => void;
}

/**
 * Triggered precautions only apply after a specific event (for example the last
 * dose), so they are not placed on the treatment timeline until the user says
 * when that event happened.
 */
const TriggeredPrecautions: React.FC<TriggeredPrecautionsProps> = ({ entries, triggerDates, onSetDate, onClear }) => {
    if (entries.length === 0) return null;

    const scheduledCount = entries.filter(entry => triggerDates[getEntryKey(entry)] !== undefined).length;

    return (
        <div className="flex flex-col gap-4 p-6 bg-amber-50/40 border border-amber-200 rounded-3xl">
            <div className="flex items-start justify-between gap-4 smd:flex-col">
                <div className="flex items-start gap-3">
                    <span className="flex items-center justify-center w-9 h-9 shrink-0 rounded-xl bg-amber-100 text-amber-700">
                        <Zap className="w-4 h-4" />
                    </span>
                    <div className="flex flex-col gap-1">
                        <h3 className="text-headingLg text-text-primary font-semibold">Triggered precautions</h3>
                        <p className="max-w-3xl text-bodySm text-text-secondary">
                            These only apply once a specific event happens, and their days count from that event. Set the
                            date it happened to add the precaution to the timeline above.
                        </p>
                    </div>
                </div>
                <span className="shrink-0 px-3 py-1 rounded-full bg-primary border border-amber-200 text-bodySm font-medium text-amber-700">
                    {scheduledCount} of {entries.length} on timeline
                </span>
            </div>

            <div className="grid grid-cols-2 gap-3 wrap:grid-cols-1">
                {entries.map(entry => {
                    const entryKey = getEntryKey(entry);
                    const triggerDate = triggerDates[entryKey];
                    const isScheduled = triggerDate !== undefined;

                    return (
                        <div
                            key={entryKey}
                            className={`flex flex-col gap-4 p-5 bg-primary border rounded-2xl transition-shadow ${
                                isScheduled ? 'border-amber-400 shadow-md' : 'border-border shadow-card'
                            }`}
                        >
                            <div className="flex flex-col gap-1.5">
                                <span className="text-bodyXs font-semibold text-amber-700 uppercase tracking-wide">
                                    {getWindowAfterTrigger(entry)}
                                </span>
                                {entry.trigger ? (
                                    <>
                                        <span className="text-headingSm text-text-primary font-semibold">{entry.trigger}</span>
                                        <p className="text-bodySm text-text-secondary leading-relaxed">{entry.details}</p>
                                    </>
                                ) : (
                                    // No recognisable "After ...:" phrase, so the whole text describes the trigger
                                    <p className="text-bodyMd text-text-primary leading-relaxed">{entry.details}</p>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-3 mt-auto">
                                <DatePickerButton
                                    label="Event happened on"
                                    placeholder="Not yet"
                                    value={triggerDate ?? null}
                                    onChange={date => onSetDate(entryKey, date)}
                                />

                                {isScheduled && (
                                    <>
                                        <span className="flex items-center gap-1.5 text-bodySm text-text-secondary">
                                            <CircleCheck className="w-4 h-4 text-amber-600" />
                                            On timeline from {formatDate(addDays(triggerDate, entry.startDay))}
                                        </span>
                                        <button
                                            className="flex items-center gap-1 ml-auto px-2.5 py-1.5 rounded-lg text-bodySm font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
                                            onClick={() => onClear(entryKey)}
                                        >
                                            <X className="w-3.5 h-3.5" />
                                            Remove
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default TriggeredPrecautions;
