import { Zap } from 'lucide-react';
import React from 'react';
import { addDays, getEntryKey, timelineCategories, type TimelineEntry } from '../../../data/drugs';
import {
    categoryStyles,
    getDateLabel,
    getDayLabel,
    getEntryStatus,
    getTriggerNote,
    statusStyles
} from './timelineShared';

interface TimelineAgendaProps {
    entries: TimelineEntry[];
    startDate: Date;
    todayDay: number;
}

interface DayGroup {
    day: number;
    entries: TimelineEntry[];
}

// Groups entries that start on the same day. Entries arrive sorted by start day.
function groupByStartDay(entries: TimelineEntry[]): DayGroup[] {
    const groups: DayGroup[] = [];
    for (const entry of entries) {
        const lastGroup = groups[groups.length - 1];
        if (lastGroup && lastGroup.day === entry.startDay) {
            lastGroup.entries.push(entry);
        } else {
            groups.push({ day: entry.startDay, entries: [entry] });
        }
    }
    return groups;
}

function describeRelativeDay(day: number, todayDay: number): string {
    const difference = day - todayDay;
    if (difference === 0) return 'Today';
    if (difference === 1) return 'Tomorrow';
    if (difference === -1) return 'Yesterday';
    if (difference > 0) return `In ${difference} days`;
    return `${-difference} days ago`;
}

// A vertical, date-ordered schedule of when each event starts.
const TimelineAgenda: React.FC<TimelineAgendaProps> = ({ entries, startDate, todayDay }) => {
    const groups = groupByStartDay(entries);

    // The "Today" divider goes before the first group that has not happened yet.
    // If a group starts exactly today, its own heading already says "Today",
    // so no divider is needed.
    const firstFutureIndex = groups.findIndex(group => group.day >= todayDay);
    const hasGroupToday = groups.some(group => group.day === todayDay);
    const showTodayDivider = todayDay >= 0 && !hasGroupToday;

    return (
        <div className="relative flex flex-col gap-8 pl-10 sm:pl-8">
            {/* The vertical rail running through every date */}
            <span className="absolute left-3.5 top-2 bottom-2 w-0.5 rounded-full bg-border sm:left-2.5" />

            {groups.map((group, index) => {
                const groupDate = addDays(startDate, group.day);
                const isPast = group.day < todayDay;
                const isToday = group.day === todayDay;

                return (
                    <React.Fragment key={group.day}>
                        {showTodayDivider && index === firstFutureIndex && <TodayDivider todayDay={todayDay} />}

                        <div className="relative flex flex-col gap-3">
                            {/* Dot on the rail */}
                            <span
                                className={`absolute -left-8.5 top-1.5 w-4 h-4 rounded-full border-4 sm:-left-7.5 ${
                                    isToday
                                        ? 'bg-interactive border-tertiary'
                                        : isPast
                                          ? 'bg-border-strong border-background'
                                          : 'bg-primary border-interactive'
                                }`}
                            />

                            {/* Date heading */}
                            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                <h3
                                    className={`text-headingLg font-semibold ${isPast ? 'text-text-secondary' : 'text-text-primary'}`}
                                >
                                    {groupDate.toLocaleDateString(undefined, {
                                        weekday: 'short',
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric'
                                    })}
                                </h3>
                                <span className="text-bodySm font-semibold text-text-secondary">Day {group.day}</span>
                                <span className="text-bodySm text-text-secondary">· {describeRelativeDay(group.day, todayDay)}</span>
                            </div>

                            {/* Event cards for this date */}
                            <div className="flex flex-col gap-3">
                                {group.entries.map(entry => {
                                    const styles = categoryStyles[entry.category];
                                    const status = getEntryStatus(entry, todayDay);
                                    const triggerNote = getTriggerNote(entry, startDate);

                                    return (
                                        <div
                                            key={getEntryKey(entry)}
                                            className={`flex flex-col gap-3 p-5 bg-primary border border-border border-l-4 rounded-2xl shadow-card transition-shadow hover:shadow-md ${
                                                styles.accentBorder
                                            } ${status.status === 'completed' ? 'opacity-60' : ''}`}
                                        >
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span
                                                    className={`px-2.5 py-0.5 rounded-full border text-bodyXs font-semibold ${styles.chip}`}
                                                >
                                                    {timelineCategories.find(category => category.key === entry.category)?.label}
                                                </span>
                                                <span
                                                    className={`px-2.5 py-0.5 rounded-full border text-bodyXs font-semibold ${
                                                        statusStyles[status.status]
                                                    }`}
                                                >
                                                    {status.text}
                                                </span>
                                                <span className="ml-auto text-bodySm text-text-secondary sm:ml-0">
                                                    <span className="font-semibold text-text-primary">{getDayLabel(entry)}</span>{' '}
                                                    · {getDateLabel(entry, startDate)}
                                                </span>
                                            </div>
                                            {triggerNote && (
                                                <span className="flex items-center gap-1.5 text-bodySm font-medium text-amber-700">
                                                    <Zap className="w-3.5 h-3.5" />
                                                    Triggered by: {triggerNote}
                                                </span>
                                            )}
                                            <p className="text-bodyMd text-text-primary leading-relaxed">{entry.details}</p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </React.Fragment>
                );
            })}

            {/* Every event has already started: today sits after the last group */}
            {showTodayDivider && firstFutureIndex === -1 && <TodayDivider todayDay={todayDay} />}
        </div>
    );
};

const TodayDivider: React.FC<{ todayDay: number }> = ({ todayDay }) => (
    <div className="relative flex items-center gap-3">
        <span className="absolute -left-9 w-5 h-5 rounded-full bg-interactive ring-4 ring-tertiary sm:-left-8" />
        <span className="px-3 py-1 rounded-full bg-interactive text-text-inverse text-bodyXs font-semibold">
            Today · Day {todayDay}
        </span>
        <span className="flex-1 h-px bg-interactive/30" />
    </div>
);

export default TimelineAgenda;
