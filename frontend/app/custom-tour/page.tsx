
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import {
    changeCustomTourStatus,
    CUSTOM_TOUR_STATUSES,
    CustomTourPackage,
    CustomTourStatus,
    deleteCustomTour,
    getCustomToursByCompany,
} from "../apiservice/custometours";

import "./custome-tour.css";

export default function CustomToursPage() {
    const router = useRouter();
    const onShare = async (tour: CustomTourPackage) => {
        if (!tour.packageCode) {
            Swal.fire({
                icon: "error",
                title: "Package Code Missing",
                text: "Cannot share this package without a package code.",
                confirmButtonColor: "#064e45",
            });
            return;
        }

        const shareUrl =
            `${window.location.origin}/custom-tour/view?code=${encodeURIComponent(tour.packageCode)}`;

        const customerName = tour.customer?.fullName || "Customer";

        const message = `Hello ${customerName},

Here are your customized tour package details.

Package Code: ${tour.packageCode}
Package: ${tour.title || "Customized Tour"}

View your complete tour package here:
${shareUrl}`;

        const result = await Swal.fire({
            title: "Share Custom Tour",
            html: `
            <div class="share-tour-popup">
                <div class="share-tour-code">${tour.packageCode}</div>
                <p>Choose how you want to share this package.</p>
                <div class="share-tour-link">${shareUrl}</div>
            </div>
        `,
            showCancelButton: true,
            showDenyButton: true,
            confirmButtonText: '<i class="bi bi-copy"></i> Copy Link',
            denyButtonText: '<i class="bi bi-whatsapp"></i> WhatsApp',
            cancelButtonText: "Close",
            confirmButtonColor: "#064e45",
            denyButtonColor: "#25D366",
            cancelButtonColor: "#64748b",
            reverseButtons: true,
        });

        if (result.isConfirmed) {
            try {
                await navigator.clipboard.writeText(shareUrl);

                Swal.fire({
                    toast: true,
                    position: "top-end",
                    icon: "success",
                    title: "Package link copied!",
                    showConfirmButton: false,
                    timer: 2000,
                });
            } catch {
                Swal.fire({
                    icon: "error",
                    title: "Copy Failed",
                    text: "Unable to copy the link. Please copy it manually.",
                    confirmButtonColor: "#064e45",
                });
            }
        } else if (result.isDenied) {
            const whatsappUrl =
                `https://wa.me/?text=${encodeURIComponent(message)}`;

            window.open(whatsappUrl, "_blank", "noopener,noreferrer");
        }
    };
    const [companyId, setCompanyId] = useState<number | null>(null);
    const [ready, setReady] = useState(false);
    const [tours, setTours] = useState<CustomTourPackage[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let id: number | null = null;

        const direct = sessionStorage.getItem("companyId");

        if (direct && !Number.isNaN(Number(direct))) {
            id = Number(direct);
        } else {
            try {
                const raw = sessionStorage.getItem("user");
                const fromUser = raw
                    ? JSON.parse(raw)?.companyId
                    : null;

                id =
                    fromUser != null && !Number.isNaN(Number(fromUser))
                        ? Number(fromUser)
                        : null;
            } catch {
                id = null;
            }
        }

        setCompanyId(id);
        setReady(true);
    }, []);

    const load = useCallback(async () => {
        if (!companyId) {
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const data = await getCustomToursByCompany(companyId);
            setTours(data);
        } catch (e) {
            setError(
                e instanceof Error ? e.message : "Failed to load custom tours"
            );
        } finally {
            setLoading(false);
        }
    }, [companyId]);

    useEffect(() => {
        if (ready) {
            load();
        }
    }, [ready, load]);

    const onStatusChange = async (
        id: number,
        status: CustomTourStatus
    ) => {
        try {
            await changeCustomTourStatus(id, status);
            await load();
        } catch (e) {
            setError(
                e instanceof Error ? e.message : "Status update failed"
            );
        }
    };

    const onDelete = async (id: number) => {
        const result = await Swal.fire({
            title: "Delete Custom Tour?",
            text: "Are you sure you want to delete this custom tour package? This action cannot be undone.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Yes, Delete",
            cancelButtonText: "Cancel",
            reverseButtons: true,
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#64748b",
            background: "#ffffff",
            color: "#1e293b",
        });

        if (!result.isConfirmed) return;

        try {
            Swal.fire({
                title: "Deleting...",
                text: "Please wait while we delete the custom tour.",
                allowOutsideClick: false,
                allowEscapeKey: false,
                didOpen: () => {
                    Swal.showLoading();
                },
            });

            await deleteCustomTour(id);

            await load();

            await Swal.fire({
                title: "Deleted!",
                text: "Custom tour package deleted successfully.",
                icon: "success",
                confirmButtonColor: "#064e45",
                timer: 2000,
                showConfirmButton: false,
            });

        } catch (e) {
            Swal.fire({
                title: "Delete Failed!",
                text: e instanceof Error ? e.message : "Failed to delete custom tour.",
                icon: "error",
                confirmButtonColor: "#064e45",
            });
        }
    };
    return (
        <div className="custom-tours-page">
            <div className="custom-tours-header">
                <div className="custom-tours-heading">
                    <h2>Custom Tours</h2>
                    <p>Manage your custom tour packages and bookings.</p>
                </div>

                <button
                    className="add-custom-tour-btn"
                    onClick={() => router.push("/custom-tour/create")}
                >
                    <span className="add-icon">+</span>
                    Add Custom Tour
                </button>
            </div>

            {error && (
                <div className="custom-tour-error">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => setError(null)}
                        aria-label="Close error"
                    >
                        ×
                    </button>
                </div>
            )}

            {ready && !companyId ? (
                <div className="custom-tours-empty">
                    <div className="empty-icon">!</div>
                    <h3>Company ID Not Found</h3>
                    <p>Please log in again to access your custom tours.</p>
                </div>
            ) : loading ? (
                <div className="custom-tours-loading">
                    <div className="custom-tours-spinner"></div>
                    <p>Loading custom tours...</p>
                </div>
            ) : tours.length === 0 ? (
                <div className="custom-tours-empty">
                    <div className="empty-icon">✈</div>
                    <h3>No Custom Tours Yet</h3>
                    <p>Create your first custom tour package to get started.</p>

                    <button
                        className="add-custom-tour-btn empty-add-btn"
                        onClick={() => router.push("/custom-tour/create")}
                    >
                        + Create Custom Tour
                    </button>
                </div>
            ) : (
                <>
                    <div className="custom-tours-summary">
                        <div className="summary-card">
                            <div className="summary-label">Total Packages</div>
                            <div className="summary-value">{tours.length}</div>
                        </div>
                    </div>

                    <div className="custom-tours-table-container">
                        <table className="custom-tours-table">
                            <thead>
                                <tr>
                                    {[
                                        "Code",
                                        "Title",
                                        "Customer",
                                        "Dates",
                                        "Total",
                                        "Status",
                                        "Actions",
                                    ].map((heading) => (
                                        <th key={heading}>{heading}</th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {tours.map((t) => (
                                    <tr key={t.id}>
                                        <td>
                                            <span className="custom-tour-code">
                                                {t.packageCode || "-"}
                                            </span>
                                        </td>

                                        <td>
                                            <span className="custom-tour-title">
                                                {t.title || "-"}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="custom-tour-customer">
                                                {t.customer?.fullName || "-"}
                                            </div>

                                            <div className="custom-tour-phone">
                                                {t.customer?.phone || ""}
                                            </div>
                                        </td>

                                        <td>
                                            <div className="custom-tour-dates">
                                                <span>{t.startDate ?? "-"}</span>
                                                <span className="date-separator">
                                                    →
                                                </span>
                                                <span>{t.endDate ?? "-"}</span>
                                            </div>
                                        </td>

                                        <td>
                                            <span className="custom-tour-price">
                                                {t.totalPrice != null
                                                    ? `${t.currency ?? ""} ${t.totalPrice}`
                                                    : "-"}
                                            </span>
                                        </td>

                                        <td>
                                            <select
                                                className="custom-tour-status"
                                                value={t.status}
                                                onChange={(e) =>
                                                    onStatusChange(
                                                        t.id!,
                                                        e.target.value as CustomTourStatus
                                                    )
                                                }
                                            >
                                                {CUSTOM_TOUR_STATUSES.map((s) => (
                                                    <option key={s} value={s}>
                                                        {s}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                        <td>
                                            <div className="custom-tour-actions">
                                                <button
                                                    type="button"
                                                    className="custom-tour-share-btn"
                                                    title="Share Package"
                                                    onClick={() => onShare(t)}
                                                >
                                                    <i className="bi bi-share-fill"></i>
                                                </button>
                                                <button
                                                    type="button"
                                                    className="custom-tour-edit-btn"
                                                    onClick={() => {
                                                        localStorage.setItem("customTourId", String(t.id));
                                                        router.push("/custom-tour/edit");
                                                    }}
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    className="custom-tour-delete-btn"
                                                    onClick={() => onDelete(t.id!)}
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="custom-tours-footer">
                        Showing {tours.length} custom package
                        {tours.length !== 1 ? "s" : ""}
                    </div>
                </>
            )}
        </div>
    );
}
