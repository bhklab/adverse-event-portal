import { ChevronDown, Search } from 'lucide-react';
import React, { useState } from 'react';
import { findCtcaeTerm, type CtcaeTerm } from '../../data/drugs';

// Header shading gets darker as the grade gets more severe.
const gradeHeaderStyles = [
    'bg-secondary text-text-primary',
    'bg-tertiary text-text-primary',
    'bg-border-strong text-text-primary',
    'bg-text-secondary text-text-inverse',
    'bg-interactive text-text-inverse'
];

interface CtcaeTermListProps {
    terms: string[];
}

const CtcaeTermList: React.FC<CtcaeTermListProps> = ({ terms }) => {
    const [search, setSearch] = useState('');
    const [openTerms, setOpenTerms] = useState<string[]>([]);

    // Enrich each term with its CTCAE details, then sort by SOC and term
    const enrichedTerms = terms
        .map(term => findCtcaeTerm(term))
        .filter((term): term is CtcaeTerm => term !== undefined)
        .sort((first, second) => first.soc.localeCompare(second.soc) || first.term.localeCompare(second.term));

    const query = search.trim().toLowerCase();
    const visibleTerms = enrichedTerms.filter(
        term =>
            term.term.toLowerCase().includes(query) ||
            term.soc.toLowerCase().includes(query) ||
            String(term.meddraCode).includes(query)
    );

    const allOpen = visibleTerms.length > 0 && visibleTerms.every(term => openTerms.includes(term.term));

    function toggleTerm(termName: string) {
        if (openTerms.includes(termName)) {
            setOpenTerms(openTerms.filter(open => open !== termName));
        } else {
            setOpenTerms([...openTerms, termName]);
        }
    }

    function toggleAll() {
        setOpenTerms(allOpen ? [] : visibleTerms.map(term => term.term));
    }

    if (terms.length === 0) {
        return (
            <div className="p-10 text-center rounded-3xl border border-dashed border-border-strong text-bodyMd text-text-secondary">
                No MedDRA Adverse Events are recorded for this drug.
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 sm:flex-col sm:items-stretch">
                <div className="flex flex-1 items-center gap-2 px-4 py-2.5 rounded-xl bg-primary border border-border focus-within:border-border-focus">
                    <Search className="w-4 h-4 text-text-secondary" />
                    <input
                        className="w-full bg-transparent text-bodyMd text-text-primary placeholder:text-text-disabled outline-none"
                        placeholder="Filter by term, SOC or MedDRA code"
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                    />
                </div>
                <button
                    className="px-4 py-2.5 rounded-xl bg-primary border border-border text-bodySm font-semibold text-text-primary hover:bg-surface-hover cursor-pointer"
                    onClick={toggleAll}
                >
                    {allOpen ? 'Collapse all' : 'Expand all'}
                </button>
            </div>

            <div className="flex flex-col bg-primary border border-border rounded-3xl shadow-card overflow-hidden">
                {/* Column headings */}
                <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-secondary text-bodyXs font-semibold text-text-secondary uppercase tracking-wide smd:hidden">
                    <span className="col-span-4">MedDRA Adverse Event</span>
                    <span className="col-span-2">MedDRA Code</span>
                    <span className="col-span-6">MedDRA SOC</span>
                </div>

                {visibleTerms.map(term => {
                    const isOpen = openTerms.includes(term.term);

                    return (
                        <div key={term.term} className="border-t border-border-subtle first:border-t-0">
                            <button
                                className={`grid grid-cols-12 gap-4 w-full px-6 py-4 text-left items-center hover:bg-surface-hover cursor-pointer smd:grid-cols-1 smd:gap-1 ${
                                    isOpen ? 'bg-secondary' : ''
                                }`}
                                onClick={() => toggleTerm(term.term)}
                            >
                                <span className="col-span-4 text-bodyMd text-text-primary font-semibold smd:col-span-1">
                                    {term.term}
                                </span>
                                <span className="col-span-2 text-bodySm text-text-secondary font-mono smd:col-span-1">
                                    {term.meddraCode}
                                </span>
                                <span className="col-span-6 flex items-center justify-between gap-4 text-bodySm text-text-secondary smd:col-span-1">
                                    {term.soc}
                                    <ChevronDown
                                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                                    />
                                </span>
                            </button>

                            {isOpen && (
                                <div className="flex flex-col gap-4 px-6 py-4 animate-show">
                                    <div className="flex flex-col gap-1">
                                        <span className="text-bodyXs font-semibold text-text-secondary uppercase tracking-wide">
                                            Definition
                                        </span>
                                        <p className="text-bodyMd text-text-primary leading-relaxed">
                                            {term.definition}
                                        </p>
                                    </div>

                                    {/* Grade 1 to 5 table */}
                                    <div className="grid grid-cols-5 rounded-2xl border border-border overflow-hidden md:grid-cols-1">
                                        {term.grades.map((gradeText, index) => (
                                            <div
                                                key={index}
                                                className="flex flex-col border-r border-border last:border-r-0 md:border-r-0 md:border-b md:last:border-b-0"
                                            >
                                                <span
                                                    className={`px-4 py-2 text-bodyXs font-semibold ${gradeHeaderStyles[index]}`}
                                                >
                                                    Grade {index + 1}
                                                </span>
                                                <p
                                                    className={`px-4 py-3 text-bodySm leading-relaxed ${
                                                        gradeText === '-' ? 'text-text-disabled' : 'text-text-primary'
                                                    }`}
                                                >
                                                    {gradeText === '-' ? 'Not applicable' : gradeText}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}

                {visibleTerms.length === 0 && (
                    <p className="px-6 py-10 text-center text-bodyMd text-text-secondary">No terms match “{search}”.</p>
                )}
            </div>
        </div>
    );
};

export default CtcaeTermList;
