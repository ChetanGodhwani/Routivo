import { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { BASE_URL } from "../utils/constants";
import Toast from "./Toast";

const Overview = () => {
    const user = useSelector((store) => store.user);
    const navigate = useNavigate();
    const isPlatform = user.role === "PLATFORM_ADMIN";

    const [organizations, setOrganizations] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [organization, setOrganization] = useState(null);
    const [audits, setAudits] = useState([]);
    const [toast, setToast] = useState(null);

    const config = { headers: { Authorization: "Bearer " + user.token } };

    const loadData = async () => {
        try {
            if (isPlatform) {
                const res = await axios.get(BASE_URL + "/api/platform/organizations", config);
                setOrganizations(res.data);
            } else {
                const routesRes = await axios.get(BASE_URL + "/api/tenant/routes", config);
                const orgRes = await axios.get(BASE_URL + "/api/tenant/organization", config);
                const auditRes = await axios.get(BASE_URL + "/api/tenant/audit-records", config);
                setRoutes(routesRes.data);
                setOrganization(orgRes.data);
                setAudits(auditRes.data);
            }
        } catch (err) {
            setToast({
                title: "Could not load this page",
                message: err.response?.data?.message || err.message,
                error: true,
            });
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const countStatus = (status) => organizations.filter((o) => o.status === status).length;

    if (isPlatform) {
        const active = countStatus("ACTIVE");
        const pending = countStatus("PENDING");
        const suspended = countStatus("SUSPENDED");

        return (
            <>
                <div className="section-heading">
                    <div>
                        <p className="eyebrow">PLATFORM OPERATIONS</p>
                        <h1>Control plane overview</h1>
                        <p className="muted">Tenant provisioning and platform-level access at a glance.</p>
                    </div>
                </div>

                <div className="stats-grid">
                    <article className="stat-card">
                        <span>Organizations</span>
                        <strong>{organizations.length}</strong>
                        <small>TOTAL TENANTS</small>
                    </article>
                    <article className="stat-card">
                        <span>Active</span>
                        <strong>{active}</strong>
                        <small>READY TO CONFIGURE</small>
                    </article>
                    <article className="stat-card">
                        <span>Awaiting action</span>
                        <strong>{pending + suspended}</strong>
                        <small>{pending} PENDING · {suspended} SUSPENDED</small>
                    </article>
                </div>

                <div className="spotlight-card">
                    <div>
                        <p className="eyebrow" style={{ color: "var(--lime)" }}>NEXT PLATFORM ACTION</p>
                        <h2>Provision a tenant without crossing its boundary.</h2>
                        <p>
                            Create an organization, assign exactly one tenant administrator, then
                            activate it. The tenant receives its own JWT-scoped workspace.
                        </p>
                    </div>
                    <button className="button" type="button" onClick={() => navigate("/dashboard/organizations")}>
                        Manage organizations →
                    </button>
                </div>
                <Toast toast={toast} />
            </>
        );
    }

    const activeRoutes = routes.filter((r) => r.active).length;
    const withPolicies = routes.filter(
        (r) => r.requestsPerMinute || r.idempotencyEnabled || (r.headerRules && r.headerRules.length)
    ).length;

    return (
        <>
            <div className="section-heading">
                <div>
                    <p className="eyebrow">TENANT CONTROL PLANE</p>
                    <h1>{organization ? organization.name : "Your tenant"}</h1>
                    <p className="muted">Your organization's gateway configuration, isolated by the JWT tenant claim.</p>
                </div>
            </div>

            <div className="stats-grid">
                <article className="stat-card">
                    <span>Routes</span>
                    <strong>{routes.length}</strong>
                    <small>TOTAL CONFIGURED</small>
                </article>
                <article className="stat-card">
                    <span>Active</span>
                    <strong>{activeRoutes}</strong>
                    <small>AVAILABLE TO GATEWAY</small>
                </article>
                <article className="stat-card">
                    <span>Policy-enabled</span>
                    <strong>{withPolicies}</strong>
                    <small>{audits.length} AUDIT RECORDS</small>
                </article>
            </div>

            <div className="spotlight-card">
                <div>
                    <p className="eyebrow" style={{ color: "var(--lime)" }}>GATEWAY CONFIGURATION</p>
                    <h2>Shape traffic before it reaches your services.</h2>
                    <p>
                        Define paths, destinations, methods, rate limits, idempotency and header
                        transformations. Every change receives a durable version.
                    </p>
                </div>
                <button className="button" type="button" onClick={() => navigate("/dashboard/routes")}>
                    Manage routes →
                </button>
            </div>
            <Toast toast={toast} />
        </>
    );
};

export default Overview;