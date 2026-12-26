import { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { BASE_URL } from "../utils/constants";
import Modal from "./Modal";
import Toast from "./Toast";
import RouteDialog from "./RouteDialog";
import VersionsDialog from "./VersionsDialog";

const getError = (err) => err.response?.data?.message || err.message;

const RoutesPage = () => {
    const user = useSelector((store) => store.user);
    const [routes, setRoutes] = useState([]);
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [versionsRoute, setVersionsRoute] = useState(null);
    const [toast, setToast] = useState(null);

    const config = { headers: { Authorization: "Bearer " + user.token } };

    const showToast = (title, message, error) => {
        setToast({ title, message, error });
        setTimeout(() => setToast(null), 4000);
    };

    const loadRoutes = async () => {
        try {
            const res = await axios.get(BASE_URL + "/api/tenant/routes", config);
            setRoutes(res.data);
        } catch (err) {
            showToast("Could not load routes", getError(err), true);
        }
    };

    useEffect(() => {
        loadRoutes();
    }, []);

    const openForm = (route) => {
        setEditing(route);
        setShowForm(true);
    };

    const toggleRoute = async (route) => {
        try {
            await axios.patch(
                BASE_URL + "/api/tenant/routes/" + route.id + "/status",
                { active: !route.active },
                config
            );
            loadRoutes();
            showToast(route.active ? "Route deactivated" : "Route activated", route.routeId + " received a new configuration version.");
        } catch (err) {
            showToast("Could not change route status", getError(err), true);
        }
    };

    const deleteRoute = async (route) => {
        if (!window.confirm("Delete route " + route.routeId + "? Its configuration history will remain available.")) {
            return;
        }
        try {
            await axios.delete(BASE_URL + "/api/tenant/routes/" + route.id, config);
            loadRoutes();
            showToast("Route deleted", route.routeId + " was removed.");
        } catch (err) {
            showToast("Could not delete route", getError(err), true);
        }
    };

    const query = search.trim().toLowerCase();
    const filtered = routes.filter(
        (r) =>
            !query ||
            r.routeId.toLowerCase().includes(query) ||
            r.name.toLowerCase().includes(query) ||
            r.pathPattern.toLowerCase().includes(query)
    );

    const getTags = (route) => {
        const tags = [];
        if (route.requestsPerMinute) tags.push(route.requestsPerMinute + "/min");
        if (route.idempotencyEnabled) tags.push("Idempotent");
        if (route.headerRules && route.headerRules.length) tags.push(route.headerRules.length + " headers");
        if (tags.length === 0) tags.push("Base routing");
        return tags;
    };

    return (
        <>
            <div className="section-heading">
                <div>
                    <p className="eyebrow">GATEWAY CONFIGURATION</p>
                    <h1>Routes</h1>
                    <p className="muted">Routing, traffic controls and transformations for your organization.</p>
                </div>
                <button className="button button-primary" type="button" onClick={() => openForm(null)}>
                    + New route
                </button>
            </div>

            <div className="table-card">
                <div className="table-toolbar">
                    <label className="search-field">
                        <span>⌕</span>
                        <input
                            placeholder="Search route ID, name or path"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </label>
                    <button className="button button-quiet" type="button" onClick={loadRoutes}>Refresh</button>
                </div>

                {filtered.length === 0 ? (
                    <div className="empty-state">
                        <strong>No routes configured</strong>
                        <span>Create the first route for this tenant.</span>
                    </div>
                ) : (
                    <div className="table-scroll">
                        <table>
                            <thead>
                            <tr>
                                <th>Route</th>
                                <th>Public path</th>
                                <th>Policies</th>
                                <th>Status</th>
                                <th>Version</th>
                                <th className="align-right">Actions</th>
                            </tr>
                            </thead>
                            <tbody>
                            {filtered.map((route) => (
                                <tr key={route.id}>
                                    <td>
                                        <div className="cell-primary">
                                            <strong>{route.name}</strong>
                                            <small>{route.routeId} · {route.allowedMethods.join(", ")}</small>
                                        </div>
                                    </td>
                                    <td><span className="path-code">{route.pathPattern}</span></td>
                                    <td>
                                        <div className="policy-tags">
                                            {getTags(route).map((tag) => (
                                                <span key={tag} className="policy-tag">{tag}</span>
                                            ))}
                                        </div>
                                    </td>
                                    <td>
                      <span className={route.active ? "status status-active" : "status status-inactive"}>
                        {route.active ? "ACTIVE" : "INACTIVE"}
                      </span>
                                    </td>
                                    <td className="cell-secondary">v{route.configurationVersion}</td>
                                    <td className="align-right">
                                        <div className="row-actions">
                                            <button className="row-action" onClick={() => setVersionsRoute(route)}>Versions</button>
                                            <button className="row-action" onClick={() => toggleRoute(route)}>
                                                {route.active ? "Deactivate" : "Activate"}
                                            </button>
                                            <button className="row-action" onClick={() => openForm(route)}>Edit</button>
                                            <button className="row-action danger" onClick={() => deleteRoute(route)}>Delete</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <Modal open={showForm} onClose={() => setShowForm(false)} wide>
                <RouteDialog
                    route={editing}
                    onClose={() => setShowForm(false)}
                    onSaved={loadRoutes}
                    showToast={showToast}
                />
            </Modal>

            <Modal open={versionsRoute !== null} onClose={() => setVersionsRoute(null)} wide>
                {versionsRoute && (
                    <VersionsDialog
                        route={versionsRoute}
                        onClose={() => setVersionsRoute(null)}
                        showToast={showToast}
                    />
                )}
            </Modal>

            <Toast toast={toast} />
        </>
    );
};

export default RoutesPage;