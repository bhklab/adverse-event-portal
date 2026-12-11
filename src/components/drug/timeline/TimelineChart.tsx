import { ChevronDown, Zap } from 'lucide-react';
import React, { useState } from 'react';
import { addDays, getEntryKey, timelineCategories, type TimelineEntry } from '../../../data/drugs';
import {
    categoryStyles,
    dayToPercent,
    formatShortDate,
    formatTickDay,
    getDateLabel,
    getDayLabel,
    getEntryStatus,
    getTicks,
    getTriggerNote,
    statusStyles,
    type ScaleMode
} from './timelineShared';

interface TimelineChartProps {
    entries: TimelineEntry[];
    startDate: Date;
    todayDay: number;
    lastChartDay: number;
    scaleMode: ScaleMode;
}

// Gantt-style chart: a label column on the left and a shared time axis on the right.
const TimelineChart: React.FC<TimelineChartProps> = ({ entries, startDate, todayDay, lastChartDay, scaleMode }) => {
    const [openRowKey, setOpenRowKey] = useState<string | null>(null);

    function toPercent(day: number): number {
        return dayToPercent(day, lastChartDay, scaleMode);
    }

    const ticks = getTicks(lastChartDay, scaleMode);
    const todayIsOnChart = todayDay >= 0 && todayDay <= lastChartDay;
    const todayPercent = todayIsOnChart ? toPercent(todayDay) : null;

    // Faint vertical lines at each tick, plus the "today" line, drawn inside every row.
    // Rows sit flush against each other so the lines look continuous.
    const backgroundLines = (
        <>
            {ticks.map(day => (
                <span
                    key={day}
                    className="absolute inset-y-0 w-px bg-border-subtle"
                    style={{ left: `${toPercent(day)}%` }}
                />
            ))}
            {todayPercent !== null && (
                <span className="absolute inset-y-0 w-0.5 -ml-px bg-interactive/70" style={{ left: `${todayPercent}%` }} />
            )}
        </>
    );

    return (
        <div className="flex flex-col bg-primary border border-border rounded-3xl shadow-card overflow-hidden">
            {/* Axis */}
            <div className="flex bg-secondary border-b border-border">
                <div className="w-80 shrink-0 px-6 py-4 text-bodyXs font-semibold text-text-secondary uppercase tracking-wide md:w-56 smd:w-40">
                    Event
                </div>
                <div className="relative flex-1 h-16 mr-10 ml-4">
                    {ticks.map(day => (
                        <div
                            key={day}
                            className="absolute top-3 flex flex-col items-center -translate-x-1/2"
                            style={{ left: `${toPercent(day)}%` }}
                        >
                            <span className="text-bodyXs font-semibold text-text-primary whitespace-nowrap">
                                {formatTickDay(day)}
                            </span>
                            <span className="text-bodyXs text-text-secondary whitespace-nowrap smd:hidden">
                                {formatShortDate(addDays(startDate, day))}
                            </span>
                        </div>
                    ))}

                    {todayPercent !== null && (
                        <span
                            className="absolute bottom-0 translate-y-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-interactive text-text-inverse text-bodyXs font-semibold z-10"
                            style={{ left: `${todayPercent}%` }}
                        >
                            Today
                        </span>
                    )}
                </div>
            </div>

            {/* Rows */}
            {entries.map(entry => {
                const rowKey = getEntryKey(entry);
                const triggerNote = getTriggerNote(entry, startDate);
                const isOpen = openRowKey === rowKey;
                const styles = categoryStyles[entry.category];
                const status = getEntryStatus(entry, todayDay);
                const isCompleted = status.status === 'completed';

                const isSingleDay = entry.endDay === entry.startDay;
                const isOngoing = entry.endDay === null;
                const barLeft = toPercent(entry.startDay);
                const barRight = toPercent(entry.endDay ?? lastChartDay);

                return (
                    <div key={rowKey} className="border-b border-border-subtle last:border-b-0">
                        <div
                            className={`flex cursor-pointer transition-colors ${isOpen ? 'bg-surface-hover' : 'hover:bg-surface-hover'}`}
                            onClick={() => setOpenRowKey(isOpen ? null : rowKey)}
                        >
                            {/* Label column */}
                            <div className="flex w-80 shrink-0 items-center gap-3 px-6 py-3.5 md:w-56 smd:w-40">
                                <span className={`w-2.5 h-2.5 shrink-0 rounded-full ${styles.dot}`} />
                                <div className="flex flex-col min-w-0 gap-0.5">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`text-bodySm font-semibold whitespace-nowrap ${
                                                isCompleted ? 'text-text-disabled' : 'text-text-primary'
                                            }`}
                                        >
                                            {getDayLabel(entry)}
                                        </span>
                                        <span
                                            className={`px-2 py-px rounded-full border text-bodyXs font-medium whitespace-nowrap md:hidden ${
                                                statusStyles[status.status]
                                            }`}
                                        >
                                            {status.text}
                                        </span>
                                    </div>
                                    <span className="text-bodyXs text-text-secondary truncate">
                                        {entry.triggeredOnDay !== null && (entry.trigger ?? 'Triggered') + ' · '}
                                        {entry.details}
                                    </span>
                                </div>
                                <ChevronDown
                                    className={`w-4 h-4 ml-auto shrink-0 text-text-secondary transition-transform duration-200 ${
                                        isOpen ? 'rotate-180' : ''
                                    }`}
                                />
                            </div>

                            {/* Time track */}
                            <div className="relative flex-1 mr-10 ml-4">
                                {backgroundLines}

                                {isSingleDay ? (
                                    // A one-day event is drawn as a diamond milestone
                                    <span
                                        className={`absolute top-1/2 w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-sm ring-2 ring-primary shadow-sm ${
                                            styles.dot
                                        } ${isCompleted ? 'opacity-40' : ''}`}
                                        style={{ left: `${barLeft}%` }}
                                        title={`${getDayLabel(entry)} · ${getDateLabel(entry, startDate)}`}
                                    />
                                ) : (
                                    <span
                                        className={`absolute top-1/2 h-3 -translate-y-1/2 min-w-3 rounded-full shadow-sm ${
                                            isOngoing ? `${styles.fade} rounded-r-none` : styles.bar
                                        } ${isCompleted ? 'opacity-40' : ''}`}
                                        style={{ left: `${barLeft}%`, width: `${barRight - barLeft}%` }}
                                        title={`${getDayLabel(entry)} · ${getDateLabel(entry, startDate)}`}
                                    />
                                )}
                            </div>
                        </div>

                        {/* Expanded details */}
                        {isOpen && (
                            <div className="flex flex-col gap-3 px-6 py-5 bg-secondary border-t border-border-subtle animate-show">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className={`px-2.5 py-0.5 rounded-full border text-bodyXs font-semibold ${styles.chip}`}>
                                        {timelineCategories.find(category => category.key === entry.category)?.label}
                                    </span>
                                    <span
                                        className={`px-2.5 py-0.5 rounded-full border text-bodyXs font-semibold ${
                                            statusStyles[status.status]
                                        }`}
                                    >
                                        {status.text}
                                    </span>
                                    <span className="text-bodySm text-text-primary font-semibold">{getDayLabel(entry)}</span>
                                    <span className="text-bodySm text-text-secondary">{getDateLabel(entry, startDate)}</span>
                                </div>
                                {triggerNote && (
                                    <span className="flex items-center gap-1.5 text-bodySm font-medium text-amber-700">
                                        <Zap className="w-3.5 h-3.5" />
                                        Triggered by: {triggerNote}
                                    </span>
                                )}
                                <p className="max-w-4xl text-bodyMd text-text-primary leading-relaxed">{entry.details}</p>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

export default TimelineChart;
