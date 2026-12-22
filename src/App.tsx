import { Route, Routes, useParams } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Landing } from "./pages/Landing";
import { Start } from "./pages/Start";
import { Diagnostic } from "./pages/Diagnostic";
import { MapPage } from "./pages/MapPage";
import { PlanPage } from "./pages/PlanPage";
import { Practice } from "./pages/Practice";
import { Check } from "./pages/Check";
import { Dashboard } from "./pages/Dashboard";
import { Teacher } from "./pages/Teacher";

function CheckRoute() {
  const { topicId } = useParams();
  return <Check key={topicId} />;
}

function PracticeRoute() {
  const { topicId } = useParams();
  return <Practice key={topicId} />;
}

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Landing />} />
        <Route path="start" element={<Start />} />
        <Route path="diagnostic" element={<Diagnostic />} />
        <Route path="map" element={<MapPage />} />
        <Route path="plan" element={<PlanPage />} />
        <Route path="practice/:topicId" element={<PracticeRoute />} />
        <Route path="check/:topicId" element={<CheckRoute />} />
        <Route path="join/:code" element={<Dashboard />} />
        <Route path="me" element={<Dashboard />} />
        <Route path="teacher" element={<Teacher />} />
        <Route path="*" element={<Landing />} />
      </Route>
    </Routes>
  );
}
