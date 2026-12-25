const express = require("express");
const mongoose = require("mongoose");
const Application = require("../models/Application");
const { companyKey } = require("../services/jobParser");

const router = express.Router();
const SHOWN = "company role status statusAt lastSubject";

function readBody(body, partial) {
    const fields = {};
    for (const name of ["company", "role", "status"]) {
        const value = body?.[name];
        if (value === undefined && (partial || name === "role")) continue;
        if (typeof value !== "string") throw badRequest(`Enter a ${name}.`);
        fields[name] = value.trim();
    }
    if (fields.company !== undefined && !companyKey(fields.company)) throw badRequest("Enter a company.");
    if (fields.company?.length > 80 || fields.role?.length > 120) throw badRequest("That name is too long.");
    if (fields.status !== undefined && !Application.STATUSES.includes(fields.status)) {
        throw badRequest("Unknown status.");
    }
    return fields;
}
const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

const show = ({ _id, company, role, status, statusAt, lastSubject }) =>
    ({ _id, company, role, status, statusAt, lastSubject });

router.get("/", async (req, res) => {
    res.json(await Application.find({ userId: req.user._id, hidden: false })
        .sort({ statusAt: -1 }).select(SHOWN).lean());
});

router.post("/", async (req, res) => {
    const fields = { ...readBody(req.body), statusAt: new Date(), edited: true, hidden: false };
    const userId = req.user._id;
    const key = companyKey(fields.company);
    const existing = await Application.findOne({ userId, key });
    if (existing?.hidden) {
        existing.set({ role: "", ...fields });
        await existing.save();
        return res.status(201).json(show(existing));
    }
    // A second role at the same company gets its own card.
    const card = await Application.create({
        userId, ...fields, key: existing ? `${key}#${new mongoose.Types.ObjectId()}` : key
    });
    res.status(201).json(show(card));
});

router.patch("/:id", async (req, res) => {
    const fields = readBody(req.body, true);
    const card = await Application.findOne({ _id: req.params.id, userId: req.user._id, hidden: false });
    if (!card) return res.status(404).json({ message: "Application not found" });
    if (fields.status && fields.status !== card.status) fields.statusAt = new Date();
    card.set({ ...fields, edited: true });
    await card.save();
    res.json(show(card));
});

router.delete("/:id", async (req, res) => {
    const { matchedCount } = await Application.updateOne(
        { _id: req.params.id, userId: req.user._id, hidden: false },
        { hidden: true, statusAt: new Date() }
    );
    if (!matchedCount) return res.status(404).json({ message: "Application not found" });
    res.json({ message: "Removed" });
});

module.exports = router;
