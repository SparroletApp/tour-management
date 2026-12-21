"use client";

// save as: app/customers/components/EditCustomers.tsx
import { useState } from "react";
import { Customer, customerService } from "@/app/apiservice/cutsomerService";
import CustomerForm from "../customer-form/page";

interface Props {
    companyId: number;
    customer: Customer;
    disabledCustomIds: number[];
    onClose: () => void;
    onSaved: () => void;
}

function EditCustomers({ companyId, customer, disabledCustomIds, onClose, onSaved }: Props) {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const save = async (data: Customer) => {
        if (!customer.id) return;
        setSaving(true);
        setError("");
        try {
            await customerService.update(customer.id, data);
            onSaved();
        } catch (e: any) {
            setError(e?.response?.data?.message || e?.message || "Failed to update customer");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="cu-overlay" onClick={onClose}>
            <div className="cu-modal" onClick={(e) => e.stopPropagation()}>
                <div className="cu-modal-head">
                    <h3>Edit customer</h3>
                    <button className="cu-close" onClick={onClose}>×</button>
                </div>
                <CustomerForm
                    companyId={companyId}
                    initial={customer}
                    submitLabel="Save changes"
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

export default EditCustomers;