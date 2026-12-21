
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import "./customers.css";

import {
    Customer,
    CustomerStatus,
    CUSTOMER_STATUSES,
    customerService,
    getCompanyId,
    statusLabel,
} from "../apiservice/cutsomerService";

import {
    CustomTourPackage,
    getCustomToursByCompany,
} from "../apiservice/custometours";

import { tourPackageService } from "../apiservice/tourservice";
import { TourPackage } from "../types/tour";
import AddCustomers from "./add/page";
import EditCustomers from "./edit/page";
import Swal from "sweetalert2";

const PAGE_SIZES = [10, 20, 50];

function Customers() {
    const [companyId, setCompanyId] = useState<number | null>(null);
    const [ready, setReady] = useState(false);

    const [customers, setCustomers] = useState<Customer[]>([]);
    const [groupTours, setGroupTours] = useState<TourPackage[]>([]);
    const [customTours, setCustomTours] = useState<CustomTourPackage[]>([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [actionLoading, setActionLoading] = useState<number | null>(null);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("ALL");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [showAdd, setShowAdd] = useState(false);
    const [editing, setEditing] = useState<Customer | null>(null);

    // Notes modal
    const [notesCustomer, setNotesCustomer] = useState<Customer | null>(null);
    const [newNote, setNewNote] = useState("");
    const [savingNote, setSavingNote] = useState(false);

    useEffect(() => {
        setCompanyId(getCompanyId());
        setReady(true);
    }, []);

    // Load customers and tours
    const load = useCallback(async () => {
        if (!companyId) return;

        setLoading(true);
        setError("");

        try {
            const [cust, groups, customs] = await Promise.all([
                customerService.getByCompanyId(companyId),
                tourPackageService.getByCompanyId(companyId),
                getCustomToursByCompany(companyId),
            ]);

            setCustomers(cust ?? []);
            setGroupTours(groups ?? []);
            setCustomTours(customs ?? []);
        } catch (e: any) {
            setError(
                e?.response?.data?.message ||
                e?.message ||
                "Failed to load customers"
            );
        } finally {
            setLoading(false);
        }
    }, [companyId]);

    useEffect(() => {
        load();
    }, [load]);

    const groupLabel = (id?: number | null) => {
        const t = groupTours.find((g) => g.id === id);
        return t ? `${t.tourCode ?? ""} ${t.tourName ?? ""}`.trim() : "";
    };

    const customLabel = (id?: number | null) => {
        const t = customTours.find((c) => c.id === id);
        return t ? `${t.packageCode ?? ""} ${t.title ?? ""}`.trim() : "";
    };

    // Status counts
    const counts = useMemo(() => {
        const m: Record<string, number> = { ALL: customers.length };

        CUSTOMER_STATUSES.forEach((s) => {
            m[s.value] = 0;
        });

        customers.forEach((c) => {
            const k = c.status || "ENQUIRED";
            m[k] = (m[k] ?? 0) + 1;
        });

        return m;
    }, [customers]);

    // Search and filter customers, including assigned tour details
    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();

        return customers.filter((c) => {
            // Status filter
            if (
                statusFilter !== "ALL" &&
                (c.status || "ENQUIRED") !== statusFilter
            ) {
                return false;
            }

            if (!q) return true;

            // Customer details
            const customerDetails = [
                c.fullName,
                c.phone,
                c.email,
                c.id,
                c.status,
            ];

            // Group tour details
            const groupTour = groupTours.find(
                (g) => g.id === c.tourPackageId
            );

            const groupTourDetails = [
                c.tourPackageId,
                groupTour?.id,
                groupTour?.tourCode,
                groupTour?.tourName,
            ];

            // Custom tour details
            const customTour = customTours.find(
                (t) => t.id === c.customPackageId
            );

            const customTourDetails = [
                c.customPackageId,
                customTour?.id,
                customTour?.packageCode,
                customTour?.title,
            ];

            // Search across all fields
            const searchableText = [
                ...customerDetails,
                ...groupTourDetails,
                ...customTourDetails,
            ]
                .filter((value) => value !== null && value !== undefined)
                .join(" ")
                .toLowerCase();

            return searchableText.includes(q);
        });
    }, [customers, groupTours, customTours, search, statusFilter]);

    // Pagination
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const currentPage = Math.min(page, totalPages);
    const startIdx = (currentPage - 1) * pageSize;
    const paged = filtered.slice(startIdx, startIdx + pageSize);

    const pageNumbers = useMemo(() => {
        const end = Math.min(totalPages, Math.max(1, currentPage - 2) + 4);
        const start = Math.max(1, end - 4);
        const nums: number[] = [];

        for (let i = start; i <= end; i++) {
            nums.push(i);
        }

        return nums;
    }, [currentPage, totalPages]);

    // Already assigned custom tour IDs
    const takenIds = (exceptCustomerId?: number) =>
        customers
            .filter(
                (c) => c.customPackageId && c.id !== exceptCustomerId
            )
            .map((c) => c.customPackageId as number);

    // Change customer status
    const handleStatusChange = async (
        customer: Customer,
        status: CustomerStatus
    ) => {
        if (!customer.id || customer.status === status) return;

        setActionLoading(customer.id);
        setError("");

        try {
            await customerService.changeStatus(customer.id, status);
            await load();
        } catch (e: any) {
            setError(
                e?.response?.data?.message ||
                e?.message ||
                "Failed to update customer status"
            );
        } finally {
            setActionLoading(null);
        }
    };

    // Open notes modal
    const openNotes = (customer: Customer) => {
        setNotesCustomer(customer);
        setNewNote("");
        setError("");
    };

    // Save note, close modal and show success toast
    const handleAddNote = async () => {
        if (!notesCustomer?.id || !newNote.trim() || savingNote) return;

        setSavingNote(true);
        setError("");

        try {
            await customerService.addNotes(
                notesCustomer.id,
                newNote.trim()
            );

            // Clear note input
            setNewNote("");

            // Automatically close notes modal
            setNotesCustomer(null);

            // Refresh customer list
            await load();

            // Success toast
            Swal.fire({
                toast: true,
                position: "top-end",
                icon: "success",
                title: "Note submitted successfully",
                showConfirmButton: false,
                timer: 2500,
                timerProgressBar: true,
            });

        } catch (e: any) {
            // Keep modal open if saving fails
            Swal.fire({
                toast: true,
                position: "top-end",
                icon: "error",
                title:
                    e?.response?.data?.message ||
                    e?.message ||
                    "Failed to save note",
                showConfirmButton: false,
                timer: 3000,
                timerProgressBar: true,
            });
        } finally {
            setSavingNote(false);
        }
    };

    // Delete customer with SweetAlert2 confirmation and toast
    const remove = async (customer: Customer) => {
        if (!customer.id) return;

        const result = await Swal.fire({
            title: "Are you sure?",
            text: `Do you really want to delete "${customer.fullName}"? This action cannot be undone.`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Yes, delete it!",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#d33",
            cancelButtonColor: "#6c757d",
            reverseButtons: true,
            focusCancel: true,
        });

        if (!result.isConfirmed) return;

        setActionLoading(customer.id);
        setError("");

        try {
            await customerService.remove(customer.id);

            await load();

            Swal.fire({
                toast: true,
                position: "top-end",
                icon: "success",
                title: "Customer deleted successfully",
                showConfirmButton: false,
                timer: 2500,
                timerProgressBar: true,
            });

        } catch (e: any) {
            Swal.fire({
                toast: true,
                position: "top-end",
                icon: "error",
                title:
                    e?.response?.data?.message ||
                    e?.message ||
                    "Failed to delete customer",
                showConfirmButton: false,
                timer: 3000,
                timerProgressBar: true,
            });
        } finally {
            setActionLoading(null);
        }
    };

    if (!ready) return null;

    if (!companyId) {
        return (
            <div className="customers-page">
                <p className="cu-error">
                    Company ID not found. Please log in again.
                </p>
            </div>
        );
    }

    return (
        <div className="customers-page">

            {/* Header */}
            <div className="customers-head">
                <div>
                    <h2>Customers</h2>
                    <p className="cu-subtitle">
                        Manage customers, notes and tour bookings.
                    </p>
                </div>

                <div className="customers-tools">
                    <input
                        className="cu-input"
                        placeholder="Search customer, phone, email, group tour ID, custom tour ID..."
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                    />

                    <button
                        className="cu-btn primary"
                        onClick={() => setShowAdd(true)}
                    >
                        <span>+</span> Add customer
                    </button>
                </div>
            </div>

            {/* Status filters */}
            <div className="status-filter">
                <button
                    className={statusFilter === "ALL" ? "active" : ""}
                    onClick={() => {
                        setStatusFilter("ALL");
                        setPage(1);
                    }}
                >
                    All <span>{counts.ALL ?? 0}</span>
                </button>

                {CUSTOMER_STATUSES.map((s) => (
                    <button
                        key={s.value}
                        className={
                            statusFilter === s.value ? "active" : ""
                        }
                        onClick={() => {
                            setStatusFilter(s.value);
                            setPage(1);
                        }}
                    >
                        {s.label}
                        <span>{counts[s.value] ?? 0}</span>
                    </button>
                ))}
            </div>

            {error && (
                <div className="cu-error">
                    {error}
                </div>
            )}

            {loading && (
                <p className="cu-muted">Loading customers...</p>
            )}

            {/* Customers table */}
            <div className="customers-table-wrap">
                <table className="customers-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Phone</th>
                            <th>Email</th>
                            <th>Status</th>
                            <th>Group tour</th>
                            <th>Customised tour</th>
                            <th className="cu-actions-heading">Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        {paged.map((c) => {
                            const st = c.status || "ENQUIRED";
                            const busy = actionLoading === c.id;

                            return (
                                <tr key={c.id}>
                                    <td>
                                        <div className="cu-customer-name">
                                            {c.fullName}
                                        </div>
                                    </td>

                                    <td>{c.phone}</td>

                                    <td>{c.email || "-"}</td>

                                    <td>
                                        <span
                                            className={`st-badge st-${st.toLowerCase()}`}
                                        >
                                            {statusLabel(st)}
                                        </span>
                                    </td>

                                    <td>
                                        {groupLabel(c.tourPackageId) || "-"}
                                    </td>

                                    <td>
                                        {customLabel(c.customPackageId) || "-"}
                                    </td>

                                    <td>
                                        <div className="cu-row-actions">

                                            {/* Notes */}
                                            <button
                                                type="button"
                                                className="cu-icon-btn notes-icon"
                                                title="View / Add Notes"
                                                aria-label="View or add notes"
                                                onClick={() => openNotes(c)}
                                                disabled={busy}
                                            >
                                                <svg viewBox="0 0 24 24">
                                                    <path d="M8 3h8l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h3Z" />
                                                    <path d="M15 3v5h5M8 12h8M8 16h8" />
                                                </svg>

                                                {(c.notes?.length ?? 0) > 0 && (
                                                    <span className="cu-note-count">
                                                        {c.notes?.length}
                                                    </span>
                                                )}
                                            </button>

                                            {/* Status dropdown */}
                                            <div className="cu-status-action">
                                                <select
                                                    className="cu-action-status"
                                                    value={st}
                                                    disabled={busy}
                                                    title="Change customer status"
                                                    aria-label={`Change status for ${c.fullName}`}
                                                    onChange={(e) =>
                                                        handleStatusChange(
                                                            c,
                                                            e.target.value as CustomerStatus
                                                        )
                                                    }
                                                >
                                                    {CUSTOMER_STATUSES.map((s) => (
                                                        <option
                                                            key={s.value}
                                                            value={s.value}
                                                        >
                                                            {s.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            {/* Edit */}
                                            <button
                                                type="button"
                                                className="cu-icon-btn edit-icon"
                                                title="Edit customer"
                                                aria-label="Edit customer"
                                                disabled={busy}
                                                onClick={() => setEditing(c)}
                                            >
                                                <svg viewBox="0 0 24 24">
                                                    <path d="M12 20h9" />
                                                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
                                                </svg>
                                            </button>

                                            {/* Delete */}
                                            <button
                                                type="button"
                                                className="cu-icon-btn delete-icon"
                                                title="Delete customer"
                                                aria-label="Delete customer"
                                                disabled={busy}
                                                onClick={() => remove(c)}
                                            >
                                                <svg viewBox="0 0 24 24">
                                                    <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v7m6-7v7" />
                                                </svg>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}

                        {!loading && filtered.length === 0 && (
                            <tr>
                                <td colSpan={7} className="cu-muted center">
                                    No customers found
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {filtered.length > 0 && (
                <div className="cu-pagination">
                    <span className="cu-muted">
                        Showing {startIdx + 1}-
                        {Math.min(startIdx + pageSize, filtered.length)} of{" "}
                        {filtered.length}
                    </span>

                    <div className="cu-pages">
                        <button
                            className="cu-btn small"
                            disabled={currentPage === 1}
                            onClick={() => setPage(currentPage - 1)}
                        >
                            Prev
                        </button>

                        {pageNumbers.map((n) => (
                            <button
                                key={n}
                                className={`cu-btn small ${n === currentPage ? "primary" : ""
                                    }`}
                                onClick={() => setPage(n)}
                            >
                                {n}
                            </button>
                        ))}

                        <button
                            className="cu-btn small"
                            disabled={currentPage === totalPages}
                            onClick={() => setPage(currentPage + 1)}
                        >
                            Next
                        </button>
                    </div>

                    <label className="cu-muted">
                        Rows{" "}
                        <select
                            className="cu-select"
                            value={pageSize}
                            onChange={(e) => {
                                setPageSize(Number(e.target.value));
                                setPage(1);
                            }}
                        >
                            {PAGE_SIZES.map((n) => (
                                <option key={n} value={n}>
                                    {n}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>
            )}

            {/* Add customer */}
            {showAdd && (
                <AddCustomers
                    companyId={companyId}
                    disabledCustomIds={takenIds()}
                    onClose={() => setShowAdd(false)}
                    onSaved={() => {
                        setShowAdd(false);
                        load();
                    }}
                />
            )}

            {/* Edit customer */}
            {editing && (
                <EditCustomers
                    companyId={companyId}
                    customer={editing}
                    disabledCustomIds={takenIds(editing.id)}
                    onClose={() => setEditing(null)}
                    onSaved={() => {
                        setEditing(null);
                        load();
                    }}
                />
            )}

            {/* Notes modal */}
            {notesCustomer && (
                <div
                    className="cu-modal-overlay"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget && !savingNote) {
                            setNotesCustomer(null);
                        }
                    }}
                >
                    <div className="cu-notes-modal">

                        <div className="cu-modal-header">
                            <div>
                                <h3>Customer Notes</h3>
                                <p>
                                    {notesCustomer.fullName} · {notesCustomer.phone}
                                </p>
                            </div>

                            <button
                                type="button"
                                className="cu-modal-close"
                                onClick={() => setNotesCustomer(null)}
                                disabled={savingNote}
                                aria-label="Close notes"
                            >
                                ×
                            </button>
                        </div>

                        <div className="cu-notes-content">
                            <h4>Previous notes</h4>

                            {notesCustomer.notes &&
                                notesCustomer.notes.length > 0 ? (
                                <div className="cu-notes-list">
                                    {notesCustomer.notes.map((note, index) => (
                                        <div
                                            className="cu-note-item"
                                            key={`${index}-${note}`}
                                        >
                                            <span className="cu-note-number">
                                                {index + 1}
                                            </span>
                                            <p>{note}</p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="cu-no-notes">
                                    <span>📝</span>
                                    <p>No notes added yet.</p>
                                </div>
                            )}

                            <div className="cu-add-note">
                                <label htmlFor="customer-note">
                                    Add a new note
                                </label>

                                <textarea
                                    id="customer-note"
                                    rows={4}
                                    placeholder="Write your customer note here..."
                                    value={newNote}
                                    onChange={(e) => setNewNote(e.target.value)}
                                    disabled={savingNote}
                                />

                                <button
                                    type="button"
                                    className="cu-btn primary cu-save-note"
                                    disabled={!newNote.trim() || savingNote}
                                    onClick={handleAddNote}
                                >
                                    {savingNote ? "Saving..." : "Save note"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Customers;
