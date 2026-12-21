
"use client";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import "./custome-tourform.css";
import Swal from "sweetalert2";

import {
    CustomActivity,
    CustomDay,
    CustomStay,
    CustomTourPackage,
    CustomTravel,
    CustomTourImageType,
    uploadCustomTourImage,
} from "@/app/apiservice/custometours";

import {
    Customer,
    customerService,
    getCompanyId,
} from "@/app/apiservice/cutsomerService";

interface Props {
    initial: CustomTourPackage;
    submitLabel: string;
    onSubmit: (
        data: CustomTourPackage
    ) => Promise<CustomTourPackage | number | void>;
}
type ChildKey = "travels" | "stays" | "activities";

const num = (v: string): number | null =>
    v === "" ? null : Number(v);

const addDaysToDate = (date: string, n: number): string => {
    const d = new Date(`${date}T00:00:00`);
    d.setDate(d.getDate() + n);

    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");

    return `${d.getFullYear()}-${m}-${day}`;
};

const toLocalInput = (v?: string | null) =>
    v ? v.slice(0, 16) : "";

const fromLocalInput = (v: string) =>
    v ? `${v}:00` : null;


// =====================================================
// IMAGE UPLOADER
// =====================================================

function ImageUploader({
    images,
    type,
    onChange,
}: {
    images: string[];
    type: CustomTourImageType;
    onChange: (next: string[]) => void;
}) {
    const [uploading, setUploading] = useState(false);

    const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = "";

        if (!files.length) return;

        try {
            setUploading(true);

            const urls: string[] = [];

            for (const file of files) {
                const res = await uploadCustomTourImage(file, type);
                urls.push(res.url);
            }

            onChange([...images, ...urls]);
        } catch (err) {
            await Swal.fire({
                icon: "error",
                title: "Upload Failed",
                text: err instanceof Error
                    ? err.message
                    : "Could not upload image.",
                confirmButtonColor: "#064e45",
            });
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="ctf-images">
            {images.length > 0 && (
                <div className="ctf-images-list">
                    {images.map((url, k) => (
                        <div className="ctf-img" key={url + k}>
                            <img src={url} alt="" />

                            <button
                                type="button"
                                aria-label="Remove image"
                                onClick={() =>
                                    onChange(
                                        images.filter((_, idx) => idx !== k)
                                    )
                                }
                            >
                                ×
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <label className="ctf-btn-sm ctf-upload">
                {uploading ? "Uploading..." : "+ Add images"}

                <input
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    disabled={uploading}
                    onChange={pick}
                />
            </label>
        </div>
    );
}


// =====================================================
// SEARCHABLE CUSTOMER DROPDOWN
// =====================================================

function CustomerSearch({
    customers,
    selectedCustomerId,
    loading,
    disabled,
    onSelect,
}: {
    customers: Customer[];
    selectedCustomerId: string;
    loading: boolean;
    disabled: boolean;
    onSelect: (id: string) => void;
}) {
    const [search, setSearch] = useState("");
    const [open, setOpen] = useState(false);

    const wrapperRef = useRef<HTMLDivElement>(null);

    const selectedCustomer = customers.find(
        (c) => String(c.id) === selectedCustomerId
    );

    const filteredCustomers = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) return customers;

        return customers.filter((customer) => {
            const name = customer.fullName ?? "";
            const phone = customer.phone ?? "";
            const email = customer.email ?? "";

            return (
                name.toLowerCase().includes(query) ||
                phone.toLowerCase().includes(query) ||
                email.toLowerCase().includes(query)
            );
        });
    }, [customers, search]);

    useEffect(() => {
        const handleOutsideClick = (event: MouseEvent) => {
            if (
                wrapperRef.current &&
                !wrapperRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
        };
    }, []);

    const handleSelect = (customer: Customer) => {
        if (!customer.id) return;

        onSelect(String(customer.id));
        setSearch("");
        setOpen(false);
    };

    return (
        <div className="ctf-customer-search" ref={wrapperRef}>
            <label className="ctf-customer-label">
                Select Customer *
            </label>

            <button
                type="button"
                className={`ctf-customer-trigger ${open ? "active" : ""}`}
                disabled={disabled || loading}
                onClick={() => {
                    setOpen((prev) => !prev);
                    setSearch("");
                }}
                aria-expanded={open}
                aria-haspopup="listbox"
            >
                <span className="ctf-customer-trigger-content">
                    <span className="ctf-customer-avatar">
                        {selectedCustomer
                            ? selectedCustomer.fullName?.charAt(0)?.toUpperCase() || "C"
                            : <i className="bi bi-person" />}
                    </span>

                    <span className="ctf-customer-trigger-info">
                        <strong>
                            {loading
                                ? "Loading customers..."
                                : selectedCustomer
                                    ? selectedCustomer.fullName
                                    : "Search and select customer"}
                        </strong>

                        <small>
                            {selectedCustomer
                                ? selectedCustomer.phone
                                : "Search by name, phone or email"}
                        </small>
                    </span>
                </span>

                <i className={`bi bi-chevron-${open ? "up" : "down"}`} />
            </button>

            {open && (
                <div className="ctf-customer-dropdown">
                    <div className="ctf-customer-searchbox">
                        <i className="bi bi-search" />

                        <input
                            autoFocus
                            type="text"
                            placeholder="Search name, phone or email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            disabled={loading}
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch("")}
                                aria-label="Clear search"
                            >
                                ×
                            </button>
                        )}
                    </div>

                    <div className="ctf-customer-results">
                        {loading ? (
                            <div className="ctf-customer-state">
                                <span className="ctf-spinner" />
                                Loading customers...
                            </div>
                        ) : filteredCustomers.length > 0 ? (
                            filteredCustomers.map((customer) => {
                                const isSelected =
                                    String(customer.id) === selectedCustomerId;

                                return (
                                    <button
                                        type="button"
                                        role="option"
                                        aria-selected={isSelected}
                                        key={customer.id}
                                        className={`ctf-customer-option ${isSelected ? "selected" : ""
                                            }`}
                                        onClick={() => handleSelect(customer)}
                                    >
                                        <span className="ctf-customer-avatar">
                                            {customer.fullName
                                                ?.charAt(0)
                                                ?.toUpperCase() || "C"}
                                        </span>

                                        <span className="ctf-customer-option-info">
                                            <strong>
                                                {customer.fullName}
                                            </strong>

                                            <small>
                                                <i className="bi bi-telephone" />
                                                {customer.phone}
                                            </small>

                                            {customer.email && (
                                                <small>
                                                    <i className="bi bi-envelope" />
                                                    {customer.email}
                                                </small>
                                            )}
                                        </span>

                                        {isSelected && (
                                            <i className="bi bi-check-circle-fill ctf-selected-icon" />
                                        )}
                                    </button>
                                );
                            })
                        ) : (
                            <div className="ctf-customer-state">
                                <i className="bi bi-search" />
                                <strong>No customers found</strong>
                                <span>
                                    Try another name, phone number or email.
                                </span>
                            </div>
                        )}
                    </div>

                    {!loading && (
                        <div className="ctf-customer-dropdown-footer">
                            {filteredCustomers.length} of {customers.length} customers
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}


// =====================================================
// MAIN CUSTOM TOUR FORM
// =====================================================

export default function CustomTourForm({
    initial,
    submitLabel,
    onSubmit,
}: Props) {
    const [form, setForm] = useState<CustomTourPackage>({
        ...initial,
        startDate: initial.startDate ?? "",
        endDate: initial.endDate ?? "",
        images: initial.images ?? [],
        days: initial.days ?? [],
    });

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [customers, setCustomers] = useState<Customer[]>([]);
    const [loadingCustomers, setLoadingCustomers] = useState(false);

    const [selectedCustomerId, setSelectedCustomerId] = useState(
        initial.customer?.id
            ? String(initial.customer.id)
            : ""
    );

    const days = form.days ?? [];

    // =================================================
    // LOAD COMPANY CUSTOMERS
    // =================================================

    useEffect(() => {
        let active = true;

        const loadCustomers = async () => {
            try {
                setLoadingCustomers(true);

                const companyId = getCompanyId();

                if (!companyId) {
                    throw new Error(
                        "Company ID not found. Please log in again."
                    );
                }

                const response =
                    await customerService.getByCompanyId(companyId);

                if (!active) return;

                const list = response ?? [];

                setCustomers(list);

                if (initial.customer?.id) {
                    const existing = list.find(
                        (c) =>
                            String(c.id) === String(initial.customer.id)
                    );

                    if (existing) {
                        setSelectedCustomerId(String(existing.id));

                        setForm((prev) => ({
                            ...prev,
                            customer: {
                                ...prev.customer,
                                ...existing,
                            } as CustomTourPackage["customer"],
                        }));
                    }
                }
            } catch (err) {
                if (!active) return;

                console.error("Failed to load company customers:", err);

                await Swal.fire({
                    icon: "error",
                    title: "Customers Loading Failed",
                    text: err instanceof Error
                        ? err.message
                        : "Unable to load company customers.",
                    confirmButtonColor: "#064e45",
                });
            } finally {
                if (active) setLoadingCustomers(false);
            }
        };

        loadCustomers();

        return () => {
            active = false;
        };
    }, [initial.customer?.id]);

    // =================================================
    // GENERAL FIELD HANDLERS
    // =================================================

    const setField = <K extends keyof CustomTourPackage>(
        key: K,
        value: CustomTourPackage[K]
    ) => {
        setForm((f) => ({
            ...f,
            [key]: value,
        }));
    };

    // =================================================
    // CUSTOMER SELECTION
    // =================================================

    const handleCustomerChange = (customerId: string) => {
        setSelectedCustomerId(customerId);

        const selected = customers.find(
            (customer) => String(customer.id) === customerId
        );

        if (!selected) {
            setForm((prev) => ({
                ...prev,
                customer: {
                    ...prev.customer,
                    id: undefined,
                    fullName: "",
                    phone: "",
                    email: "",
                    address: "",
                } as CustomTourPackage["customer"],
            }));

            return;
        }

        const customerData = {
            id: selected.id,
            fullName: selected.fullName,
            phone: selected.phone,
            email: selected.email ?? "",
            address: selected.address ?? "",
        };

        setForm((prev) => ({
            ...prev,
            customer: customerData as CustomTourPackage["customer"],
        }));
    };

    // =================================================
    // ITINERARY HANDLERS
    // =================================================

    const setDays = (next: CustomDay[]) =>
        setField("days", next);

    const addDay = () => {
        const n = days.length;

        setDays([
            ...days,
            {
                dayNumber: n + 1,
                tourDate: form.startDate
                    ? addDaysToDate(form.startDate, n)
                    : "",
                title: "",
                description: "",
                travels: [],
                stays: [],
                activities: [],
            },
        ]);
    };

    const removeDay = (i: number) => {
        const next = days
            .filter((_, idx) => idx !== i)
            .map((d, idx) => ({
                ...d,
                dayNumber: idx + 1,
            }));

        setDays(next);
    };

    const patchDay = (
        i: number,
        patch: Partial<CustomDay>
    ) => {
        setDays(
            days.map((d, idx) =>
                idx === i ? { ...d, ...patch } : d
            )
        );
    };

    // =================================================
    // CHILD HANDLERS
    // =================================================

    const addChild = (i: number, key: ChildKey) => {
        const blank: CustomTravel | CustomStay | CustomActivity =
            key === "travels"
                ? { travelMode: "FLIGHT" }
                : key === "stays"
                    ? { images: [] }
                    : {
                        sequenceNumber: days[i].activities.length + 1,
                        images: [],
                    };

        patchDay(i, {
            [key]: [...days[i][key], blank],
        } as Partial<CustomDay>);
    };

    const removeChild = (
        i: number,
        key: ChildKey,
        j: number
    ) => {
        patchDay(i, {
            [key]: days[i][key].filter(
                (_, idx) => idx !== j
            ),
        } as Partial<CustomDay>);
    };

    const patchChild = (
        i: number,
        key: ChildKey,
        j: number,
        patch: Record<string, unknown>
    ) => {
        patchDay(i, {
            [key]: days[i][key].map((c, idx) =>
                idx === j ? { ...c, ...patch } : c
            ),
        } as Partial<CustomDay>);
    };

    // =================================================
    // TOTAL COST
    // =================================================

    const total = useMemo(() => {
        let sum = 0;

        days.forEach((d) => {
            (
                ["travels", "stays", "activities"] as ChildKey[]
            ).forEach((key) => {
                (d[key] as { cost?: number | null }[]).forEach(
                    (item) => {
                        sum += item.cost ?? 0;
                    }
                );
            });
        });

        return sum;
    }, [days]);

    // =================================================
    // SUBMIT
    // =================================================

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!selectedCustomerId || !form.customer?.id) {
            const message = "Please select a customer.";

            setError(message);

            await Swal.fire({
                icon: "warning",
                title: "Customer Required",
                text: message,
                confirmButtonColor: "#064e45",
            });

            return;
        }

        if (
            !form.customer?.fullName?.trim() ||
            !form.customer?.phone?.trim()
        ) {
            const message = "Customer name and phone are required.";

            setError(message);

            await Swal.fire({
                icon: "warning",
                title: "Required Fields",
                text: message,
                confirmButtonColor: "#064e45",
            });

            return;
        }

        if (
            form.startDate &&
            form.endDate &&
            form.endDate < form.startDate
        ) {
            const message = "End date cannot be before start date.";

            setError(message);

            await Swal.fire({
                icon: "warning",
                title: "Invalid Dates",
                text: message,
                confirmButtonColor: "#064e45",
            });

            return;
        }

        const selectedCustomer = customers.find(
            (customer) =>
                String(customer.id) === selectedCustomerId
        );

        if (!selectedCustomer?.id) {
            const message = "Selected customer was not found. Please select again.";

            setError(message);

            await Swal.fire({
                icon: "warning",
                title: "Invalid Customer",
                text: message,
                confirmButtonColor: "#064e45",
            });

            return;
        }

        const result = await Swal.fire({
            title: submitLabel.toLowerCase().includes("create")
                ? "Create Custom Tour?"
                : "Update Custom Tour?",
            text: "Are you sure you want to continue?",
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Yes, Continue",
            cancelButtonText: "Cancel",
            reverseButtons: true,
            confirmButtonColor: "#064e45",
            cancelButtonColor: "#64748b",
        });

        if (!result.isConfirmed) return;

        // Keep the existing customer's database ID in the payload.
        const payload: CustomTourPackage = {
            ...form,

            customer: {
                id: selectedCustomer.id,
                fullName: selectedCustomer.fullName,
                phone: selectedCustomer.phone,
                email: selectedCustomer.email ?? "",
                address: selectedCustomer.address ?? "",
            } as CustomTourPackage["customer"],

            startDate: form.startDate || null,
            endDate: form.endDate || null,

            days: days.map((d, idx) => ({
                ...d,
                dayNumber: d.dayNumber ?? idx + 1,
                tourDate: d.tourDate || null,
            })),
        };

        try {
            setSaving(true);

            Swal.fire({
                title: "Saving Custom Tour...",
                text: "Please wait while we save your changes.",
                allowOutsideClick: false,
                allowEscapeKey: false,
                showConfirmButton: false,
                didOpen: () => Swal.showLoading(),
            });

            // 1. Create the custom tour.
            const createdTour = await onSubmit(payload);

            // 2. Get the generated custom tour ID.
            const customTourId =
                typeof createdTour === "number"
                    ? createdTour
                    : createdTour?.id;

            if (!customTourId) {
                throw new Error(
                    "Custom tour was created, but the generated custom tour ID was not returned."
                );
            }

            // 3. Update the selected existing customer.
            await customerService.update(Number(selectedCustomer.id), {
                ...selectedCustomer,
                customPackageId: Number(customTourId),
            });

            console.log("Customer custom tour relationship updated:", {
                customerId: selectedCustomer.id,
                customPackageId: customTourId,
            });

        } catch (err) {
            const message = err instanceof Error
                ? err.message
                : "Failed to save custom tour.";

            setError(message);

            await Swal.fire({
                icon: "error",
                title: "Save Failed",
                text: message,
                confirmButtonColor: "#064e45",
            });
        } finally {
            setSaving(false);
        }
    };

    // =================================================
    // UI
    // =================================================

    return (
        <form className="ctf" onSubmit={handleSubmit}>
            {error && (
                <div className="ctf-error">
                    {error}
                </div>
            )}

            {/* PACKAGE DETAILS */}

            <section className="ctf-card">
                <h3>Package Details</h3>

                <div className="ctf-grid">
                    <label className="ctf-wide">
                        Title
                        <input
                            value={form.title ?? ""}
                            onChange={(e) => setField("title", e.target.value)}
                        />
                    </label>

                    <label>
                        Start date
                        <input
                            type="date"
                            value={form.startDate ?? ""}
                            onChange={(e) => setField("startDate", e.target.value)}
                        />
                    </label>

                    <label>
                        End date
                        <input
                            type="date"
                            value={form.endDate ?? ""}
                            onChange={(e) => setField("endDate", e.target.value)}
                        />
                    </label>

                    <label>
                        Adults
                        <input
                            type="number"
                            min={0}
                            value={form.adults ?? ""}
                            onChange={(e) => setField("adults", num(e.target.value))}
                        />
                    </label>

                    <label>
                        Children
                        <input
                            type="number"
                            min={0}
                            value={form.children ?? ""}
                            onChange={(e) => setField("children", num(e.target.value))}
                        />
                    </label>

                    <label>
                        Currency
                        <input
                            value={form.currency ?? ""}
                            onChange={(e) => setField("currency", e.target.value)}
                        />
                    </label>

                    <label className="ctf-full">
                        Special requests
                        <textarea
                            rows={3}
                            value={form.specialRequests ?? ""}
                            onChange={(e) =>
                                setField("specialRequests", e.target.value)
                            }
                        />
                    </label>

                    <div className="ctf-full ctf-field">
                        <span className="ctf-field-label">
                            Package images
                        </span>

                        <ImageUploader
                            images={form.images ?? []}
                            type="packages"
                            onChange={(imgs) => setField("images", imgs)}
                        />
                    </div>
                </div>
            </section>



            {/* ITINERARY */}

            <section className="ctf-card">
                <div className="ctf-row">
                    <h3>Itinerary</h3>

                    <button
                        type="button"
                        className="ctf-btn"
                        onClick={addDay}
                    >
                        + Add Day
                    </button>
                </div>

                {days.length === 0 && (
                    <p className="ctf-muted">No days added yet.</p>
                )}

                {days.map((day, i) => (
                    <div className="ctf-day" key={i}>
                        <div className="ctf-row">
                            <strong>Day {day.dayNumber ?? i + 1}</strong>

                            <button
                                type="button"
                                className="ctf-link-danger"
                                onClick={() => removeDay(i)}
                            >
                                Remove day
                            </button>
                        </div>

                        <div className="ctf-grid">
                            <label>
                                Date
                                <input
                                    type="date"
                                    value={day.tourDate ?? ""}
                                    onChange={(e) =>
                                        patchDay(i, {
                                            tourDate: e.target.value,
                                        })
                                    }
                                />
                            </label>

                            <label className="ctf-wide">
                                Title
                                <input
                                    value={day.title ?? ""}
                                    onChange={(e) =>
                                        patchDay(i, {
                                            title: e.target.value,
                                        })
                                    }
                                />
                            </label>

                            <label className="ctf-full">
                                Description
                                <textarea
                                    rows={2}
                                    value={day.description ?? ""}
                                    onChange={(e) =>
                                        patchDay(i, {
                                            description: e.target.value,
                                        })
                                    }
                                />
                            </label>
                        </div>

                        {/* TRAVELS */}

                        <div className="ctf-sub">
                            <div className="ctf-row">
                                <h4>Travels</h4>

                                <button
                                    type="button"
                                    className="ctf-btn-sm"
                                    onClick={() => addChild(i, "travels")}
                                >
                                    + Travel
                                </button>
                            </div>

                            {day.travels.map((t, j) => (
                                <div className="ctf-item" key={j}>
                                    <div className="ctf-grid">
                                        <label>
                                            Mode
                                            <select
                                                value={t.travelMode ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "travels", j, {
                                                        travelMode: e.target.value,
                                                    })
                                                }
                                            >
                                                <option value="FLIGHT">Flight</option>
                                                <option value="TRAIN">Train</option>
                                                <option value="BUS">Bus</option>
                                                <option value="CAB">Cab</option>
                                                <option value="FERRY">Ferry</option>
                                                <option value="OTHER">Other</option>
                                            </select>
                                        </label>

                                        <label>
                                            From
                                            <input
                                                value={t.fromLocation ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "travels", j, {
                                                        fromLocation: e.target.value,
                                                    })
                                                }
                                            />
                                        </label>

                                        <label>
                                            To
                                            <input
                                                value={t.toLocation ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "travels", j, {
                                                        toLocation: e.target.value,
                                                    })
                                                }
                                            />
                                        </label>

                                        <label>
                                            Reference no.
                                            <input
                                                value={t.referenceNumber ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "travels", j, {
                                                        referenceNumber: e.target.value,
                                                    })
                                                }
                                            />
                                        </label>

                                        <label>
                                            Departure
                                            <input
                                                type="datetime-local"
                                                value={toLocalInput(t.departureTime)}
                                                onChange={(e) =>
                                                    patchChild(i, "travels", j, {
                                                        departureTime: fromLocalInput(
                                                            e.target.value
                                                        ),
                                                    })
                                                }
                                            />
                                        </label>

                                        <label>
                                            Arrival
                                            <input
                                                type="datetime-local"
                                                value={toLocalInput(t.arrivalTime)}
                                                onChange={(e) =>
                                                    patchChild(i, "travels", j, {
                                                        arrivalTime: fromLocalInput(
                                                            e.target.value
                                                        ),
                                                    })
                                                }
                                            />
                                        </label>

                                        <label>
                                            Cost
                                            <input
                                                type="number"
                                                min={0}
                                                value={t.cost ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "travels", j, {
                                                        cost: num(e.target.value),
                                                    })
                                                }
                                            />
                                        </label>
                                    </div>

                                    <button
                                        type="button"
                                        className="ctf-link-danger"
                                        onClick={() =>
                                            removeChild(i, "travels", j)
                                        }
                                    >
                                        Remove
                                    </button>
                                </div>
                            ))}
                        </div>

                        {/* STAYS */}

                        <div className="ctf-sub">
                            <div className="ctf-row">
                                <h4>Stays</h4>

                                <button
                                    type="button"
                                    className="ctf-btn-sm"
                                    onClick={() => addChild(i, "stays")}
                                >
                                    + Stay
                                </button>
                            </div>

                            {day.stays.map((s, j) => (
                                <div className="ctf-item" key={j}>
                                    <div className="ctf-grid">
                                        <label>
                                            City
                                            <input
                                                value={s.cityName ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "stays", j, {
                                                        cityName: e.target.value,
                                                    })
                                                }
                                            />
                                        </label>

                                        <label>
                                            Hotel
                                            <input
                                                value={s.hotelName ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "stays", j, {
                                                        hotelName: e.target.value,
                                                    })
                                                }
                                            />
                                        </label>

                                        <label>
                                            Category
                                            <input
                                                placeholder="e.g. 4 Star"
                                                value={s.hotelCategory ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "stays", j, {
                                                        hotelCategory: e.target.value,
                                                    })
                                                }
                                            />
                                        </label>

                                        <label>
                                            Room type
                                            <input
                                                value={s.roomType ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "stays", j, {
                                                        roomType: e.target.value,
                                                    })
                                                }
                                            />
                                        </label>

                                        <label>
                                            Meal plan
                                            <select
                                                value={s.mealPlan ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "stays", j, {
                                                        mealPlan: e.target.value,
                                                    })
                                                }
                                            >
                                                <option value="">None</option>
                                                <option value="EP">EP (room only)</option>
                                                <option value="CP">CP (breakfast)</option>
                                                <option value="MAP">MAP (half board)</option>
                                                <option value="AP">AP (full board)</option>
                                            </select>
                                        </label>

                                        <label>
                                            Cost
                                            <input
                                                type="number"
                                                min={0}
                                                value={s.cost ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "stays", j, {
                                                        cost: num(e.target.value),
                                                    })
                                                }
                                            />
                                        </label>

                                        <div className="ctf-full ctf-field">
                                            <span className="ctf-field-label">
                                                Hotel images
                                            </span>

                                            <ImageUploader
                                                images={s.images ?? []}
                                                type="stays"
                                                onChange={(imgs) =>
                                                    patchChild(i, "stays", j, {
                                                        images: imgs,
                                                    })
                                                }
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        className="ctf-link-danger"
                                        onClick={() =>
                                            removeChild(i, "stays", j)
                                        }
                                    >
                                        Remove
                                    </button>
                                </div>
                            ))}
                        </div>

                        {/* ACTIVITIES */}

                        <div className="ctf-sub">
                            <div className="ctf-row">
                                <h4>Activities</h4>

                                <button
                                    type="button"
                                    className="ctf-btn-sm"
                                    onClick={() => addChild(i, "activities")}
                                >
                                    + Activity
                                </button>
                            </div>

                            {day.activities.map((a, j) => (
                                <div className="ctf-item" key={j}>
                                    <div className="ctf-grid">
                                        <label className="ctf-wide">
                                            Activity name
                                            <input
                                                value={a.activityName ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "activities", j, {
                                                        activityName: e.target.value,
                                                    })
                                                }
                                            />
                                        </label>

                                        <label>
                                            Order
                                            <input
                                                type="number"
                                                min={1}
                                                value={a.sequenceNumber ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "activities", j, {
                                                        sequenceNumber: num(
                                                            e.target.value
                                                        ),
                                                    })
                                                }
                                            />
                                        </label>

                                        <label>
                                            Cost
                                            <input
                                                type="number"
                                                min={0}
                                                value={a.cost ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "activities", j, {
                                                        cost: num(e.target.value),
                                                    })
                                                }
                                            />
                                        </label>

                                        <label className="ctf-full">
                                            Description
                                            <textarea
                                                rows={2}
                                                value={a.description ?? ""}
                                                onChange={(e) =>
                                                    patchChild(i, "activities", j, {
                                                        description: e.target.value,
                                                    })
                                                }
                                            />
                                        </label>

                                        <div className="ctf-full ctf-field">
                                            <span className="ctf-field-label">
                                                Activity images
                                            </span>

                                            <ImageUploader
                                                images={a.images ?? []}
                                                type="activities"
                                                onChange={(imgs) =>
                                                    patchChild(i, "activities", j, {
                                                        images: imgs,
                                                    })
                                                }
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        className="ctf-link-danger"
                                        onClick={() =>
                                            removeChild(i, "activities", j)
                                        }
                                    >
                                        Remove
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </section>

            {/* FOOTER */}

            <div className="ctf-footer">
                <div className="ctf-total">
                    Estimated total:{" "}
                    <strong>
                        {form.currency} {total.toLocaleString()}
                    </strong>
                </div>

                <button
                    type="submit"
                    className="ctf-submit"
                    disabled={saving || loadingCustomers}
                >
                    {saving ? "Saving..." : submitLabel}
                </button>
            </div>
        </form>
    );
}
