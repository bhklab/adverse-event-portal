import { Route, Routes } from 'react-router';
import Home from '../pages/Home';
import Patient from '../pages/Patient';
import PatientProfiles from '../pages/PatientProfiles';
import Drug from '../pages/Drug';
import DrugIndex from '../pages/DrugIndex';

const ProjectRoutes = () => {
    return (
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/drug-index" element={<DrugIndex />} />
            <Route path="/drug/:cid" element={<Drug />} />
            <Route path="/patient-profiles" element={<PatientProfiles />} />
            <Route path="/patient" element={<Patient />} />
        </Routes>
    );
};

export default ProjectRoutes;
