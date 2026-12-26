import { useEffect, useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { removeUser } from "../utils/userSlice";

const platformMenu = [
    { label: "Overview", path: "/dashboard" },
    { label: "Organizations", path: "/dashboard/organizations" },
];

const tenantMenu = [
    { label: "Overview", path: "/dashboard" },
    { label: "Routes", path: "/dashboard/routes" },
    { label: "My organization", path: "/dashboard/my-organization" },
    { label: "Audit records", path: "/dashboard/audit" },
];

const Body = () => {
    const [menuOpen, setMenuOpen] = useState(false);
    const user = useSelector((store) => store.user);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    // not logged in? go back to login
    useEffect(() => {
        if (!user) {
            navigate("/");
        }
    }, [user]);

    if (!user) return null;

    const isPlatform = user.role === "PLATFORM_ADMIN";
    const menu = isPlatform ? platformMenu : tenantMenu;
    const currentItem = menu.find((item) => item.path === location.pathname);
    const pageTitle = currentItem ? currentItem.label : "Overview";
    const initials = user.username.slice(0, 2).toUpperCase();

    const handleLogout = () => {
        sessionStorage.removeItem("user");
        dispatch(removeUser());
        navigate("/");
    };

    const handleMenuClick = (path) => {
        navigate(path);
        setMenuOpen(false);
    };

    return (
        <div className="app-shell">
            <aside className={menuOpen ? "sidebar open" : "sidebar"}>
                <a className="brand" href="/dashboard">
                    <span className="brand-mark">GK</span>
                    <span>GateKeeper</span>
                </a>

                <nav className="navigation">
                    {menu.map((item) => (
                        <button
                            key={item.path}
                            type="button"
                            className={location.pathname === item.path ? "active" : ""}
                            onClick={() => handleMenuClick(item.path)}
                        >
                            {item.label}
                        </button>
                    ))}
                </nav>

                <div className="sidebar-user">
                    <div className="avatar">{initials}</div>
                    <div>
                        <strong>{user.username}</strong>
                        <span>{isPlatform ? "Platform admin" : "Tenant admin"}</span>
                    </div>
                    <button className="icon-button" type="button" title="Sign out" onClick={handleLogout}>
                        ↗
                    </button>
                </div>
            </aside>

            <div className="workspace">
                <header className="topbar">
                    <button className="icon-button mobile-menu" type="button" onClick={() => setMenuOpen(!menuOpen)}>
                        ☰
                    </button>
                    <div>
                        <p className="eyebrow">
                            GATEKEEPER / {isPlatform ? "PLATFORM" : "TENANT"}
                        </p>
                        <h2>{pageTitle}</h2>
                    </div>
                    <div className="topbar-meta">
                        <span className="role-badge">{user.role}</span>
                    </div>
                </header>

                <div className="page-content">
                    <section className="page-section">
                        <Outlet />
                    </section>
                </div>
            </div>
        </div>
    );
};

export default Body;