"use client";

// save as: app/customers/components/CustomerForm.tsx
import { useState } from "react";
import {
    Customer,
    CUSTOMER_STATUSES,
    DEFAULT_CUSTOMER_STATUS,
} from "@/app/apiservice/cutsomerService";
import TourSelector, { emptyTourLink, TourLink } from "../tour-selector/page";
interface Props {
    companyId: number;
    initial?: Customer | null;
    submitLabel: string;
    saving: boolean;
    error: string;
    disabledCustomIds: number[];
    onSubmit: (data: Customer) => void;
    onCancel: () => void;
}

const linkFromCustomer = (c?: Customer | null): TourLink => {
    if (!c) return emptyTourLink;
    if (c.customPackageId)
        return {
            kind: "CUSTOM",
            tourPackageId: c.tourPackageId ?? null,
            customPackageId: c.customPackageId,
        };
    if (c.tourPackageId)
        return { kind: "GROUP", tourPackageId: c.tourPackageId, customPackageId: null };
    return emptyTourLink;
};

function CustomerForm({
    companyId,
    initial,
    submitLabel,
    saving,
    error,
    disabledCustomIds,
    onSubmit,
    onCancel,
}: Props) {
    const [fullName, setFullName] = useState(initial?.fullName ?? "");
    const [phone, setPhone] = useState(initial?.phone ?? "");
    const [email, setEmail] = useState(initial?.email ?? "");
    const [address, setAddress] = useState(initial?.address ?? "");
    const [status, setStatus] = useState<string>(initial?.status || DEFAULT_CUSTOMER_STATUS);
    const [notes, setNotes] = useState<string[]>(initial?.notes ?? []);
    const [noteText, setNoteText] = useState("");
    const [link, setLink] = useState<TourLink>(linkFromCustomer(initial));
    const [localError, setLocalError] = useState("");

    const addNote = () => {
        const t = noteText.trim();
        if (!t) return;
        setNotes((prev) => [...prev, t]);
        setNoteText("");
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!fullName.trim() || !phone.trim()) {
            setLocalError("Name and phone are required");
            return;
        }
        if (link.kind === "GROUP" && !link.tourPackageId) {
            setLocalError("Select a group tour or choose None");
            return;
        }
        if (link.kind === "CUSTOM" && !link.customPackageId) {
            setLocalError("Select a customised tour or choose None");
            return;
        }
        setLocalError("");

        // keep a note that was typed but not added yet
        const finalNotes = noteText.trim() ? [...notes, noteText.trim()] : notes;

        onSubmit({
            fullName: fullName.trim(),
            phone: phone.trim(),
            email: email?.trim() || null,
            address: address?.trim() || null,
            status,
            notes: finalNotes,
            companyId,
            tourPackageId: link.tourPackageId,
            customPackageId: link.customPackageId,
        });
    };

    return (
        <form onSubmit={submit} className="cu-form">
            <label className="cu-label">Full name *</label>
            <input
                className="cu-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
            />

            <label className="cu-label">Phone *</label>
            <input
                className="cu-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
            />

            <label className="cu-label">Email</label>
            <input
                className="cu-input"
                type="email"
                value={email ?? ""}
                onChange={(e) => setEmail(e.target.value)}
            />

            <label className="cu-label">Address</label>
            <textarea
                className="cu-input"
                rows={2}
                value={address ?? ""}
                onChange={(e) => setAddress(e.target.value)}
            />

            <label className="cu-label">Status</label>
            <select
                className="cu-input"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
            >
                {CUSTOMER_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                        {s.label}
                    </option>
                ))}
            </select>

            <label className="cu-label">Notes</label>
            <div className="note-add">
                <input
                    className="cu-input"
                    placeholder="Write a note and press Add"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            addNote();
                        }
                    }}
                />
                <button type="button" className="cu-btn" onClick={addNote}>
                    Add
                </button>
            </div>
            {notes.length > 0 && (
                <ul className="note-list">
                    {notes.map((n, i) => (
                        <li key={i}>
                            <span>{n}</span>
                            <button
                                type="button"
                                className="note-remove"
                                onClick={() => setNotes((prev) => prev.filter((_, idx) => idx !== i))}
                            >
                                ×
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <TourSelector
                companyId={companyId}
                value={link}
                onChange={setLink}
                disabledCustomIds={disabledCustomIds}
            />

            {(localError || error) && <p className="cu-error">{localError || error}</p>}

            <div className="cu-actions">
                <button type="button" className="cu-btn ghost" onClick={onCancel} disabled={saving}>
                    Cancel
                </button>
                <button type="submit" className="cu-btn primary" disabled={saving}>
                    {saving ? "Saving..." : submitLabel}
                </button>
            </div>
        </form>
    );
}

export default CustomerForm;