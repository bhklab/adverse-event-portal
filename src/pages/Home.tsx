import { ChartGantt, ChartLine, MonitorActivity, Table, UserRoundStethoscope } from 'lucide-react';
import React from 'react';
import { useNavigate } from 'react-router';

const features = [
    {
        title: 'Standardized Adverse Event',
        description: 'Drug adverse events derived from DailyMed, enriched with CTCAE classifications',
        icon: Table
    },
    {
        title: 'Predictive occurrence',
        description: 'Adverse event warnings based on patient history and active tests',
        icon: ChartLine
    },
    {
        title: 'Patient timelines',
        description: 'Concise adverse event monitoring timelines for clinicians and patients reference',
        icon: ChartGantt
    }
];

const Home: React.FC = () => {
    const navigate = useNavigate();
    return (
        <div className="relative flex flex-col bg-background min-h-screen justify-center items-center overflow-hidden">
            <div className="relative flex flex-col items-center w-full max-w-7xl px-12 pt-32 pb-20 gap-16 sm:px-6 animate-show">
                <div className="flex flex-col items-center max-w-5xl">
                    <div className="flex flex-row gap-4 items-center">
                        <img src="/logos/ae-logo2.png" className="w-32" />
                        <h1 className="text-landingHeading text-text-primary font-bold text-center tracking-tight wrap:text-7xl smd:text-6xl sm:text-heading4Xl">
                            Adverse Events Portal
                        </h1>
                    </div>
                    <p className="max-w-3xl text-headingXl text-text-secondary font-light text-center smd:text-headingLg sm:text-bodyLg mb-6">
                        Exhaustive treatment adverse event tables, predictive adverse event occurrence for clinicians,
                        and patient event timelines.
                    </p>

                    <div className="flex flex-row gap-4 justify-center items-center pt-2 sm:flex-col sm:w-full">
                        <button
                            className="group flex items-center justify-center gap-3 bg-interactive hover:bg-interactive-hover text-text-inverse font-semibold text-bodyLg px-7 py-3.5 rounded-2xl shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl cursor-pointer sm:w-full"
                            onClick={() => navigate('/drug-index')}
                        >
                            <UserRoundStethoscope className="w-5 h-5" />
                            <span>Clinician Drug Index</span>
                        </button>
                        <button
                            className="group flex items-center justify-center gap-3 bg-primary hover:bg-surface-hover text-text-primary font-semibold text-bodyLg px-7 py-3.5 rounded-2xl border border-border-strong shadow-button transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer sm:w-full"
                            onClick={() => navigate('/patient-profiles')}
                        >
                            <MonitorActivity className="w-5 h-5" />
                            <span>Patient Profiles</span>
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-6 w-full md:grid-cols-1 md:max-w-xl">
                    {features.map(feature => {
                        const Icon = feature.icon;
                        return (
                            <div
                                key={feature.title}
                                className="flex flex-col gap-4 p-8 bg-primary border border-border rounded-4xl shadow-card "
                            >
                                <div className="flex flex-row gap-4 items-center justify-start text-text-primary">
                                    <Icon className="w-6 h-6" />
                                    <h2 className="text-headingLg font-semibold">{feature.title}</h2>
                                </div>
                                <p className="text-bodyMd text-text-secondary">{feature.description}</p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default Home;
