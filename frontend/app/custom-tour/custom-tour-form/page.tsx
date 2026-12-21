"use client";

import { useMemo, useState } from "react";

import "./custome-tourform.css";

import {
    CustomActivity,
    CustomDay,
    CustomStay,
    CustomTourPackage,
    CustomTravel,
    CustomTourImageType,        
    uploadCustomTourImage,      
} from "@/app/apiservice/custometours";
import Swal from "sweetalert2";

interface Props {
    initial: CustomTourPackage;
    submitLabel: string;
    onSubmit: (data: CustomTourPackage) => Promise<void>;
}

type ChildKey = "travels" | "stays" | "activities";

const num = (v: string): number | null => (v === "" ? null : Number(v));

const addDaysToDate = (date: string, n: number): string => {
    const d = new Date(`${date}T00:00:00`);
    d.setDate(d.getDate() + n);
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${m}-${day}`;
};

const toLocalInput = (v?: string | null) => (v ? v.slice(0, 16) : "");
const fromLocalInput = (v: string) => (v ? `${v}:00` : null);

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
        if (files.length === 0) return;

        try {
            setUploading(true);
            const urls: string[] = [];
            for (const f of files) {
                const res = await uploadCustomTourImage(f, type);
                urls.push(res.url);
            }
            onChange([...images, ...urls]);
        } catch (err) {
            await Swal.fire({
                icon: "error",
                title: "Upload Failed",
                text:
                    err instanceof Error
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
                                    onChange(images.filter((_, idx) => idx !== k))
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

    const days = form.days ?? [];

    const setField = <K extends keyof CustomTourPackage>(
        key: K,
        value: CustomTourPackage[K]
    ) => setForm((f) => ({ ...f, [key]: value }));

    const setCustomer = (key: string, value: string) =>
        setForm((f) => ({ ...f, customer: { ...f.customer, [key]: value } }));

    const setDays = (next: CustomDay[]) => setField("days", next);

    const addDay = () => {
        const n = days.length;
        setDays([
            ...days,
            {
                dayNumber: n + 1,
                tourDate: form.startDate ? addDaysToDate(form.startDate, n) : "",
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
            .map((d, idx) => ({ ...d, dayNumber: idx + 1 }));
        setDays(next);
    };

    const patchDay = (i: number, patch: Partial<CustomDay>) =>
        setDays(days.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));

    const addChild = (i: number, key: ChildKey) => {
        const blank: CustomTravel | CustomStay | CustomActivity =
            key === "travels"
                ? { travelMode: "FLIGHT" }
                : key === "stays"
                ? { images: [] }                                        
                : { sequenceNumber: days[i].activities.length + 1, images: [] }; 
        patchDay(i, { [key]: [...days[i][key], blank] } as Partial<CustomDay>);
    };

    const removeChild = (i: number, key: ChildKey, j: number) =>
        patchDay(i, {
            [key]: days[i][key].filter((_, idx) => idx !== j),
        } as Partial<CustomDay>);

    const patchChild = (
        i: number,
        key: ChildKey,
        j: number,
        patch: Record<string, unknown>
    ) =>
        patchDay(i, {
            [key]: days[i][key].map((c, idx) =>
                idx === j ? { ...c, ...patch } : c
            ),
        } as Partial<CustomDay>);

    const total = useMemo(() => {
        let sum = 0;
        days.forEach((d) =>
            (["travels", "stays", "activities"] as ChildKey[]).forEach((k) =>
                (d[k] as { cost?: number | null }[]).forEach((c) => {
                    sum += c.cost ?? 0;
                })
            )
        );
        return sum;
    }, [days]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!form.customer?.fullName?.trim() || !form.customer?.phone?.trim()) {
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

        const result = await Swal.fire({
            title: "Save Changes?",
            text: "Are you sure you want to update this custom tour?",
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Yes, Update",
            cancelButtonText: "Cancel",
            reverseButtons: true,
            confirmButtonColor: "#064e45",
            cancelButtonColor: "#64748b",
        });

        if (!result.isConfirmed) return;

        const payload: CustomTourPackage = {
            ...form,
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
                title: "Updating Custom Tour...",
                text: "Please wait while we save your changes.",
                allowOutsideClick: false,
                allowEscapeKey: false,
                showConfirmButton: false,
                didOpen: () => {
                    Swal.showLoading();
                },
            });

            await onSubmit(payload);

            await Swal.fire({
                toast: true,
                position: "top-end",
                icon: "success",
                title: "Custom tour updated successfully!",
                showConfirmButton: false,
                timer: 2000,
                timerProgressBar: true,
            });
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : "Failed to update custom tour.";

            setError(message);

            await Swal.fire({
                icon: "error",
                title: "Update Failed",
                text: message,
                confirmButtonColor: "#064e45",
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <form className="ctf" onSubmit={handleSubmit}>
            {error && <div className="ctf-error">{error}</div>}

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
                            onChange={(e) =>
                                setField("startDate", e.target.value)
                            }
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
                            onChange={(e) =>
                                setField("adults", num(e.target.value))
                            }
                        />
                    </label>
                    <label>
                        Children
                        <input
                            type="number"
                            min={0}
                            value={form.children ?? ""}
                            onChange={(e) =>
                                setField("children", num(e.target.value))
                            }
                        />
                    </label>
                    <label>
                        Currency
                        <input
                            value={form.currency ?? ""}
                            onChange={(e) =>
                                setField("currency", e.target.value)
                            }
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
                        <span className="ctf-field-label">Package images</span>
                        <ImageUploader
                            images={form.images ?? []}
                            type="packages"
                            onChange={(imgs) => setField("images", imgs)}
                        />
                    </div>
                </div>
            </section>

            <section className="ctf-card">
                <h3>Customer</h3>
                <div className="ctf-grid">
                    <label>
                        Full name *
                        <input
                            value={form.customer.fullName}
                            onChange={(e) =>
                                setCustomer("fullName", e.target.value)
                            }
                        />
                    </label>
                    <label>
                        Phone *
                        <input
                            value={form.customer.phone}
                            onChange={(e) => setCustomer("phone", e.target.value)}
                        />
                    </label>
                    <label>
                        Email
                        <input
                            type="email"
                            value={form.customer.email ?? ""}
                            onChange={(e) => setCustomer("email", e.target.value)}
                        />
                    </label>
                    <label>
                        Address
                        <input
                            value={form.customer.address ?? ""}
                            onChange={(e) =>
                                setCustomer("address", e.target.value)
                            }
                        />
                    </label>
                </div>
            </section>

            <section className="ctf-card">
                <div className="ctf-row">
                    <h3>Itinerary</h3>
                    <button type="button" className="ctf-btn" onClick={addDay}>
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
                                        patchDay(i, { tourDate: e.target.value })
                                    }
                                />
                            </label>
                            <label className="ctf-wide">
                                Title
                                <input
                                    value={day.title ?? ""}
                                    onChange={(e) =>
                                        patchDay(i, { title: e.target.value })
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
                                                        travelMode:
                                                            e.target.value,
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
                                                        fromLocation:
                                                            e.target.value,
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
                                                        toLocation:
                                                            e.target.value,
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
                                                        referenceNumber:
                                                            e.target.value,
                                                    })
                                                }
                                            />
                                        </label>
                                        <label>
                                            Departure
                                            <input
                                                type="datetime-local"
                                                value={toLocalInput(
                                                    t.departureTime
                                                )}
                                                onChange={(e) =>
                                                    patchChild(i, "travels", j, {
                                                        departureTime:
                                                            fromLocalInput(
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
                                                value={toLocalInput(
                                                    t.arrivalTime
                                                )}
                                                onChange={(e) =>
                                                    patchChild(i, "travels", j, {
                                                        arrivalTime:
                                                            fromLocalInput(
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
                                                        hotelName:
                                                            e.target.value,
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
                                                        hotelCategory:
                                                            e.target.value,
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
                                                        roomType:
                                                            e.target.value,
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
                                                        mealPlan:
                                                            e.target.value,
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
                                                    patchChild(
                                                        i,
                                                        "activities",
                                                        j,
                                                        {
                                                            activityName:
                                                                e.target.value,
                                                        }
                                                    )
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
                                                    patchChild(
                                                        i,
                                                        "activities",
                                                        j,
                                                        {
                                                            sequenceNumber: num(
                                                                e.target.value
                                                            ),
                                                        }
                                                    )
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
                                                    patchChild(
                                                        i,
                                                        "activities",
                                                        j,
                                                        {
                                                            cost: num(
                                                                e.target.value
                                                            ),
                                                        }
                                                    )
                                                }
                                            />
                                        </label>
                                        <label className="ctf-full">
                                            Description
                                            <textarea
                                                rows={2}
                                                value={a.description ?? ""}
                                                onChange={(e) =>
                                                    patchChild(
                                                        i,
                                                        "activities",
                                                        j,
                                                        {
                                                            description:
                                                                e.target.value,
                                                        }
                                                    )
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
                                                    patchChild(
                                                        i,
                                                        "activities",
                                                        j,
                                                        { images: imgs }
                                                    )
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

            <div className="ctf-footer">
                <div className="ctf-total">
                    Estimated total:{" "}
                    <strong>
                        {form.currency} {total.toLocaleString()}
                    </strong>
                </div>
                <button type="submit" className="ctf-submit" disabled={saving}>
                    {saving ? "Saving..." : submitLabel}
                </button>
            </div>
        </form>
    );
}