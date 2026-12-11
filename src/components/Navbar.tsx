'use client';
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
// can add below for tooltip for coming soon pages if needed
// import { Tooltip, type TooltipPassThroughOptions } from 'primereact/tooltip';

// const tooltipPt: TooltipPassThroughOptions = {
//     arrow: {
//         style: {
//             borderBottomColor: 'rgba(31, 41, 55, 0.92)'
//         }
//     },
//     text: {
//         style: {
//             background: 'rgba(31, 41, 55, 0.92)',
//             color: '#fff',
//             padding: '6px 10px',
//             borderRadius: '6px',
//             fontSize: '12px',
//             lineHeight: '1.4',
//             whiteSpace: 'nowrap',
//             boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)'
//         }
//     }
// };

const Navbar: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const [y, setY] = useState(0);

    useEffect(() => {
        window.addEventListener('scroll', () => setY(window.scrollY));
        return () => window.removeEventListener('scroll', () => setY(window.scrollY));
    }, []);

    const navItems = [
        { label: 'Drug Index', path: '/drug-index', comingSoon: false, id: 'Drug Index' },
        { label: 'Patient Profiles', path: '/patient-profiles', comingSoon: false, id: 'Patient Profiles' }
    ];

    return (
        <div
            className={`fixed top-0 flex flex-row gap-4 items-center px-4 w-full bg-white py-4 z-20 ${
                y > 10 ? 'shadow-xl' : 'shadow-sm'
            }`}
        >
            {/* <Tooltip target=".page-#" position="right" content="Coming Soon!" pt={tooltipPt} mouseTrack={false} /> */}
            <div className="flex flex-row gap-4">
                <img
                    src="/logos/ae-logo2.png"
                    alt="logo"
                    className="w-14 hover:cursor-pointer transition-transform duration-300 ease-out hover:-rotate-20"
                    onClick={() => navigate('/')}
                />

                <div className="flex flex-row gap-2 items-center">
                    {navItems.map(item =>
                        item.comingSoon ? (
                            <button
                                key={item.path}
                                className={`items-center justify-center my-auto hover:cursor-not-allowed group inline-grid place-items-center ${item.id}`}
                            >
                                <span
                                    className="col-start-1 row-start-1 text-headingSm font-medium hidden select-none"
                                    aria-hidden="true"
                                >
                                    {item.label}
                                </span>
                                <span
                                    className={`col-start-1 row-start-1 text-headingSm text-text-secondary/50 group-hover:text-text-secondary/50 group-hover:font-medium font-light`}
                                >
                                    {item.label}
                                </span>
                            </button>
                        ) : (
                            <button
                                key={item.path}
                                className="items-center justify-center my-auto hover:cursor-pointer group flex flex-row"
                                onClick={() => navigate(item.path)}
                            >
                                <span
                                    className="col-start-1 row-start-1 text-headingSm font-medium hidden select-none"
                                    aria-hidden="true"
                                >
                                    {item.label}
                                </span>
                                <span
                                    className={`col-start-1 row-start-1 text-headingSm font-semibold group-hover:text-text-primary px-4 py-2 rounded-xl ${
                                        location.pathname === item.path
                                            ? 'text-text-primary bg-tertiary'
                                            : 'text-text-secondary group-hover:bg-secondary'
                                    }`}
                                >
                                    {item.label}
                                </span>
                            </button>
                        )
                    )}
                </div>
            </div>
        </div>
    );
};

export default Navbar;
