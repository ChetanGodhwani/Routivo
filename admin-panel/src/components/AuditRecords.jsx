import { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { BASE_URL } from "../utils/constants";
import Toast from "./Toast";

const AuditRecords = () => {
    const user = useSelector((store) => store.user);
    const [audits, setAudits] = useState([]);
    const [toast, setToast] = useState(null);

    const loadAudits = async () => {
        try {
            const res = await axios.get(BASE_URL + "/api/tenant/audit-records", {
                headers: { Authorization: "Bearer " + user.token },
            });
            setAudits(res.data);
        } catch (err) {
            setToast({
                title: "Could not load audit records",
                message: err.response?.data?.message || err.message,
                error: true,
            });
            setTimeout(() => setToast(null), 4000);
        }
    };

    useEffect(() => {
        loadAudits();
    }, []);

    return (
        <>
            <div className="section-heading">
                <div>
                    <p className="eyebrow">OPERATOR HISTORY</p>
                    <h1>Audit records</h1>
                    <p className="muted">A chronological record of control-plane changes.</p>
                </div>
                <button className="button button-quiet" type="button" onClick={loadAudits}>Refresh</button>
            </div>

            <div className="table-card">
                {audits.length === 0 ? (
                    <div className="empty-state">
                        <strong>No audit records</strong>
                        <span>Changes made from this panel will appear here.</span>
                    </div>
                ) : (
                    <div className="table-scroll">
                        <table>
                            <thead>
                            <tr>
                                <th>Action</th>
                                <th>Resource</th>
                                <th>Actor</th>
                                <th>Result</th>
                                <th>Correlation ID</th>
                                <th>Time</th>
                            </tr>
                            </thead>
                            <tbody>
                            {audits.map((audit, index) => (
                                <tr key={index}>
                                    <td>
                                        <div className="cell-primary">
                                            <strong>{audit.action}</strong>
                                            <small>{audit.durationMs} ms</small>
                                        </div>
                                    </td>
                                    <td>
                                        <div className="cell-primary">
                                            <strong>{audit.resourceType}</strong>
                                            <small>{audit.resourceId}</small>
                                        </div>
                                    </td>
                                    <td>{audit.actor}</td>
                                    <td><span className="status status-active">{audit.result}</span></td>
                                    <td className="cell-secondary">{audit.correlationId || "—"}</td>
                                    <td className="cell-secondary">{new Date(audit.createdAt).toLocaleString()}</td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
            <Toast toast={toast} />
        </>
    );
};

export default AuditRecords;