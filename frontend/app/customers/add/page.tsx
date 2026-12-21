"use client";

// save as: app/customers/components/AddCustomers.tsx
import { useState } from "react";
import { Customer, customerService } from "@/app/apiservice/cutsomerService";
import CustomerForm from "../customer-form/page";

interface Props {
    companyId: number;
    disabledCustomIds: number[];
    onClose: () => void;
    onSaved: () => void;
}

function AddCustomers({ companyId, disabledCustomIds, onClose, onSaved }: Props) {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const save = async (data: Customer) => {
        setSaving(true);
        setError("");
        try {
            await customerService.create(data);
            onSaved();
        } catch (e: any) {
            setError(e?.response?.data?.message || e?.message || "Failed to add customer");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="cu-overlay" onClick={onClose}>
            <div className="cu-modal" onClick={(e) => e.stopPropagation()}>
                <div className="cu-modal-head">
                    <h3>Add customer</h3>
                    <button className="cu-close" onClick={onClose}>×</button>
                </div>
                <CustomerForm
                    companyId={companyId}
                    submitLabel="Add customer"
                    saving={saving}
                    error={error}
                    disabledCustomIds={disabledCustomIds}
                    onSubmit={save}
                    onCancel={onClose}
                />
            </div>
        </div>
    );
}

export default AddCustomers;