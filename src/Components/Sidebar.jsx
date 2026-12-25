import { NavLink, useNavigate } from "react-router-dom";

function Sidebar() {

    const navigate = useNavigate();

    const user = JSON.parse(localStorage.getItem("user"));

    const handleLogout = () => {

    console.log("SIDEBAR LOGOUT CLICKED");

    localStorage.removeItem("user");

    navigate("/signin");

};

    const handleDelete = () => {

        alert("Delete Account Later");

    };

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

                </nav>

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
                    onClick={handleDelete}
                    className="mb-3 w-full rounded-lg bg-red-600 py-2 text-white hover:bg-red-500"
                >
                    Delete Account
                </button>

                <button
                    onClick={handleLogout}
                    className="w-full rounded-lg bg-blue-600 py-2 text-white hover:bg-blue-500"
                >
                    Logout
                </button>

            </div>

        </div>

    );

}

export default Sidebar;