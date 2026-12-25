import { useEffect } from "react";
import api from "./services/api";

function GoogleSuccess() {

    useEffect(() => {
        api.get("/current-user")
            .then(({ data }) => {
                localStorage.setItem("user", JSON.stringify(data));
                const next = new URLSearchParams(window.location.search).get("next");
                window.location.href = next === "campaigns" ? "/campaigns" : "/dashboard";
            })
            .catch(() => { window.location.href = "/signin?error=google"; });
    }, []);

    return (
        <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-slate-800 bg-slate-900/80 p-8 text-center shadow-xl shadow-black/20">
                <div className="mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />
                <h1 className="text-2xl font-semibold">Logging you in...</h1>
                <p className="mt-2 text-sm text-slate-400">You’ll be redirected to your dashboard shortly.</p>
            </div>
        </div>
    );
}

export default GoogleSuccess;