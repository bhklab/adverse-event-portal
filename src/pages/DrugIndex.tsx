import { Check, Search, X } from 'lucide-react';
import React from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import DrugComparison, { MAX_COMPARE } from '../components/drug/DrugComparison';
import { indexedDrugs, type Drug } from '../data/drugs';

// Adverse event chips on each card are limited to this many rows, followed by "+N more"
const MAX_TERM_ROWS = 2;
// Space between chips in pixels. Must match the gap-1.5 class used on the chip rows.
const CHIP_GAP_PX = 6;

function drugMatchesSearch(drug: Drug, query: string): boolean {
    const searchableText = [drug.title, String(drug.cid), drug.molecule_chembl_id ?? '', drug.atc_code ?? '']
        .join(' ')
        .toLowerCase();
    return searchableText.includes(query);
}

const DrugIndex: React.FC = () => {
    const navigate = useNavigate();

    // The search text and selected drugs live in the URL, so they survive
    // visiting a drug page and pressing back.
    const [searchParams, setSearchParams] = useSearchParams();
    const searchQuery = searchParams.get('q') ?? '';
    const selectedCids = (searchParams.get('compare') ?? '').split(',').filter(Boolean).map(Number);

    function updateParams(nextQuery: string, nextCids: number[]) {
        const params: Record<string, string> = {};
        if (nextQuery) params.q = nextQuery;
        if (nextCids.length > 0) params.compare = nextCids.join(',');
        setSearchParams(params, { replace: true });
    }

    function toggleSelected(cid: number) {
        if (selectedCids.includes(cid)) {
            updateParams(
                searchQuery,
                selectedCids.filter(selectedCid => selectedCid !== cid)
            );
        } else if (selectedCids.length < MAX_COMPARE) {
            updateParams(searchQuery, [...selectedCids, cid]);
        }
    }

    const normalizedQuery = searchQuery.trim().toLowerCase();
    const visibleDrugs = indexedDrugs.filter(drug => drugMatchesSearch(drug, normalizedQuery));

    // Keep the order in which the drugs were selected
    const selectedDrugs = selectedCids
        .map(cid => indexedDrugs.find(drug => drug.cid === cid))
        .filter((drug): drug is Drug => drug !== undefined);

    const selectionIsFull = selectedCids.length >= MAX_COMPARE;

    return (
        <div className="flex flex-col bg-background min-h-screen items-center">
            <div className="flex flex-col w-full max-w-screen-2xl px-12 pt-32 pb-20 gap-10 sm:px-6 animate-show">
                {/* Page header */}
                <div className="flex flex-col gap-3">
                    <h1 className="text-heading4Xl text-text-primary font-bold tracking-tight">Drug Index</h1>
                    <p className="text-headingMd text-text-secondary font-light leading-relaxed">
                        {indexedDrugs.length} drugs with DailyMed labels and MedDRA Adverse Events. Open a drug for its
                        full profile, or select up to {MAX_COMPARE} to compare.
                    </p>
                </div>

                {/* Search bar */}
                <div className="flex items-center gap-3 px-5 py-4 rounded-2xl bg-primary border border-border shadow-card focus-within:border-border-focus transition-colors">
                    <Search className="w-5 h-5 text-text-secondary" />
                    <input
                        autoFocus
                        className="w-full bg-transparent text-bodyLg text-text-primary placeholder:text-text-disabled outline-none"
                        placeholder="Search by drug name, CID, ChEMBL ID or ATC code"
                        value={searchQuery}
                        onChange={event => updateParams(event.target.value, selectedCids)}
                    />
                    {searchQuery && (
                        <button
                            className="flex items-center justify-center w-7 h-7 rounded-full hover:bg-tertiary cursor-pointer"
                            onClick={() => updateParams('', selectedCids)}
                            aria-label="Clear search"
                        >
                            <X className="w-4 h-4 text-text-secondary" />
                        </button>
                    )}
                </div>

                {/* Result count sits above both columns, so the drug cards and comparison panel line up */}
                <div className="flex flex-col gap-4">
                    <p className="text-bodySm text-text-secondary">
                        Showing {visibleDrugs.length} of {indexedDrugs.length} drugs
                    </p>

                    <div className="grid grid-cols-5 gap-8 items-start wrap:grid-cols-1">
                        {/* Drug list */}
                        <div className="col-span-3 flex flex-col gap-4 wrap:col-span-1">
                            <div className="grid grid-cols-2 gap-4 smd:grid-cols-1">
                                {visibleDrugs.map(drug => (
                                    <DrugCard
                                        key={drug.cid}
                                        drug={drug}
                                        isSelected={selectedCids.includes(drug.cid)}
                                        canSelect={!selectionIsFull}
                                        onOpen={() => navigate(`/drug/${drug.cid}`)}
                                        onToggleSelect={() => toggleSelected(drug.cid)}
                                    />
                                ))}
                            </div>

                            {visibleDrugs.length === 0 && (
                                <div className="p-12 text-center rounded-4xl border border-dashed border-border-strong text-bodyMd text-text-secondary">
                                    No drugs match “{searchQuery}”.
                                </div>
                            )}
                        </div>

                        {/* Live comparison panel, stays in view while scrolling */}
                        <div className="col-span-2 sticky top-28 wrap:col-span-1 wrap:static">
                            <DrugComparison
                                drugs={selectedDrugs}
                                onRemove={toggleSelected}
                                onClear={() => updateParams(searchQuery, [])}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

interface DrugCardProps {
    drug: Drug;
    isSelected: boolean;
    canSelect: boolean;
    onOpen: () => void;
    onToggleSelect: () => void;
}

const DrugCard: React.FC<DrugCardProps> = ({ drug, isSelected, canSelect, onOpen, onToggleSelect }) => {
    const selectDisabled = !isSelected && !canSelect;

    return (
        <div
            className={`group flex flex-col gap-4 p-6 bg-primary border rounded-3xl cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                isSelected ? 'border-interactive shadow-md' : 'border-border shadow-card hover:border-border-strong'
            }`}
            onClick={onOpen}
        >
            <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1 min-w-0">
                    <h2 className="text-headingLg text-text-primary font-semibold truncate">{drug.title}</h2>
                    <span className="text-bodyXs text-text-secondary">CID {drug.cid}</span>
                </div>

                {/* Compare checkbox. stopPropagation keeps the card from opening. */}
                <button
                    className={`flex items-center gap-2 shrink-0 px-3 py-1.5 rounded-xl border text-bodyXs font-semibold transition-colors ${
                        isSelected
                            ? 'bg-interactive border-interactive text-text-inverse'
                            : 'bg-primary border-border text-text-secondary hover:border-border-strong hover:text-text-primary'
                    } ${selectDisabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                    disabled={selectDisabled}
                    title={selectDisabled ? `You can compare up to ${MAX_COMPARE} drugs` : undefined}
                    onClick={event => {
                        event.stopPropagation();
                        onToggleSelect();
                    }}
                >
                    {isSelected ? <Check className="w-3.5 h-3.5" /> : null}
                    {isSelected ? 'Selected' : 'Compare'}
                </button>
            </div>

            <div className="flex flex-col gap-2">
                <span className="text-bodySm font-semibold text-text-secondary">
                    {drug.ctcae_ae.length} MedDRA Adverse Events
                </span>
                {drug.ctcae_ae.length === 0 ? (
                    <span className="text-bodySm text-text-disabled">None recorded</span>
                ) : (
                    <ClampedTermList terms={drug.ctcae_ae} />
                )}
            </div>
        </div>
    );
};

const TERM_CHIP_CLASS = 'px-2.5 py-1 rounded-lg bg-secondary border border-border-subtle text-bodyXs text-text-primary';
const MORE_LABEL_CLASS = 'px-2.5 py-1 rounded-lg text-bodyXs text-text-secondary font-medium';

/**
 * Shows as many term chips as fit in MAX_TERM_ROWS rows, then "+N more".
 * A hidden copy of every chip is laid out at the same width so we can see where each one wraps.
 */
const ClampedTermList: React.FC<{ terms: string[] }> = ({ terms }) => {
    const measureRef = React.useRef<HTMLDivElement>(null);
    const [visibleCount, setVisibleCount] = React.useState(terms.length);

    React.useLayoutEffect(() => {
        const measureBox = measureRef.current;
        if (!measureBox) return;

        const updateVisibleCount = () => {
            const chips = Array.from(measureBox.querySelectorAll<HTMLElement>('[data-term-chip]'));
            const moreLabel = measureBox.querySelector<HTMLElement>('[data-more-label]');
            if (chips.length === 0 || !moreLabel) return;

            // Each distinct top position is one row of chips
            const rowTops: number[] = [];
            for (const chip of chips) {
                if (!rowTops.includes(chip.offsetTop)) rowTops.push(chip.offsetTop);
            }

            // Everything fits within the row limit, so nothing needs hiding
            if (rowTops.length <= MAX_TERM_ROWS) {
                setVisibleCount(chips.length);
                return;
            }

            // Keep the chips in the allowed rows (chips are in order, so this is a prefix)
            const lastAllowedRowTop = rowTops[MAX_TERM_ROWS - 1];
            let count = chips.filter(chip => chip.offsetTop <= lastAllowedRowTop).length;

            // Drop chips from the end of the last row until "+N more" fits beside them
            const rowWidth = measureBox.clientWidth;
            while (count > 0) {
                const lastChip = chips[count - 1];
                if (lastChip.offsetTop !== lastAllowedRowTop) break;
                const moreLabelRightEdge =
                    lastChip.offsetLeft + lastChip.offsetWidth + CHIP_GAP_PX + moreLabel.offsetWidth;
                if (moreLabelRightEdge <= rowWidth) break;
                count = count - 1;
            }
            setVisibleCount(count);
        };

        updateVisibleCount();

        // Recalculate when the card changes width (window resize, layout change)
        const resizeObserver = new ResizeObserver(updateVisibleCount);
        resizeObserver.observe(measureBox);
        return () => resizeObserver.disconnect();
    }, [terms]);

    const hiddenCount = terms.length - visibleCount;

    return (
        <div className="relative">
            {/* Hidden measuring copy: every chip, plus the widest possible "+N more" label */}
            <div
                ref={measureRef}
                aria-hidden="true"
                className="absolute inset-x-0 top-0 invisible pointer-events-none flex flex-wrap gap-1.5"
            >
                {terms.map(term => (
                    <span key={term} data-term-chip className={TERM_CHIP_CLASS}>
                        {term}
                    </span>
                ))}
                <span data-more-label className={MORE_LABEL_CLASS}>
                    +{terms.length} more
                </span>
            </div>

            {/* What the user sees */}
            <div className="flex flex-wrap gap-1.5">
                {terms.slice(0, visibleCount).map(term => (
                    <span key={term} className={TERM_CHIP_CLASS}>
                        {term}
                    </span>
                ))}
                {hiddenCount > 0 && <span className={MORE_LABEL_CLASS}>+{hiddenCount} more</span>}
            </div>
        </div>
    );
};

export default DrugIndex;
