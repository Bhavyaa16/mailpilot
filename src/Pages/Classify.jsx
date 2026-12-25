import { useState } from "react";
import axios from "axios";

function Classify() {

    const [count, setCount] =
        useState(10);

    const [emails, setEmails] =
        useState([]);

    const handleClassify =
        async () => {

            const response =
                await axios.get(
                    `http://localhost:5000/classify-emails/${count}`
                );

            setEmails(response.data.emails);
        };

    return (
        <>
            <h1>
                Classify Emails
            </h1>

            <select
                value={count}
                onChange={(e) =>
                    setCount(
                        e.target.value
                    )
                }
            >
                <option value="10">
                    10
                </option>

                <option value="50">
                    50
                </option>

                <option value="100">
                    100
                </option>
            </select>

            <button
                onClick={
                    handleClassify
                }
            >
                Classify
            </button>

            <hr />

            {emails.map(
                (email, index) => (
                    <div key={index}>
                        <h3>
                            {
                                email.subject
                            }
                        </h3>

                        <p>
                            {
                                email.category
                            }
                        </p>

                        <hr />
                    </div>
                )
            )}
        </>
    );
}

export default Classify;