import { useState } from "react";

import { uploadRecipients } from "../../services/campaignService";

const PREVIEW_SIZE = 5;

function RecipientUploader({

    recipients,

    setRecipients

}) {

    const [selectedFile, setSelectedFile] = useState(null);

    const [validCount, setValidCount] = useState(0);

    const [invalidCount, setInvalidCount] = useState(0);

    const [loading, setLoading] = useState(false);

    const [showAll, setShowAll] = useState(false);

    const handleUpload = async () => {

        if (!selectedFile) {

            alert("Please select a CSV or Excel file.");

            return;

        }

        try {

            setLoading(true);

            const response = await uploadRecipients(selectedFile);

            setRecipients(response.validRecipients);

            setShowAll(false);

            setValidCount(response.validCount);

            setInvalidCount(response.invalidCount);

        }

        catch (error) {

            console.log(error);

            alert(error.response?.data?.message || "Upload failed.");

        }

        finally {

            setLoading(false);

        }

    };

    return (

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">

            <h2 className="mb-5 text-2xl font-semibold text-white">

                Upload Recipients

            </h2>

            <input

                type="file"

                accept=".csv,.xlsx,.xls"

                onChange={(e)=>setSelectedFile(e.target.files[0])}

                className="block w-full cursor-pointer rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-300 file:mr-4 file:rounded file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white"

            />

            {

                selectedFile &&

                <p className="mt-3 text-sm text-slate-300">

                    Selected File:

                    <strong className="ml-1 text-white">

                        {selectedFile.name}

                    </strong>

                </p>

            }

            <button

                onClick={handleUpload}

                disabled={loading}

                className="mt-5 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"

            >

                {

                    loading

                    ?

                    "Uploading..."

                    :

                    "Upload File"

                }

            </button>

            <div className="mt-6 space-y-2 text-sm text-slate-300">

                <p>

                    ✅ Valid Recipients :

                    <strong className="ml-1 text-white">

                        {validCount}

                    </strong>

                </p>

                <p>

                    ❌ Invalid Recipients :

                    <strong className="ml-1 text-white">

                        {invalidCount}

                    </strong>

                </p>

            </div>

            {

                recipients.length > 0 &&

                <div className="mt-6">

                    <h3 className="mb-3 text-lg font-semibold text-white">

                        Preview

                    </h3>

                    <ul aria-label="Recipients preview" className="max-h-80 divide-y divide-slate-800 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70 text-sm">
                        {(showAll ? recipients : recipients.slice(0, PREVIEW_SIZE)).map(({ name, email }) => (
                            <li key={email} className="flex flex-wrap gap-x-4 px-4 py-2">
                                <span className="w-48 font-medium text-white">{name || "–"}</span>
                                <span className="text-slate-300">{email}</span>
                            </li>
                        ))}
                    </ul>

                    {recipients.length > PREVIEW_SIZE && (
                        <button onClick={() => setShowAll(!showAll)} className="mt-3 text-sm text-blue-400 hover:underline">
                            {showAll ? "Show fewer" : `Show all ${recipients.length}`}
                        </button>
                    )}

                </div>

            }

        </div>

    );

}

export default RecipientUploader;