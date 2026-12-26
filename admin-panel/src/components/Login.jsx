import { useEffect, useState } from "react";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { addUser } from "../utils/userSlice";
import { BASE_URL } from "../utils/constants";

const Login = () => {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const user = useSelector((store) => store.user);

    // already logged in? go straight to the dashboard
    useEffect(() => {
        if (user) {
            navigate("/dashboard");
        }
    }, [user]);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const res = await axios.post(BASE_URL + "/api/auth/login", {
                username: username.trim(),
                password: password,
            });

            if (res.data.role !== "PLATFORM_ADMIN" && res.data.role !== "TENANT_ADMIN") {
                setError("This panel supports platform and tenant administrators only.");
                return;
            }

            const userData = {
                token: res.data.token,
                username: username.trim(),
                role: res.data.role,
                organizationId: res.data.organizationId,
            };
            sessionStorage.setItem("user", JSON.stringify(userData));
            dispatch(addUser(userData));
            navigate("/dashboard");
        } catch (err) {
            setError(err.response?.data?.message || "Invalid username or password");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="login-shell">
            <section className="login-story">
                <a className="brand brand-large" href="/">
                    <span className="brand-mark">GK</span>
                    <span>GateKeeper</span>
                </a>
                <div className="story-copy">
                    <p className="eyebrow">API MANAGEMENT SERVICE</p>
                    <h1>
                        One control plane.
                        <br />
                        Every tenant in its lane.
                    </h1>
                    <p className="story-lead">
                        Provision organizations, configure gateway routes and keep every
                        tenant boundary explicit.
                    </p>
                    <div className="architecture-strip">
                        <div>
                            <span>01</span>
                            <strong>Manage</strong>
                            <small>Control plane</small>
                        </div>
                        <i></i>
                        <div>
                            <span>02</span>
                            <strong>Route</strong>
                            <small>Data plane</small>
                        </div>
                        <i></i>
                        <div>
                            <span>03</span>
                            <strong>Observe</strong>
                            <small>Analytics</small>
                        </div>
                    </div>
                </div>
                <p className="story-footer">GateKeeper · Spring Boot API Gateway</p>
            </section>

            <section className="login-panel">
                <form className="login-card" onSubmit={handleLogin}>
                    <div>
                        <p className="eyebrow">CONTROL PLANE ACCESS</p>
                        <h2>Welcome back</h2>
                        <p className="muted">Sign in with a management account.</p>
                    </div>

                    <label className="field">
                        <span>Username</span>
                        <input
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="platform-admin"
                            autoComplete="username"
                            required
                        />
                    </label>

                    <label className="field">
                        <span>Password</span>
                        <span className="password-wrap">
              <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  required
              />
              <button
                  className="text-button"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </span>
                    </label>

                    {error && <p className="form-error">{error}</p>}

                    <button
                        className="button button-primary button-wide"
                        type="submit"
                        disabled={loading}
                    >
                        <span>{loading ? "Signing in..." : "Sign in"}</span>
                        <span>→</span>
                    </button>
                </form>
            </section>
        </main>
    );
};

export default Login;