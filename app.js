const BASE = "https://api.freeapi.app/api/v1/users";
const TOKEN_KEY = "freeauth_token";

function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}
function setToken(t) {
    localStorage.setItem(TOKEN_KEY, t);
}
function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
}

function headers(extra = {}) {
    const h = {
        "Content-Type": "application/json",
        accept: "application/json",
        ...extra,
    };
    const t = getToken();
    if (t) h["Authorization"] = `Bearer ${t}`;
    return h;
}

async function api(path, options = {}) {
    const res = await fetch(`${BASE}${path}`, {
        // credentials: "include",
        headers: headers(options.headers || {}),
        ...options,
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
}

function showAlert(id, message, type = "error") {
    const el = document.getElementById(id);
    el.textContent = message;
    el.className = `alert ${type}`;
    el.classList.remove("hidden");
}

function hideAlert(id) {
    const el = document.getElementById(id);
    el.classList.add("hidden");
}

function setLoading(btnId, loading) {
    const btn = document.getElementById(btnId);
    const label = btn.querySelector(".btn-label");
    const spinner = btn.querySelector(".spinner");
    btn.disabled = loading;
    label.style.opacity = loading ? "0" : "1";
    spinner.style.display = loading ? "inline-block" : "none";
    spinner.classList.toggle("hidden", !loading);
}

function showTab(tab) {
    const isLogin = tab === "login";

    document.getElementById("login-view").classList.toggle("hidden", !isLogin);
    document.getElementById("register-view").classList.toggle("hidden", isLogin);

    document.getElementById("tab-login").classList.toggle("active", isLogin);
    document.getElementById("tab-register").classList.toggle("active", !isLogin);

    hideAlert("login-alert");
    hideAlert("register-alert");
}

function showDashboard() {
    document.getElementById("auth-section").classList.add("hidden");
    document.getElementById("dashboard-section").classList.remove("hidden");
}

function showAuth() {
    document.getElementById("dashboard-section").classList.add("hidden");
    document.getElementById("auth-section").classList.remove("hidden");
}

function togglePw(inputId, btn) {
    const input = document.getElementById(inputId);
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.textContent = show ? "hide" : "show";
}

function toggleJson() {
    document.getElementById("json-output").classList.toggle("hidden");
}

async function register() {
    hideAlert("register-alert");

    const username = document.getElementById("reg-username").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-password").value;
    const role = document.getElementById("reg-role").value;

    if (!username || !email || !password) {
        showAlert("register-alert", "Please fill in all fields.");
        return;
    }
    if (password.length < 8) {
        showAlert("register-alert", "Password must be at least 8 characters.");
        return;
    }

    setLoading("register-btn", true);

    try {
        const { ok, data } = await api("/register", {
            method: "POST",
            body: JSON.stringify({ username, email, password, role }),
        });

        if (ok) {
            showAlert(
                "register-alert",
                "Account created! You can now log in.",
                "success",
            );
            ["reg-username", "reg-email", "reg-password"].forEach((id) => {
                document.getElementById(id).value = "";
            });
            setTimeout(() => showTab("login"), 1500);
        } else {
            const msg = data?.message || "Registration failed. Try again.";
            showAlert("register-alert", msg);
        }
    } catch (err) {
        showAlert("register-alert", "Network error. Check your connection.");
        console.error("[register]", err);
    } finally {
        setLoading("register-btn", false);
    }
}

async function login() {
    hideAlert("login-alert");

    const username = document.getElementById("login-username").value.trim();
    const password = document.getElementById("login-password").value;

    if (!username || !password) {
        showAlert("login-alert", "Please enter username and password.");
        return;
    }

    setLoading("login-btn", true);

    try {
        const { ok, data } = await api("/login", {
            method: "POST",
            body: JSON.stringify({ username, password }),
        });

        if (ok) {
            /*
              Store the accessToken from the response body.
              This is the CORS-safe fallback - even if the httpOnly
              cookie can't travel cross-origin, the Bearer token will.
            */
            const token =
                data?.data?.accessToken ||
                data?.data?.tokens?.accessToken ||
                data?.accessToken;

            if (token) setToken(token);

            // showAlert("login-alert", "Logged in!", "success");
            showDashboard();
            fetchCurrentUser();
        } else {
            const msg = data?.message || "Invalid credentials.";
            showAlert("login-alert", msg);
        }
    } catch (err) {
        showAlert("login-alert", "Network error. Check your connection.");
        console.error("[login]", err);
    } finally {
        setLoading("login-btn", false);
    }
}

async function logout() {
    setLoading("logout-btn", true);

    try {
        await api("/logout", { method: "POST" });
    } catch (_) {
    } finally {
        clearToken();
        setLoading("logout-btn", false);
        showAuth();
        document.getElementById("profile-card").classList.add("hidden");
        document.getElementById("profile-skeleton").classList.remove("hidden");
        document.getElementById("json-output").textContent = "";
        document.getElementById("json-output").classList.add("hidden");
        hideAlert("dash-alert");
    }
}

async function fetchCurrentUser() {
    document.getElementById("profile-skeleton").classList.remove("hidden");
    document.getElementById("profile-card").classList.add("hidden");
    hideAlert("dash-alert");

    try {
        const { ok, data } = await api("/current-user", { method: "GET" });

        if (ok) {
            renderProfile(data.data);
            document.getElementById("json-output").textContent = JSON.stringify(
                data,
                null,
                2,
            );
        } else {
            const msg = data?.message || "Could not fetch user. Please log in again.";
            showAlert("dash-alert", msg);
            if (data?.statusCode === 401) {
                clearToken();
                setTimeout(showAuth, 1800);
            }
        }
    } catch (err) {
        showAlert("dash-alert", "Network error fetching user.");
        console.error("[current-user]", err);
    } finally {
        document.getElementById("profile-skeleton").classList.add("hidden");
    }
}

function renderProfile(user) {
    if (!user) return;
    const initial = (user.username || user.email || "?")[0].toUpperCase();
    document.getElementById("user-avatar").textContent = initial;

    const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
    document.getElementById("user-name").textContent =
        fullName || user.username || "—";
    document.getElementById("user-username").textContent =
        `@${user.username || "—"}`;

    document.getElementById("user-email").textContent = user.email || "—";
    document.getElementById("user-role").textContent = user.role || "—";
    document.getElementById("user-verified").textContent = user.isEmailVerified
        ? "Yes"
        : "No";

    if (user.createdAt) {
        const d = new Date(user.createdAt);
        document.getElementById("user-joined").textContent = d.toLocaleDateString(
            "en-IN",
            { year: "numeric", month: "short", day: "numeric" },
        );
    } else {
        document.getElementById("user-joined").textContent = "—";
    }

    document.getElementById("profile-card").classList.remove("hidden");
}

(function init() {
    const token = getToken();
    if (token) {
        showDashboard();
        fetchCurrentUser();
    }
})();
