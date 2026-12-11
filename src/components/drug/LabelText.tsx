import { TriangleAlert } from 'lucide-react';
import React from 'react';
import type { DailyMedLabel } from '../../data/drugs';

// Label text arrives as one long string. Numbered subsections such as
// "5.1 Hypersensitivity: ..." are split out so they can be read separately.
const SUBSECTION_START = /(?=\b\d{1,2}\.\d{1,2} [A-Z][^.:]{2,80}:)/;
const SUBSECTION_HEADING = /^(\d{1,2}\.\d{1,2} [A-Z][^.:]{2,80}):\s*/;

interface Paragraph {
    heading: string | null;
    body: string;
}

function splitIntoParagraphs(text: string): Paragraph[] {
    return text
        .split(SUBSECTION_START)
        .map(part => part.trim())
        .filter(part => part.length > 0)
        .map(part => {
            const match = part.match(SUBSECTION_HEADING);
            if (match) {
                return { heading: match[1], body: part.slice(match[0].length) };
            }
            return { heading: null, body: part };
        });
}

const sections: { key: keyof DailyMedLabel; title: string }[] = [
    { key: 'boxed_warning', title: 'Boxed warning' },
    { key: 'warnings_and_precautions', title: 'Warnings and precautions' },
    { key: 'adverse_reactions', title: 'Adverse reactions' }
];

const LabelText: React.FC<{ label: DailyMedLabel }> = ({ label }) => {
    return (
        <div className="flex flex-col gap-6">
            {sections.map(section => {
                const text = label[section.key] as string | null;
                const isBoxedWarning = section.key === 'boxed_warning';

                if (!text) {
                    return (
                        <div
                            key={section.key}
                            className="flex items-center justify-between px-6 py-4 rounded-3xl border border-dashed border-border-strong"
                        >
                            <span className="text-headingSm text-text-primary font-semibold">{section.title}</span>
                            <span className="text-bodySm text-text-secondary">None on label</span>
                        </div>
                    );
                }

                return (
                    <div
                        key={section.key}
                        className={`flex flex-col gap-4 p-6 rounded-3xl border ${
                            isBoxedWarning ? 'bg-red-50 border-red-200' : 'bg-primary border-border shadow-card'
                        }`}
                    >
                        <div className="flex items-center gap-2">
                            {isBoxedWarning && <TriangleAlert className="w-5 h-5 text-red-600" />}
                            <h3
                                className={`text-headingLg font-semibold ${isBoxedWarning ? 'text-red-700' : 'text-text-primary'}`}
                            >
                                {section.title}
                            </h3>
                        </div>

                        <div className="flex flex-col gap-4 max-w-5xl">
                            {splitIntoParagraphs(text).map((paragraph, index) => (
                                <div key={index} className="flex flex-col gap-1">
                                    {paragraph.heading && (
                                        <h4 className="text-headingSm text-text-primary font-semibold">{paragraph.heading}</h4>
                                    )}
                                    <p className="text-bodyMd text-text-secondary leading-relaxed">{paragraph.body}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default LabelText;
