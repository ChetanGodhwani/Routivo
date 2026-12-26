import { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { BASE_URL } from "../utils/constants";

const TenantAdminDialog = ({ org, onClose, showToast }) => {
    const user = useSelector((store) => store.user);
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [enabled, setEnabled] = useState(true);
    const [exists, setExists] = useState(false);

    const config = { headers: { Authorization: "Bearer " + user.token } };
    const url = BASE_URL + "/api/platform/organizations/" + org.id + "/tenant-admin";

    useEffect(() => {
        loadAdmin();
    }, []);

    // does this organization already have an admin?
    const loadAdmin = async () => {
        try {
            const res = await axios.get(url, config);
            setExists(true);
            setUsername(res.data.username);
            setEnabled(res.data.enabled);
        } catch (err) {
            // 404 just means no admin yet, so that is fine
            if (err.response?.status !== 404) {
                showToast("Could not load administrator", err.response?.data?.message || err.message, true);
                onClose();
            }
        }
    };

    const saveAdmin = async (e) => {
        e.preventDefault();
        const body = { username: username.trim(), password: password, enabled: enabled };
        try {
            if (exists) {
                await axios.put(url, body, config);
            } else {
                await axios.post(url, body, config);
            }
            onClose();
            showToast(exists ? "Administrator updated" : "Administrator created", body.username + " can use the tenant panel.");
        } catch (err) {
            showToast("Could not save administrator", err.response?.data?.message || err.message, true);
        }
    };

    const deleteAdmin = async () => {
        if (!window.confirm("Delete this tenant administrator? This cannot be undone.")) {
            return;
        }
        try {
            await axios.delete(url, config);
            onClose();
            showToast("Administrator deleted", "The management account has been removed.");
        } catch (err) {
            showToast("Could not delete administrator", err.response?.data?.message || err.message, true);
        }
    };

    return (
        <form className="modal-card" onSubmit={saveAdmin}>
            <div className="modal-header">
                <div>
                    <p className="eyebrow">TENANT ACCESS</p>
                    <h2>Tenant administrator</h2>
                    <p className="muted">{org.name} · /{org.slug}</p>
                </div>
                <button className="icon-button" type="button" onClick={onClose}>×</button>
            </div>

            <div className="form-grid">
                <label className="field form-span">
                    <span>Username</span>
                    <input value={username} onChange={(e) => setUsername(e.target.value)} maxLength="100" placeholder="fastfood-admin" required />
                </label>
                <label className="field form-span">
                    <span>Password</span>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength="8"
                        maxLength="100"
                        placeholder={exists ? "Enter a new password" : "Minimum 8 characters"}
                        required
                    />
                </label>
                <label className="switch-row form-span">
          <span>
            <strong>Account enabled</strong>
            <small>Disabled users cannot log in.</small>
          </span>
                    <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
                </label>
            </div>

            <div className="modal-actions">
                {exists && (
                    <button className="button button-danger" type="button" onClick={deleteAdmin}>
                        Delete administrator
                    </button>
                )}
                <button className="button button-quiet" type="button" onClick={onClose}>Cancel</button>
                <button className="button button-primary" type="submit">Save administrator</button>
            </div>
        </form>
    );
};

export default TenantAdminDialog;