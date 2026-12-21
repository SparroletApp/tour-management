
"use client";

import { useRouter } from "next/navigation";
import Breadcrumb from "@/app/component/BreadCrumb";
import CustomTourForm from "../custom-tour-form/page";
import {
    createCustomTour,
    emptyCustomTour,
} from "@/app/apiservice/custometours";
import Swal from "sweetalert2";
import "./craete-custom.css";

const getCompanyId = (): number | null => {
    try {
        const raw = sessionStorage.getItem("user");
        return raw ? (JSON.parse(raw).companyId ?? null) : null;
    } catch {
        return null;
    }
};

export default function CreateCustomTourPage() {
    const router = useRouter();

    return (
        <div className="trip-create">
            <Breadcrumb
                items={[
                    { label: "Custom Tours", href: "/custom-tour" },
                    { label: "Create" },
                ]}
            />

            <h2 style={{ marginBottom: 16 }}>
                Create Custom Tour
            </h2>

            <CustomTourForm
                initial={emptyCustomTour(getCompanyId())}
                submitLabel="Create Custom Tour"
                onSubmit={async (data) => {
                    try {
                        // Return the created tour so the shared form
                        // can obtain its generated ID.
                        const createdTour = await createCustomTour(data);

                        Swal.fire({
                            toast: true,
                            position: "top-end",
                            icon: "success",
                            title: "Custom tour created successfully!",
                            showConfirmButton: false,
                            timer: 2000,
                            timerProgressBar: true,
                        });

                        setTimeout(() => {
                            router.push("/custom-tour");
                        }, 1000);

                        return createdTour;

                    } catch (error) {
                        Swal.fire({
                            icon: "error",
                            title: "Creation Failed",
                            text:
                                error instanceof Error
                                    ? error.message
                                    : "Unable to create custom tour.",
                            confirmButtonColor: "#064e45",
                        });

                        throw error;
                    }
                }}
            />
        </div>
    );
}
