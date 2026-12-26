import { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { BASE_URL } from "../utils/constants";

const prettyJson = (value) => {
    try {
        return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
        return value;
    }
};

const VersionsDialog = ({ route, onClose, showToast }) => {
    const user = useSelector((store) => store.user);
    const [versions, setVersions] = useState(null);

    useEffect(() => {
        const loadVersions = async () => {
            try {
                const res = await axios.get(
                    BASE_URL + "/api/tenant/route-versions/" + encodeURIComponent(route.routeId),
                    { headers: { Authorization: "Bearer " + user.token } }
                );
                setVersions(res.data);
            } catch (err) {
                onClose();
                showToast("Could not load versions", err.response?.data?.message || err.message, true);
            }
        };
        loadVersions();
    }, []);

    return (
        <div className="modal-card">
            <div className="modal-header">
                <div>
                    <p className="eyebrow">CONFIGURATION HISTORY</p>
                    <h2>{route.routeId} versions</h2>
                </div>
                <button className="icon-button" type="button" onClick={onClose}>×</button>
            </div>

            <div className="timeline">
                {versions === null && <p className="muted">Loading route history...</p>}
                {versions && versions.length === 0 && <p className="muted">This route has no history yet.</p>}
                {versions && versions.map((v) => (
                    <article className="timeline-item" key={v.versionNumber}>
                        <div>
                            <h3>Version {v.versionNumber} · {v.changeType}</h3>
                            <p>{new Date(v.createdAt).toLocaleString()}</p>
                            <details>
                                <summary>View JSON snapshot</summary>
                                <pre>{prettyJson(v.configurationSnapshot)}</pre>
                            </details>
                        </div>
                        <span className="status status-active">v{v.versionNumber}</span>
                    </article>
                ))}
            </div>

            <div className="modal-actions">
                <button className="button button-primary" type="button" onClick={onClose}>Done</button>
            </div>
        </div>
    );
};

export default VersionsDialog;