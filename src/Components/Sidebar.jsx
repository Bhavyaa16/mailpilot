import { useState } from "react";
import { NavLink } from "react-router-dom";
import GuidePanel from "./GuidePanel";
import { deleteAccount, logout } from "../services/api";

function Sidebar() {

    const [guideOpen, setGuideOpen] = useState(false);

    const user = JSON.parse(localStorage.getItem("user"));

    return (

        <div className="flex h-screen w-72 flex-col justify-between border-r border-slate-800 bg-slate-900 p-6">

            <div>

                <h1 className="text-3xl font-bold text-white">

                    MailPilot

                </h1>

                <p className="mt-1 text-sm text-slate-400">

                    AI-powered Gmail Manager

                </p>

                <div className="my-8 border-b border-slate-700" />

                <nav className="space-y-2">

                    <NavLink
                        to="/dashboard"
                        className="block rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800"
                    >
                        Classified Emails
                    </NavLink>

                    <NavLink
                        to="/campaigns"
                        className="block rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800"
                    >
                        Campaigns
                    </NavLink>

                    <NavLink
                        to="/campaigns/new"
                        className="block rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800"
                    >
                        Create Campaign
                    </NavLink>

                    <button
                        onClick={() => setGuideOpen(true)}
                        className="flex w-full items-center gap-2 rounded-lg px-4 py-3 text-left text-slate-300 hover:bg-slate-800"
                    >
                        Guide
                        <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center rounded-full border border-current text-xs font-semibold">?</span>
                    </button>

                </nav>

                {guideOpen && <GuidePanel onClose={() => setGuideOpen(false)} />}

            </div>

            <div>

                <div className="mb-5 border-b border-slate-700" />

                <h3 className="font-semibold text-white">

                    {user?.name}

                </h3>

                <p className="mb-6 text-sm text-slate-400">

                    {user?.email}

                </p>

                <button
                    onClick={deleteAccount}
                    className="mb-3 w-full rounded-lg bg-red-600 py-2 text-white hover:bg-red-500"
                >
                    Delete Account
                </button>

                <button
                    onClick={logout}
                    className="w-full rounded-lg bg-blue-600 py-2 text-white hover:bg-blue-500"
                >
                    Logout
                </button>

            </div>

        </div>

    );

}

export default Sidebar;