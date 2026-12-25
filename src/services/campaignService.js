import api from "./api";

export const uploadRecipients = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return (await api.post("/campaign/upload", formData)).data;
};

export const createCampaign = async (campaign) =>
    (await api.post("/campaign/create", campaign)).data;
