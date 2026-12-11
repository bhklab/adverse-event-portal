import { CalendarDays, ChevronDown } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { formatDate } from '../../data/drugs';
import Calendar from './Calendar';

interface DatePickerButtonProps {
    label: string;
    value: Date | null;
    placeholder?: string; // shown when no date is chosen yet
    onChange: (date: Date) => void;
    align?: 'left' | 'right'; // which edge the calendar lines up with
}

// A button showing a date that opens a calendar underneath it.
const DatePickerButton: React.FC<DatePickerButtonProps> = ({
    label,
    value,
    placeholder = 'Pick a date',
    onChange,
    align = 'left'
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    // Close the calendar when clicking anywhere outside it
    useEffect(() => {
        if (!isOpen) return;

        function handleClickOutside(event: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    // The calendar needs some date to open on; use today when none is chosen
    const now = new Date();
    const calendarDate = value ?? new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return (
        <div ref={containerRef} className="relative">
            <button
                className={`flex items-center gap-3 pl-3 pr-4 py-2 rounded-2xl border cursor-pointer transition-colors ${
                    isOpen ? 'bg-surface-hover border-border-focus' : 'bg-primary border-border hover:bg-surface-hover'
                }`}
                onClick={() => setIsOpen(!isOpen)}
            >
                <span
                    className={`flex items-center justify-center w-9 h-9 rounded-xl ${
                        value ? 'bg-interactive text-text-inverse' : 'bg-tertiary text-text-secondary'
                    }`}
                >
                    <CalendarDays className="w-4 h-4" />
                </span>
                <span className="flex flex-col items-start">
                    <span className="text-bodyXs font-semibold text-text-secondary uppercase tracking-wide">{label}</span>
                    <span className={`text-bodyMd font-semibold ${value ? 'text-text-primary' : 'text-text-disabled'}`}>
                        {value ? formatDate(value) : placeholder}
                    </span>
                </span>
                <ChevronDown
                    className={`w-4 h-4 text-text-secondary transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                />
            </button>

            {isOpen && (
                <div
                    className={`absolute top-full mt-2 w-80 z-30 shadow-xl rounded-3xl animate-show ${
                        align === 'right' ? 'right-0' : 'left-0'
                    }`}
                >
                    <Calendar
                        selectedDate={calendarDate}
                        onSelect={date => {
                            onChange(date);
                            setIsOpen(false);
                        }}
                    />
                </div>
            )}
        </div>
    );
};

export default DatePickerButton;
