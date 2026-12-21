
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Breadcrumb from "@/app/component/BreadCrumb";
import Swal from "sweetalert2";
import "./edit-custom.css";

import {
    CustomTourPackage,
    getCustomTourById,
    updateCustomTour,
} from "@/app/apiservice/custometours";

import CustomTourForm from "../custom-tour-form/page";

export default function EditCustomTourPage() {
    const router = useRouter();

    const [id, setId] = useState<number | null>(null);
    const [tour, setTour] = useState<CustomTourPackage | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const storedId = localStorage.getItem("customTourId");

        if (!storedId || !/^\d+$/.test(storedId)) {
            setError("Invalid custom tour ID. Please select a tour again.");
            setLoading(false);
            return;
        }

        const parsedId = Number(storedId);

        if (!Number.isSafeInteger(parsedId) || parsedId <= 0) {
            setError("Invalid custom tour ID.");
            setLoading(false);
            return;
        }

        setId(parsedId);
    }, []);

    useEffect(() => {
        if (id === null) return;

        const loadTour = async () => {
            try {
                setLoading(true);
                setError(null);

                const data = await getCustomTourById(id);
                setTour(data);
            } catch (e) {
                setError(
                    e instanceof Error
                        ? e.message
                        : "Failed to load custom tour"
                );
            } finally {
                setLoading(false);
            }
        };

        loadTour();
    }, [id]);

    const handleUpdate = async (data: CustomTourPackage) => {
        if (id === null) {
            throw new Error("Invalid custom tour ID.");
        }

        try {
            await updateCustomTour(id, data);

            localStorage.removeItem("customTourId");

            router.push("/custom-tour");
        } catch (error) {
            throw error instanceof Error
                ? error
                : new Error("Unable to update custom tour.");
        }
    };

    return (
        <div className="trip-create">
            <Breadcrumb
                items={[
                    { label: "Custom Tours", href: "/custom-tour" },
                    { label: tour?.packageCode ?? "Edit" },
                ]}
            />

            <h2 style={{ marginBottom: 16 }}>
                Edit Custom Tour
            </h2>

            {error && (
                <div style={{ color: "#b91c1c", marginBottom: 16 }}>
                    {error}

                    <button
                        type="button"
                        onClick={() => router.push("/custom-tour")}
                        style={{
                            display: "block",
                            marginTop: 10,
                            padding: "8px 16px",
                            background: "#064e45",
                            color: "#fff",
                            border: "none",
                            borderRadius: 6,
                            cursor: "pointer",
                        }}
                    >
                        Back to Custom Tours
                    </button>
                </div>
            )}

            {loading && (
                <p>Loading custom tour...</p>
            )}

            {!loading && tour && (
                <CustomTourForm
                    initial={tour}
                    submitLabel="Save Changes"
                    onSubmit={handleUpdate}
                />
            )}
        </div>
    );
}
