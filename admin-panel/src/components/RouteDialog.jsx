import { useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { BASE_URL } from "../utils/constants";

const RouteDialog = ({ route, onClose, onSaved, showToast }) => {
    const user = useSelector((store) => store.user);

    const [routeId, setRouteId] = useState(route ? route.routeId : "");
    const [name, setName] = useState(route ? route.name : "");
    const [pathPattern, setPathPattern] = useState(route ? route.pathPattern : "/");
    const [targetBaseUrl, setTargetBaseUrl] = useState(route ? route.targetBaseUrl : "");
    const [targetPathPrefix, setTargetPathPrefix] = useState(route ? route.targetPathPrefix : "/");
    const [requestsPerMinute, setRequestsPerMinute] = useState(route && route.requestsPerMinute ? route.requestsPerMinute : "");
    const [timeout, setTimeoutMs] = useState(route ? route.responseTimeoutMs : 3000);
    const [methods, setMethods] = useState(route ? route.allowedMethods.join(", ") : "GET");
    const [idempotency, setIdempotency] = useState(route ? route.idempotencyEnabled : false);
    const [active, setActive] = useState(route ? route.active : false);
    const [headerRules, setHeaderRules] = useState(route && route.headerRules ? route.headerRules : []);

    const config = { headers: { Authorization: "Bearer " + user.token } };

    const addRule = () => {
        setHeaderRules([...headerRules, { direction: "REQUEST", action: "ADD", headerName: "", headerValue: "" }]);
    };

    const updateRule = (index, field, value) => {
        const updated = headerRules.map((rule, i) => (i === index ? { ...rule, [field]: value } : rule));
        setHeaderRules(updated);
    };

    const removeRule = (index) => {
        setHeaderRules(headerRules.filter((rule, i) => i !== index));
    };

    const saveRoute = async (e) => {
        e.preventDefault();

        const body = {
            routeId: routeId.trim(),
            name: name.trim(),
            pathPattern: pathPattern.trim(),
            targetBaseUrl: targetBaseUrl.trim(),
            targetPathPrefix: targetPathPrefix.trim(),
            requestsPerMinute: requestsPerMinute ? Number(requestsPerMinute) : null,
            responseTimeoutMs: Number(timeout),
            idempotencyEnabled: idempotency,
            active: active,
            allowedMethods: methods.split(",").map((m) => m.trim().toUpperCase()).filter(Boolean),
            headerRules: headerRules.map((rule) => ({
                direction: rule.direction,
                action: rule.action,
                headerName: rule.headerName.trim(),
                headerValue: rule.action === "REMOVE" ? null : (rule.headerValue || "").trim(),
            })),
        };

        try {
            if (route) {
                await axios.put(BASE_URL + "/api/tenant/routes/" + route.id, body, config);
            } else {
                await axios.post(BASE_URL + "/api/tenant/routes", body, config);
            }
            onClose();
            onSaved();
            showToast(route ? "Route updated" : "Route created", body.routeId + " was saved as a new configuration version.");
        } catch (err) {
            showToast("Could not save route", err.response?.data?.message || err.message, true);
        }
    };

    return (
        <form className="modal-card" onSubmit={saveRoute}>
            <div className="modal-header">
                <div>
                    <p className="eyebrow">GATEWAY CONFIGURATION</p>
                    <h2>{route ? "Edit route" : "New route"}</h2>
                </div>
                <button className="icon-button" type="button" onClick={onClose}>×</button>
            </div>

            <div className="form-section">
                <h3>Route identity</h3>
                <div className="form-grid">
                    <label className="field">
                        <span>Route ID</span>
                        <input value={routeId} onChange={(e) => setRouteId(e.target.value)} disabled={route !== null} maxLength="100" placeholder="orders" required />
                    </label>
                    <label className="field">
                        <span>Display name</span>
                        <input value={name} onChange={(e) => setName(e.target.value)} maxLength="200" placeholder="FastFood Orders" required />
                    </label>
                    <label className="field form-span">
                        <span>Public path pattern</span>
                        <input value={pathPattern} onChange={(e) => setPathPattern(e.target.value)} maxLength="500" placeholder="/fastfood/orders/**" required />
                    </label>
                    <label className="field">
                        <span>Target base URL</span>
                        <input type="url" value={targetBaseUrl} onChange={(e) => setTargetBaseUrl(e.target.value)} maxLength="1000" placeholder="http://localhost:8093" required />
                    </label>
                    <label className="field">
                        <span>Target path prefix</span>
                        <input value={targetPathPrefix} onChange={(e) => setTargetPathPrefix(e.target.value)} maxLength="500" placeholder="/orders" required />
                    </label>
                </div>
            </div>

            <div className="form-section">
                <h3>Policies</h3>
                <div className="form-grid form-grid-three">
                    <label className="field">
                        <span>Requests / minute</span>
                        <input type="number" min="1" value={requestsPerMinute} onChange={(e) => setRequestsPerMinute(e.target.value)} placeholder="100" />
                    </label>
                    <label className="field">
                        <span>Timeout (ms)</span>
                        <input type="number" min="1" value={timeout} onChange={(e) => setTimeoutMs(e.target.value)} required />
                    </label>
                    <label className="field">
                        <span>Allowed methods</span>
                        <input value={methods} onChange={(e) => setMethods(e.target.value)} placeholder="GET, POST" required />
                        <small>Comma-separated.</small>
                    </label>
                    <label className="switch-row">
                        <span><strong>Idempotency</strong><small>Protect duplicate operations.</small></span>
                        <input type="checkbox" checked={idempotency} onChange={(e) => setIdempotency(e.target.checked)} />
                    </label>
                    <label className="switch-row">
                        <span><strong>Active</strong><small>Expose after saving.</small></span>
                        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
                    </label>
                </div>
            </div>

            <div className="form-section">
                <div className="inline-heading">
                    <div>
                        <h3>Header rules</h3>
                        <p className="muted">Add or remove request and response headers.</p>
                    </div>
                    <button className="button button-quiet" type="button" onClick={addRule}>+ Add rule</button>
                </div>

                <div className="rules-list">
                    {headerRules.map((rule, index) => (
                        <div className="rule-row" key={index}>
                            <select value={rule.direction} onChange={(e) => updateRule(index, "direction", e.target.value)}>
                                <option value="REQUEST">Request</option>
                                <option value="RESPONSE">Response</option>
                            </select>
                            <select value={rule.action} onChange={(e) => updateRule(index, "action", e.target.value)}>
                                <option value="ADD">Add</option>
                                <option value="REMOVE">Remove</option>
                            </select>
                            <input value={rule.headerName} onChange={(e) => updateRule(index, "headerName", e.target.value)} placeholder="Header name" maxLength="200" required />
                            <input value={rule.headerValue || ""} onChange={(e) => updateRule(index, "headerValue", e.target.value)} placeholder="Header value" maxLength="2000" />
                            <button className="icon-button" type="button" onClick={() => removeRule(index)}>×</button>
                        </div>
                    ))}
                </div>
            </div>

            <div className="modal-actions">
                <button className="button button-quiet" type="button" onClick={onClose}>Cancel</button>
                <button className="button button-primary" type="submit">Save route</button>
            </div>
        </form>
    );
};

export default RouteDialog;