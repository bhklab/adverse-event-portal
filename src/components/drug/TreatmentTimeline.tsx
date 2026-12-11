import { ChartGantt, ListOrdered } from 'lucide-react';
import React, { useState } from 'react';
import {
    daysBetween,
    getEntryKey,
    timelineCategories,
    type TimelineCategory,
    type TimelineEntry
} from '../../data/drugs';
import DatePickerButton from './DatePickerButton';
import TimelineAgenda from './timeline/TimelineAgenda';
import TimelineChart from './timeline/TimelineChart';
import TriggeredPrecautions from './timeline/TriggeredPrecautions';
import { categoryStyles, getEntryStatus, type ScaleMode } from './timeline/timelineShared';

type TimelineView = 'chart' | 'agenda';

// Beyond this many days, a linear chart squashes short events, so the
// compressed scale is used by default.
const COMPRESSED_SCALE_THRESHOLD_DAYS = 60;

function startOfToday(): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

interface TreatmentTimelineProps {
    entries: TimelineEntry[];
}

const TreatmentTimeline: React.FC<TreatmentTimelineProps> = ({ entries }) => {
    const [startDate, setStartDate] = useState(startOfToday);
    const [view, setView] = useState<TimelineView>('chart');
    const [hiddenCategories, setHiddenCategories] = useState<TimelineCategory[]>([]);

    // When each triggering event happened, keyed by entry. A triggered entry
    // is only placed on the timeline once its date is set here.
    const [triggerDates, setTriggerDates] = useState<Record<string, Date>>({});

    // Triggered entries wait in their own panel; everything else is scheduled from day 0
    const triggeredEntries = entries.filter(entry => entry.category === 'adverse_event_triggered');
    const scheduledEntries: TimelineEntry[] = [];

    for (const entry of entries) {
        if (entry.category !== 'adverse_event_triggered') {
            scheduledEntries.push(entry);
            continue;
        }

        const triggerDate = triggerDates[getEntryKey(entry)];
        if (triggerDate === undefined) continue;

        // Shift the entry so its days count from the trigger date instead of day 0
        const triggerDay = daysBetween(startDate, triggerDate);
        scheduledEntries.push({
            ...entry,
            startDay: entry.startDay + triggerDay,
            endDay: entry.endDay === null ? null : entry.endDay + triggerDay,
            triggeredOnDay: triggerDay
        });
    }
    scheduledEntries.sort((first, second) => first.startDay - second.startDay);

    // The chart spans from day 0 to a little past the last scheduled day
    const furthestDay =
        scheduledEntries.length > 0 ? Math.max(...scheduledEntries.map(entry => entry.endDay ?? entry.startDay)) : 0;
    const lastChartDay = Math.max(7, Math.ceil(furthestDay * 1.15));
    const [scaleMode, setScaleMode] = useState<ScaleMode>(
        furthestDay > COMPRESSED_SCALE_THRESHOLD_DAYS ? 'compressed' : 'linear'
    );

    function setTriggerDate(entryKey: string, date: Date) {
        setTriggerDates({ ...triggerDates, [entryKey]: date });
    }

    function clearTriggerDate(entryKey: string) {
        const remaining = { ...triggerDates };
        delete remaining[entryKey];
        setTriggerDates(remaining);
    }

    if (entries.length === 0) {
        return (
            <div className="p-10 text-center rounded-3xl border border-dashed border-border-strong text-bodyMd text-text-secondary">
                No timeline information is available for this drug.
            </div>
        );
    }

    // Today's position, counted in days from the treatment start date
    const todayDay = daysBetween(startDate, startOfToday());

    const visibleEntries = scheduledEntries.filter(entry => !hiddenCategories.includes(entry.category));

    // At-a-glance numbers (scheduled entries only)
    const activeCount = scheduledEntries.filter(entry => getEntryStatus(entry, todayDay).status === 'active').length;
    const nextWeekCount = scheduledEntries.filter(
        entry => entry.startDay > todayDay && entry.startDay <= todayDay + 7
    ).length;
    const upcomingCount = scheduledEntries.filter(entry => getEntryStatus(entry, todayDay).status === 'upcoming').length;

    function toggleCategory(category: TimelineCategory) {
        if (hiddenCategories.includes(category)) {
            setHiddenCategories(hiddenCategories.filter(hidden => hidden !== category));
        } else {
            setHiddenCategories([...hiddenCategories, category]);
        }
    }

    let treatmentProgressText = `Day ${todayDay} of treatment`;
    if (todayDay < 0) {
        treatmentProgressText = todayDay === -1 ? 'Treatment starts tomorrow' : `Treatment starts in ${-todayDay} days`;
    } else if (todayDay === 0) {
        treatmentProgressText = 'Treatment starts today';
    }

    return (
        <div className="flex flex-col gap-5">
            {/* Control bar: start date, progress and view options */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-primary border border-border rounded-3xl shadow-card">
                <div className="flex flex-wrap items-center gap-4">
                    <DatePickerButton label="Treatment start" value={startDate} onChange={setStartDate} />
                    <div className="flex flex-col">
                        <span className="text-bodyXs font-semibold text-text-secondary uppercase tracking-wide">Progress</span>
                        <span className="text-bodyMd font-semibold text-text-primary">{treatmentProgressText}</span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    {view === 'chart' && (
                        <SegmentedControl
                            options={[
                                { value: 'compressed', label: 'Compressed' },
                                { value: 'linear', label: 'Linear' }
                            ]}
                            value={scaleMode}
                            onChange={setScaleMode}
                        />
                    )}
                    <SegmentedControl
                        options={[
                            { value: 'chart', label: 'Chart', icon: <ChartGantt className="w-4 h-4" /> },
                            { value: 'agenda', label: 'Agenda', icon: <ListOrdered className="w-4 h-4" /> }
                        ]}
                        value={view}
                        onChange={setView}
                    />
                </div>
            </div>

            {/* At-a-glance tiles */}
            <div className="grid grid-cols-3 gap-4 smd:grid-cols-1">
                <GlanceTile value={activeCount} label="Active today" isHighlighted={activeCount > 0} />
                <GlanceTile value={nextWeekCount} label="Starting in the next 7 days" />
                <GlanceTile value={upcomingCount} label="Still to come" />
            </div>

            {/* Category legend, which also filters */}
            <div className="flex flex-wrap items-center gap-2">
                {timelineCategories.map(category => {
                    const count = scheduledEntries.filter(entry => entry.category === category.key).length;
                    if (count === 0) return null;

                    const isHidden = hiddenCategories.includes(category.key);
                    const styles = categoryStyles[category.key];

                    return (
                        <button
                            key={category.key}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-bodySm font-medium cursor-pointer transition-all ${
                                isHidden ? 'bg-primary border-border text-text-disabled' : styles.chip
                            }`}
                            onClick={() => toggleCategory(category.key)}
                            aria-pressed={!isHidden}
                        >
                            <span className={`w-2 h-2 rounded-full ${isHidden ? 'bg-border-strong' : styles.dot}`} />
                            {category.label}
                            <span className="opacity-70">{count}</span>
                        </button>
                    );
                })}
                <span className="ml-2 text-bodyXs text-text-secondary">Click a category to show or hide it</span>
            </div>

            {visibleEntries.length === 0 ? (
                <div className="p-10 text-center rounded-3xl border border-dashed border-border-strong text-bodyMd text-text-secondary">
                    {scheduledEntries.length === 0
                        ? 'Nothing is scheduled yet. Set when a triggering event happened below to add it here.'
                        : 'All categories are hidden.'}
                </div>
            ) : view === 'chart' ? (
                <TimelineChart
                    entries={visibleEntries}
                    startDate={startDate}
                    todayDay={todayDay}
                    lastChartDay={lastChartDay}
                    scaleMode={scaleMode}
                />
            ) : (
                <TimelineAgenda entries={visibleEntries} startDate={startDate} todayDay={todayDay} />
            )}

            {view === 'chart' && scaleMode === 'compressed' && (
                <p className="text-bodyXs text-text-secondary">
                    Compressed scale: early days get more room so short windows stay visible next to long ones. Switch to
                    Linear for evenly spaced days.
                </p>
            )}

            <TriggeredPrecautions
                entries={triggeredEntries}
                triggerDates={triggerDates}
                onSetDate={setTriggerDate}
                onClear={clearTriggerDate}
            />
        </div>
    );
};

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

interface SegmentedControlProps<Value extends string> {
    options: { value: Value; label: string; icon?: React.ReactNode }[];
    value: Value;
    onChange: (value: Value) => void;
}

function SegmentedControl<Value extends string>({ options, value, onChange }: SegmentedControlProps<Value>) {
    return (
        <div className="flex p-1 rounded-xl bg-tertiary">
            {options.map(option => (
                <button
                    key={option.value}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-bodySm font-semibold cursor-pointer transition-colors ${
                        value === option.value
                            ? 'bg-primary text-text-primary shadow-button'
                            : 'text-text-secondary hover:text-text-primary'
                    }`}
                    onClick={() => onChange(option.value)}
                >
                    {option.icon}
                    {option.label}
                </button>
            ))}
        </div>
    );
}

const GlanceTile: React.FC<{ value: number; label: string; isHighlighted?: boolean }> = ({
    value,
    label,
    isHighlighted = false
}) => (
    <div
        className={`flex items-center gap-4 px-5 py-4 rounded-3xl border ${
            isHighlighted ? 'bg-interactive border-interactive' : 'bg-primary border-border shadow-card'
        }`}
    >
        <span className={`text-heading3Xl font-bold ${isHighlighted ? 'text-text-inverse' : 'text-text-primary'}`}>
            {value}
        </span>
        <span className={`text-bodySm font-medium ${isHighlighted ? 'text-text-inverse/80' : 'text-text-secondary'}`}>
            {label}
        </span>
    </div>
);

export default TreatmentTimeline;
