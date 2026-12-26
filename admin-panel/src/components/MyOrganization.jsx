import { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { BASE_URL } from "../utils/constants";
import Toast from "./Toast";

const MyOrganization = () => {
    const user = useSelector((store) => store.user);
    const [organization, setOrganization] = useState(null);
    const [name, setName] = useState("");
    const [toast, setToast] = useState(null);

    const config = { headers: { Authorization: "Bearer " + user.token } };

    const showToast = (title, message, error) => {
        setToast({ title, message, error });
        setTimeout(() => setToast(null), 4000);
    };

    const loadOrganization = async () => {
        try {
            const res = await axios.get(BASE_URL + "/api/tenant/organization", config);
            setOrganization(res.data);
            setName(res.data.name);
        } catch (err) {
            showToast("Could not load organization", err.response?.data?.message || err.message, true);
        }
    };

    useEffect(() => {
        loadOrganization();
    }, []);

    const saveName = async (e) => {
        e.preventDefault();
        try {
            await axios.put(BASE_URL + "/api/tenant/organization", { name: name.trim() }, config);
            loadOrganization();
            showToast("Organization updated", "The display name is now " + name.trim() + ".");
        } catch (err) {
            showToast("Could not update organization", err.response?.data?.message || err.message, true);
        }
    };

    return (
        <>
            <div className="section-heading">
                <div>
                    <p className="eyebrow">TENANT PROFILE</p>
                    <h1>My organization</h1>
                    <p className="muted">View tenant identity and update the display name.</p>
                </div>
            </div>

            {organization && (
                <div className="profile-grid">
                    <article className="profile-card">
                        <p className="eyebrow">TENANT IDENTITY</p>
                        <h2>{organization.name}</h2>
                        <p className="muted">/{organization.slug}</p>
                        <div className="profile-details">
                            <div><span>ORGANIZATION ID</span><strong>{organization.id}</strong></div>
                            <div><span>STATUS</span><strong>{organization.status}</strong></div>
                            <div><span>CREATED</span><strong>{new Date(organization.createdAt).toLocaleDateString()}</strong></div>
                            <div><span>LAST UPDATED</span><strong>{new Date(organization.updatedAt).toLocaleDateString()}</strong></div>
                        </div>
                    </article>

                    <form className="profile-card profile-edit" onSubmit={saveName}>
                        <div>
                            <h3>Update display name</h3>
                            <p>The URL slug and lifecycle status remain platform-controlled.</p>
                        </div>
                        <label className="field">
                            <span>Organization name</span>
                            <input value={name} onChange={(e) => setName(e.target.value)} maxLength="150" required />
                        </label>
                        <button className="button" type="submit">Save name</button>
                    </form>
                </div>
            )}
            <Toast toast={toast} />
        </>
    );
};

export default MyOrganization;