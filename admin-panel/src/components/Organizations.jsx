import { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { BASE_URL } from "../utils/constants";
import Modal from "./Modal";
import Toast from "./Toast";
import TenantAdminDialog from "./TenantAdminDialog";

const getError = (err) => err.response?.data?.message || err.message;

const Organizations = () => {
    const user = useSelector((store) => store.user);
    const [organizations, setOrganizations] = useState([]);
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [name, setName] = useState("");
    const [slug, setSlug] = useState("");
    const [toast, setToast] = useState(null);
    const [adminOrg, setAdminOrg] = useState(null);

    const config = { headers: { Authorization: "Bearer " + user.token } };

    const showToast = (title, message, error) => {
        setToast({ title, message, error });
        setTimeout(() => setToast(null), 4000);
    };

    const loadOrganizations = async () => {
        try {
            const res = await axios.get(BASE_URL + "/api/platform/organizations", config);
            setOrganizations(res.data);
        } catch (err) {
            showToast("Could not load organizations", getError(err), true);
        }
    };

    useEffect(() => {
        loadOrganizations();
    }, []);

    const openForm = (org) => {
        setEditing(org);
        setName(org ? org.name : "");
        setSlug(org ? org.slug : "");
        setShowForm(true);
    };

    const saveOrganization = async (e) => {
        e.preventDefault();
        const body = { name: name.trim(), slug: slug.trim() };
        try {
            if (editing) {
                await axios.put(BASE_URL + "/api/platform/organizations/" + editing.id, body, config);
            } else {
                await axios.post(BASE_URL + "/api/platform/organizations", body, config);
            }
            setShowForm(false);
            loadOrganizations();
            showToast(editing ? "Organization updated" : "Organization created", body.name + " has been saved.");
        } catch (err) {
            showToast("Could not save organization", getError(err), true);
        }
    };

    const changeStatus = async (org, status) => {
        try {
            await axios.patch(
                BASE_URL + "/api/platform/organizations/" + org.id + "/status",
                { status: status },
                config
            );
            loadOrganizations();
            showToast("Status updated", org.name + " is now " + status.toLowerCase() + ".");
        } catch (err) {
            showToast("Could not update status", getError(err), true);
        }
    };

    const deleteOrganization = async (org) => {
        if (!window.confirm("Soft-delete " + org.name + "? Its tenant administrator will no longer be able to log in.")) {
            return;
        }
        try {
            await axios.delete(BASE_URL + "/api/platform/organizations/" + org.id, config);
            loadOrganizations();
            showToast("Organization deleted", org.name + " was soft-deleted.");
        } catch (err) {
            showToast("Could not delete organization", getError(err), true);
        }
    };

    const query = search.trim().toLowerCase();
    const filtered = organizations.filter(
        (org) =>
            !query ||
            org.name.toLowerCase().includes(query) ||
            org.slug.toLowerCase().includes(query)
    );

    return (
        <>
            <div className="section-heading">
                <div>
                    <p className="eyebrow">TENANT DIRECTORY</p>
                    <h1>Organizations</h1>
                    <p className="muted">Provision tenants, control status and manage their administrator.</p>
                </div>
                <button className="button button-primary" type="button" onClick={() => openForm(null)}>
                    + New organization
                </button>
            </div>

            <div className="table-card">
                <div className="table-toolbar">
                    <label className="search-field">
                        <span>⌕</span>
                        <input
                            placeholder="Search name or slug"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </label>
                    <button className="button button-quiet" type="button" onClick={loadOrganizations}>
                        Refresh
                    </button>
                </div>

                {filtered.length === 0 ? (
                    <div className="empty-state">
                        <strong>No organizations yet</strong>
                        <span>Create FastFood or QuickShop to begin.</span>
                    </div>
                ) : (
                    <div className="table-scroll">
                        <table>
                            <thead>
                            <tr>
                                <th>Organization</th>
                                <th>Slug</th>
                                <th>Status</th>
                                <th>Created</th>
                                <th className="align-right">Actions</th>
                            </tr>
                            </thead>
                            <tbody>
                            {filtered.map((org) => (
                                <tr key={org.id}>
                                    <td>
                                        <div className="cell-primary">
                                            <strong>{org.name}</strong>
                                            <small>ID {org.id}</small>
                                        </div>
                                    </td>
                                    <td><span className="path-code">/{org.slug}</span></td>
                                    <td>
                                        <select
                                            className="status-select"
                                            value={org.status}
                                            onChange={(e) => changeStatus(org, e.target.value)}
                                        >
                                            <option value="PENDING">PENDING</option>
                                            <option value="ACTIVE">ACTIVE</option>
                                            <option value="SUSPENDED">SUSPENDED</option>
                                        </select>
                                    </td>
                                    <td className="cell-secondary">
                                        {new Date(org.createdAt).toLocaleDateString()}
                                    </td>
                                    <td className="align-right">
                                        <div className="row-actions">
                                            <button className="row-action" onClick={() => setAdminOrg(org)}>Admin</button>
                                            <button className="row-action" onClick={() => openForm(org)}>Edit</button>
                                            <button className="row-action" onClick={() => openForm(org)}>Edit</button>
                                            <button className="row-action danger" onClick={() => deleteOrganization(org)}>Delete</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <Modal open={showForm} onClose={() => setShowForm(false)}>
                <form className="modal-card" onSubmit={saveOrganization}>
                    <div className="modal-header">
                        <div>
                            <p className="eyebrow">PLATFORM OPERATION</p>
                            <h2>{editing ? "Edit organization" : "New organization"}</h2>
                        </div>
                        <button className="icon-button" type="button" onClick={() => setShowForm(false)}>×</button>
                    </div>

                    <div className="form-grid">
                        <label className="field form-span">
                            <span>Name</span>
                            <input value={name} onChange={(e) => setName(e.target.value)} maxLength="150" placeholder="FastFood" required />
                        </label>
                        <label className="field form-span">
                            <span>Slug</span>
                            <input
                                value={slug}
                                onChange={(e) => setSlug(e.target.value)}
                                maxLength="100"
                                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                                placeholder="fastfood"
                                required
                            />
                            <small>Lowercase letters, numbers and hyphens.</small>
                        </label>
                    </div>

                    <div className="modal-actions">
                        <button className="button button-quiet" type="button" onClick={() => setShowForm(false)}>Cancel</button>
                        <button className="button button-primary" type="submit">Save organization</button>
                    </div>
                </form>
            </Modal>

            <Modal open={adminOrg !== null} onClose={() => setAdminOrg(null)}>
                {adminOrg && (
                    <TenantAdminDialog
                        org={adminOrg}
                        onClose={() => setAdminOrg(null)}
                        showToast={showToast}
                    />
                )}
            </Modal>

            <Toast toast={toast} />
        </>
    );
};

export default Organizations;