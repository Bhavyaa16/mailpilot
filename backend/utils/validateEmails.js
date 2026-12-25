function validateEmails(recipients) {

    const validRecipients = [];
    const invalidRecipients = [];
    const duplicateRecipients = [];

    const seenEmails = new Set();

    const emailRegex =
        /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[^\s@<>,;:"()[\]\\]+$/;

    recipients.forEach((recipient) => {

        const email = recipient.email
            ?.trim()
            .toLowerCase();

        const name = recipient.name?.trim();

        // Empty email
        if (!email) {

            invalidRecipients.push({
                ...recipient,
                reason: "Empty Email"
            });

            return;
        }

        // Invalid email format
        if (!emailRegex.test(email)) {

            invalidRecipients.push({
                ...recipient,
                reason: "Invalid Email"
            });

            return;
        }

        // Duplicate email
        if (seenEmails.has(email)) {

            duplicateRecipients.push({
                ...recipient,
                reason: "Duplicate Email"
            });

            return;
        }

        seenEmails.add(email);

        validRecipients.push({

            name,

            email

        });

    });

    return {

        total: recipients.length,

        valid: validRecipients.length,

        invalid: invalidRecipients.length,

        duplicates: duplicateRecipients.length,

        validRecipients,

        invalidRecipients,

        duplicateRecipients

    };

}

module.exports = validateEmails;