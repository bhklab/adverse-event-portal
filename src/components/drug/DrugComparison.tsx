import { Check, GitCompareArrows, Search, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { findCtcaeTerm, type Drug } from '../../data/drugs';

export const MIN_COMPARE = 2;
export const MAX_COMPARE = 4;

type ComparisonFilter = 'all' | 'shared' | 'unique';

const filterOptions: { value: ComparisonFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'shared', label: 'Shared by all' },
    { value: 'unique', label: 'Unique to one' }
];

interface ComparisonRow {
    term: string;
    soc: string;
    drugCount: number; // how many of the selected drugs list this term
    presentIn: boolean[]; // one entry per selected drug, in the same order
}

interface DrugComparisonProps {
    drugs: Drug[];
    onRemove: (cid: number) => void;
    onClear: () => void;
}

const DrugComparison: React.FC<DrugComparisonProps> = ({ drugs, onRemove, onClear }) => {
    const [filter, setFilter] = useState<ComparisonFilter>('all');
    const [termSearch, setTermSearch] = useState('');

    // Build one row per adverse event that appears in any selected drug.
    const rows = useMemo(() => {
        const allTerms = new Set<string>();
        for (const drug of drugs) {
            drug.ctcae_ae.forEach(term => allTerms.add(term));
        }

        const result: ComparisonRow[] = [];
        for (const term of allTerms) {
            const presentIn = drugs.map(drug => drug.ctcae_ae.includes(term));
            result.push({
                term: term,
                soc: findCtcaeTerm(term)?.soc ?? '',
                drugCount: presentIn.filter(Boolean).length,
                presentIn: presentIn
            });
        }

        // Most widely shared terms first, then alphabetical
        return result.sort((first, second) => second.drugCount - first.drugCount || first.term.localeCompare(second.term));
    }, [drugs]);

    const sharedCount = rows.filter(row => row.drugCount === drugs.length).length;
    const uniqueCount = rows.filter(row => row.drugCount === 1).length;

    const visibleRows = rows.filter(row => {
        if (filter === 'shared' && row.drugCount !== drugs.length) return false;
        if (filter === 'unique' && row.drugCount !== 1) return false;

        const query = termSearch.trim().toLowerCase();
        if (query === '') return true;
        return row.term.toLowerCase().includes(query) || row.soc.toLowerCase().includes(query);
    });

    // Empty state: not enough drugs selected yet
    if (drugs.length < MIN_COMPARE) {
        return (
            <div className="flex flex-col items-center justify-center gap-4 p-10 text-center bg-primary border border-dashed border-border-strong rounded-4xl">
                <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-secondary border border-border-subtle">
                    <GitCompareArrows className="w-6 h-6 text-text-primary" />
                </div>
                <div className="flex flex-col gap-1">
                    <h2 className="text-headingLg text-text-primary font-semibold">Compare MedDRA Adverse Events</h2>
                    <p className="text-bodyMd text-text-secondary">
                        Select {MIN_COMPARE} to {MAX_COMPARE} drugs from the list to compare their MedDRA Adverse
                        Events side by side.
                    </p>
                </div>
                {drugs.length === 1 && (
                    <p className="text-bodySm text-text-primary font-medium">
                        {drugs[0].title} selected. Pick at least one more.
                    </p>
                )}
            </div>
        );
    }

    return (
        <div className="flex flex-col bg-primary border border-border rounded-4xl shadow-card overflow-hidden">
            {/* Header */}
            <div className="flex flex-col gap-4 p-6 border-b border-border-subtle">
                <div className="flex items-center justify-between">
                    <h2 className="text-headingLg text-text-primary font-semibold">Comparing {drugs.length} drugs</h2>
                    <button
                        className="text-bodySm text-text-secondary hover:text-text-primary font-medium cursor-pointer"
                        onClick={onClear}
                    >
                        Clear all
                    </button>
                </div>

                {/* Selected drugs */}
                <div className="flex flex-wrap gap-2">
                    {drugs.map((drug, index) => (
                        <span
                            key={drug.cid}
                            className="flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-full bg-secondary border border-border text-bodySm text-text-primary"
                        >
                            <span className="font-semibold text-text-secondary">{index + 1}</span>
                            <span className="font-medium">{drug.title}</span>
                            <button
                                className="flex items-center justify-center w-5 h-5 rounded-full hover:bg-tertiary cursor-pointer"
                                onClick={() => onRemove(drug.cid)}
                                aria-label={`Remove ${drug.title} from comparison`}
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </span>
                    ))}
                </div>

                {/* Summary numbers */}
                <div className="grid grid-cols-3 gap-3">
                    <SummaryTile label="Total terms" value={rows.length} />
                    <SummaryTile label="Shared by all" value={sharedCount} />
                    <SummaryTile label="Unique to one" value={uniqueCount} />
                </div>

                {/* Filters */}
                <div className="flex flex-row gap-3 items-center sm:flex-col sm:items-stretch">
                    <div className="flex p-1 rounded-xl bg-secondary border border-border-subtle">
                        {filterOptions.map(option => (
                            <button
                                key={option.value}
                                className={`px-3 py-1.5 rounded-lg text-bodySm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                                    filter === option.value
                                        ? 'bg-primary text-text-primary shadow-button'
                                        : 'text-text-secondary hover:text-text-primary'
                                }`}
                                onClick={() => setFilter(option.value)}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                    <div className="flex flex-1 items-center gap-2 px-3 py-2 rounded-xl bg-primary border border-border focus-within:border-border-focus">
                        <Search className="w-4 h-4 text-text-secondary" />
                        <input
                            className="w-full bg-transparent text-bodySm text-text-primary placeholder:text-text-disabled outline-none"
                            placeholder="Filter terms or SOC"
                            value={termSearch}
                            onChange={event => setTermSearch(event.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* Comparison matrix */}
            <div className="max-h-150 overflow-auto">
                <table className="w-full text-bodySm">
                    <thead className="sticky top-0 bg-secondary z-10">
                        <tr className="text-left text-text-secondary">
                            <th className="px-6 py-3 font-semibold">MedDRA Adverse Event</th>
                            {drugs.map((drug, index) => (
                                <th key={drug.cid} className="px-2 py-3 font-semibold text-center" title={drug.title}>
                                    {index + 1}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {visibleRows.map(row => (
                            <tr key={row.term} className="border-t border-border-subtle hover:bg-surface-hover">
                                <td className="px-6 py-2.5">
                                    <div className="flex flex-col">
                                        <span className="text-text-primary font-medium">{row.term}</span>
                                        <span className="text-bodyXs text-text-secondary">{row.soc}</span>
                                    </div>
                                </td>
                                {row.presentIn.map((isPresent, index) => (
                                    <td key={drugs[index].cid} className="px-2 py-2.5 text-center">
                                        {isPresent ? (
                                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-interactive text-text-inverse">
                                                <Check className="w-3.5 h-3.5" />
                                            </span>
                                        ) : (
                                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-border-strong" />
                                        )}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>

                {visibleRows.length === 0 && (
                    <p className="px-6 py-10 text-center text-bodyMd text-text-secondary">No terms match this filter.</p>
                )}
            </div>
        </div>
    );
};

const SummaryTile: React.FC<{ label: string; value: number }> = ({ label, value }) => (
    <div className="flex flex-col gap-0.5 px-4 py-3 rounded-2xl bg-secondary border border-border-subtle">
        <span className="text-headingXl text-text-primary font-semibold">{value}</span>
        <span className="text-bodyXs text-text-secondary">{label}</span>
    </div>
);

export default DrugComparison;
