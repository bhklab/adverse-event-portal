import { ArrowLeft, CalendarDays, ExternalLink, FileText, ListChecks, Pill } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import CtcaeTermList from '../components/drug/CtcaeTermList';
import LabelText from '../components/drug/LabelText';
import TreatmentTimeline from '../components/drug/TreatmentTimeline';
import { findDrugByCid, formatDate, getTimelineEntries } from '../data/drugs';

type AdverseEventView = 'ctcae' | 'label';

const Drug: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    // The CID comes from the URL, e.g. /drug/137
    const params = useParams();
    const cid = Number(params.cid);
    const drug = findDrugByCid(cid);

    // Start at the top of the page whenever a different drug is opened
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [cid]);

    // Go back to the previous page (keeps the index search and comparison).
    // If this page was opened directly from a link, there is nothing to go
    // back to, so go to the Drug Index instead.
    function goBack() {
        if (location.key === 'default') {
            navigate('/drug-index');
        } else {
            navigate(-1);
        }
    }

    const [adverseEventView, setAdverseEventView] = useState<AdverseEventView>('ctcae');

    if (!drug) {
        return (
            <div className="flex flex-col bg-background min-h-screen items-center justify-center gap-4 px-6">
                <h1 className="text-heading3Xl text-text-primary font-bold">Drug not found</h1>
                <p className="text-bodyLg text-text-secondary">We couldn’t find a drug with that CID.</p>
                <button
                    className="px-5 py-2.5 rounded-xl bg-interactive text-text-inverse font-semibold hover:bg-interactive-hover cursor-pointer"
                    onClick={() => navigate('/drug-index')}
                >
                    Back to Drug Index
                </button>
            </div>
        );
    }

    const label = drug.dailymed_label;
    const timelineEntries = getTimelineEntries(drug);

    const metadataFields = [
        { label: 'CID', value: drug.cid },
        { label: 'Title', value: drug.title },
        { label: 'ChEMBL ID', value: drug.molecule_chembl_id },
        { label: 'UNII', value: label.unii },
        {
            label: 'FDA approval',
            value: drug.fda_approval === null ? null : drug.fda_approval ? 'Approved' : 'Not approved'
        },
        { label: 'ATC code', value: drug.atc_code }
    ];

    const dailyMedFields = [
        { label: 'Set ID', value: label.setid },
        { label: 'SPL version', value: label.spl_version },
        {
            label: 'Published date',
            value: label.published_date ? formatDate(new Date(`${label.published_date}T00:00`)) : null
        },
        { label: 'Document type', value: label.document_type },
        { label: 'Application number', value: label.application_number }
    ];

    return (
        <div className="flex flex-col bg-background min-h-screen items-center">
            <div className="flex flex-col w-full max-w-screen-2xl px-12 pt-32 pb-20 gap-12 sm:px-6 animate-show">
                {/* Header */}
                <div className="flex flex-col gap-5">
                    <button
                        className="flex items-center gap-2 self-start text-bodySm font-medium text-text-secondary hover:text-text-primary cursor-pointer"
                        onClick={goBack}
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back
                    </button>
                    <h1 className="text-heading4Xl text-text-primary font-bold tracking-tight">{drug.title}</h1>
                </div>

                {/* Metadata and DailyMed side by side */}
                <div className="grid grid-cols-2 gap-6 md:grid-cols-1">
                    <InfoCard
                        title="Drug metadata"
                        icon={<Pill className="w-5 h-5 text-text-primary" />}
                        fields={metadataFields}
                    />
                    <InfoCard
                        title="DailyMed label"
                        icon={<FileText className="w-5 h-5 text-text-primary" />}
                        fields={dailyMedFields}
                        action={
                            label.setid && (
                                <a
                                    className="flex items-center gap-1.5 text-bodySm font-medium text-text-secondary hover:text-text-primary"
                                    href={`https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${label.setid}`}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    View on DailyMed
                                    <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                            )
                        }
                    />
                </div>

                {/* Adverse events */}
                <section className="flex flex-col gap-6">
                    <div className="flex items-end justify-between gap-4 smd:flex-col smd:items-start">
                        <SectionHeading
                            icon={<ListChecks className="w-5 h-5 text-text-primary" />}
                            title="Adverse events"
                            subtitle={
                                adverseEventView === 'ctcae'
                                    ? 'MedDRA Adverse Events with MedDRA codes, definitions and grading criteria. Click a term to see its grades.'
                                    : 'Full text from the DailyMed label.'
                            }
                        />

                        {/* View toggle */}
                        <div className="flex shrink-0 p-1 rounded-xl bg-tertiary">
                            <ToggleButton
                                isActive={adverseEventView === 'ctcae'}
                                onClick={() => setAdverseEventView('ctcae')}
                            >
                                MedDRA Adverse Events
                            </ToggleButton>
                            <ToggleButton
                                isActive={adverseEventView === 'label'}
                                onClick={() => setAdverseEventView('label')}
                            >
                                DailyMed Adverse Events
                            </ToggleButton>
                        </div>
                    </div>

                    {adverseEventView === 'ctcae' ? (
                        <CtcaeTermList terms={drug.ctcae_ae} />
                    ) : (
                        <LabelText label={label} />
                    )}
                </section>

                {/* Treatment timeline */}
                <section className="flex flex-col gap-6">
                    <SectionHeading
                        icon={<CalendarDays className="w-5 h-5 text-text-primary" />}
                        title="Treatment timeline"
                        subtitle="Pick a treatment start date to accurately view when you should monitor adverse events to treatment"
                    />

                    {/* key resets the timeline's date and view settings when another drug is opened */}
                    <TreatmentTimeline key={drug.cid} entries={timelineEntries} />
                </section>
            </div>
        </div>
    );
};

/* ------------------------------------------------------------------ */
/* Small building blocks used only on this page                        */
/* ------------------------------------------------------------------ */

const SectionHeading: React.FC<{ icon: React.ReactNode; title: string; subtitle: string }> = ({
    icon,
    title,
    subtitle
}) => (
    <div className="flex items-start gap-4">
        <div className="flex items-center justify-center w-10 h-10 shrink-0 rounded-2xl bg-primary border border-border shadow-card">
            {icon}
        </div>
        <div className="flex flex-col gap-1">
            <h2 className="text-heading2Xl text-text-primary font-bold tracking-tight">{title}</h2>
            <p className="text-bodyMd text-text-secondary">{subtitle}</p>
        </div>
    </div>
);

const ToggleButton: React.FC<{ isActive: boolean; onClick: () => void; children: React.ReactNode }> = ({
    isActive,
    onClick,
    children
}) => (
    <button
        className={`px-4 py-2 rounded-lg text-bodySm font-semibold cursor-pointer transition-colors ${
            isActive ? 'bg-primary text-text-primary shadow-button' : 'text-text-secondary hover:text-text-primary'
        }`}
        onClick={onClick}
    >
        {children}
    </button>
);

interface InfoCardProps {
    title: string;
    icon: React.ReactNode;
    fields: { label: string; value: string | number | null }[];
    action?: React.ReactNode;
}

const InfoCard: React.FC<InfoCardProps> = ({ title, icon, fields, action }) => (
    <div className="flex flex-col gap-5 p-6 bg-primary border border-border rounded-4xl shadow-card">
        <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-2xl bg-secondary border border-border-subtle">
                    {icon}
                </div>
                <h2 className="text-headingXl text-text-primary font-semibold">{title}</h2>
            </div>
            {action}
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-1">
            {fields.map(field => (
                <div key={field.label} className="flex flex-col gap-0.5 min-w-0">
                    <dt className="text-bodyXs font-semibold text-text-secondary uppercase tracking-wide">
                        {field.label}
                    </dt>
                    <dd
                        className={`text-bodyMd wrap-break-word ${
                            field.value === null || field.value === ''
                                ? 'text-text-disabled'
                                : 'text-text-primary font-medium'
                        }`}
                    >
                        {field.value === null || field.value === '' ? 'Not available' : field.value}
                    </dd>
                </div>
            ))}
        </dl>
    </div>
);

export default Drug;
