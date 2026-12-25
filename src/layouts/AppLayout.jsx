import { Outlet } from "react-router-dom";
import Sidebar from "../Components/Sidebar";

function AppLayout() {

    return (

        <div className="flex h-screen bg-slate-950">

            <Sidebar />

            <div className="flex-1 overflow-y-auto">

                <Outlet />

            </div>

        </div>

    );

}

export default AppLayout;