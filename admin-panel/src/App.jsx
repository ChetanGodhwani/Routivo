import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./components/Login";
import Body from "./components/Body";
import Overview from "./components/Overview";
import Organizations from "./components/Organizations";
import RoutesPage from "./components/RoutesPage";
import MyOrganization from "./components/MyOrganization";
import AuditRecords from "./components/AuditRecords";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Login />} />
                <Route path="/dashboard" element={<Body />}>
                    <Route index element={<Overview />} />
                    <Route path="organizations" element={<Organizations />} />
                    <Route path="routes" element={<RoutesPage />} />
                    <Route path="my-organization" element={<MyOrganization />} />
                    <Route path="audit" element={<AuditRecords />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;