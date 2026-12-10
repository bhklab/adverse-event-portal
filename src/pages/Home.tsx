import { MonitorActivity, UserRoundStethoscope } from 'lucide-react';
import React from 'react';
import { useNavigate } from 'react-router';

const Home: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className="flex flex-col bg-background min-h-screen justify-center items-center">
            <div className="flex flex-col justify-center items-center w-full px-24 py-20 max-w-[2200px] gap-10">
                <div className="flex flex-col gap-4 max-w-5xl justify-center items-center">
                    <h1 className="text-landingHeading text-text-primary font-bold text-center">
                        Adverse Events Portal
                    </h1>
                    <h3 className="text-heading2Xl text-text-secondary font-light leading-snug text-center">
                        Exhaustive treatment adverse event tables, predictive adverse event occurence for clinicians,
                        and patient event timelines
                    </h3>
                </div>
                <div className="flex flex-row gap-4 justify-center items-center">
                    <button className="flex items-center gap-2 bg-tertiary hover:bg-gray-200 text-text-primary font-semibold text-bodyLg px-6 py-3 rounded-xl border border-border-strong shadow-2xs transition-all duration-200 transform hover:-translate-y-0.5 cursor-pointer">
                        <div className="flex flex-row gap-3 items-center justify-center">
                            <UserRoundStethoscope className="w-5 h-5" />
                            <span>Clinician Data</span>
                        </div>
                    </button>
                    <button className="flex items-center gap-2 bg-primary hover:bg-gray-200 text-text-primary font-semibold text-bodyLg px-6 py-3 rounded-xl border border-border-subtle shadow-2xs transition-all duration-200 transform hover:-translate-y-0.5 cursor-pointer">
                        <div className="flex flex-row gap-3 items-center justify-center">
                            <MonitorActivity className="w-5 h-5" />
                            <span>Patient Data</span>
                        </div>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Home;
