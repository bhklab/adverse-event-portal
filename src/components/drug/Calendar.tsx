import { ChevronLeft, ChevronRight } from 'lucide-react';
import React, { useState } from 'react';
import { isSameDay } from '../../data/drugs';

const weekdayLabels = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

interface CalendarProps {
    selectedDate: Date;
    onSelect: (date: Date) => void;
}

// A simple month-view calendar for picking a single date.
const Calendar: React.FC<CalendarProps> = ({ selectedDate, onSelect }) => {
    // The month currently on screen (always the 1st of that month)
    const [visibleMonth, setVisibleMonth] = useState(
        new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
    );

    const today = new Date();
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstWeekday = visibleMonth.getDay(); // 0 = Sunday

    // Empty slots before the 1st, then one slot per day of the month
    const calendarSlots: (Date | null)[] = [];
    for (let index = 0; index < firstWeekday; index++) {
        calendarSlots.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
        calendarSlots.push(new Date(year, month, day));
    }

    function showMonth(offset: number) {
        setVisibleMonth(new Date(year, month + offset, 1));
    }

    function goToToday() {
        const todayWithoutTime = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
        onSelect(todayWithoutTime);
    }

    const monthLabel = visibleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

    return (
        <div className="flex flex-col gap-4 p-5 bg-primary border border-border rounded-3xl shadow-card">
            {/* Month navigation */}
            <div className="flex items-center justify-between">
                <button
                    className="flex items-center justify-center w-8 h-8 rounded-xl hover:bg-surface-hover cursor-pointer"
                    onClick={() => showMonth(-1)}
                    aria-label="Previous month"
                >
                    <ChevronLeft className="w-4 h-4 text-text-primary" />
                </button>
                <span className="text-headingSm text-text-primary font-semibold">{monthLabel}</span>
                <button
                    className="flex items-center justify-center w-8 h-8 rounded-xl hover:bg-surface-hover cursor-pointer"
                    onClick={() => showMonth(1)}
                    aria-label="Next month"
                >
                    <ChevronRight className="w-4 h-4 text-text-primary" />
                </button>
            </div>

            {/* Day grid */}
            <div className="grid grid-cols-7 gap-1 text-center">
                {weekdayLabels.map(label => (
                    <span key={label} className="py-1 text-bodyXs font-semibold text-text-secondary">
                        {label}
                    </span>
                ))}

                {calendarSlots.map((date, index) => {
                    if (date === null) {
                        return <span key={`empty-${index}`} />;
                    }

                    const isSelected = isSameDay(date, selectedDate);
                    const isToday = isSameDay(date, today);

                    return (
                        <button
                            key={date.toISOString()}
                            className={`h-9 rounded-xl text-bodySm cursor-pointer transition-colors ${
                                isSelected
                                    ? 'bg-interactive text-text-inverse font-semibold'
                                    : isToday
                                      ? 'border border-border-strong text-text-primary font-semibold hover:bg-surface-hover'
                                      : 'text-text-primary hover:bg-surface-hover'
                            }`}
                            onClick={() => onSelect(date)}
                        >
                            {date.getDate()}
                        </button>
                    );
                })}
            </div>

            <button
                className="self-start text-bodySm text-text-secondary hover:text-text-primary font-medium cursor-pointer"
                onClick={goToToday}
            >
                Pick today
            </button>
        </div>
    );
};

export default Calendar;
