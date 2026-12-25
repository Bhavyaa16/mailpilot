import { BrowserRouter, Routes, Route } from "react-router-dom";

import Signup from "./Signup";
import SignIn from "./SignIn";
import GoogleSuccess from "./GoogleSuccess";
import Dashboard from "./Dashboard";
import Classify from "./Pages/Classify";
import Campaigns from "./Pages/Campaigns";
import NewCampaign from "./Pages/NewCampaign";
import CampaignAnalytics from "./Pages/CampaignAnalytics";

import AppLayout from "./layouts/AppLayout";

function App() {

  return (
    <BrowserRouter>

      <Routes>

        {/* Authentication */}

        <Route path="/" element={<Signup />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/google-success" element={<GoogleSuccess />} />

        {/* MailPilot */}

        <Route element={<AppLayout />}>

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/campaigns"
            element={<Campaigns />}
          />

          <Route
            path="/campaigns/new"
            element={<NewCampaign />}
          />

          <Route
            path="/campaign/:id"
            element={<CampaignAnalytics />}
          />

        </Route>

      </Routes>

    </BrowserRouter>
  );
}

export default App;