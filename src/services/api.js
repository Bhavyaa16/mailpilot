import axios from "axios";

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Login lives in httpOnly cookies, which the browser attaches for us.
const api = axios.create({ baseURL: API_URL, withCredentials: true });

let refreshing = null;
const refresh = () => {
    refreshing ??= axios
        .post(`${API_URL}/auth/refresh`, null, { withCredentials: true })
        .finally(() => { refreshing = null; });
    return refreshing;
};

// When the short-lived login expires, renew it once and repeat the request.
api.interceptors.response.use(undefined, async (error) => {
    const { config, response } = error;
    const isLogin = ["/login", "/register"].includes(config?.url);
    if (response?.status !== 401 || config.retried || isLogin) throw error;

    try {
        await refresh();
    } catch (refreshError) {
        if (refreshError.response?.status === 401) {
            localStorage.removeItem("user");
            window.location.href = "/signin";
        }
        throw error;
    }
    return api({ ...config, retried: true });
});

export async function logout() {
    await api.post("/auth/logout");
    localStorage.removeItem("user");
    window.location.href = "/signin";
}

export async function deleteAccount() {
    if (!window.confirm("Delete your account, saved emails and campaigns? This cannot be undone.")) return;
    try {
        await api.delete("/delete-user");
    } catch (error) {
        alert(error.response?.data?.message || "Something went wrong");
        return;
    }
    localStorage.removeItem("user");
    window.location.href = "/signup";
}

export default api;
