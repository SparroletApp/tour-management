import api from "./apiservice";

const BASE = "/api/custom-tours";

export type CustomTourStatus =
    | "ENQUIRY"
    | "QUOTED"
    | "CONFIRMED"
    | "CANCELLED";

export const CUSTOM_TOUR_STATUSES: CustomTourStatus[] = [
    "ENQUIRY",
    "QUOTED",
    "CONFIRMED",
    "CANCELLED",
];

export type CustomTourImageType = "packages" | "activities" | "stays";   // NEW

export interface CustomCustomer {
    id?: number;
    fullName: string;
    phone: string;
    email?: string | null;
    address?: string | null;
}

export interface CustomTravel {
    id?: number;
    travelMode?: string | null;
    fromLocation?: string | null;
    toLocation?: string | null;
    referenceNumber?: string | null;
    departureTime?: string | null; // "YYYY-MM-DDTHH:mm:ss"
    arrivalTime?: string | null;
    cost?: number | null;
}

export interface CustomStay {
    id?: number;
    cityName?: string | null;
    hotelName?: string | null;
    hotelCategory?: string | null;
    roomType?: string | null;
    mealPlan?: string | null;
    cost?: number | null;
    images?: string[] | null;
}

export interface CustomActivity {
    id?: number;
    activityName?: string | null;
    description?: string | null;
    sequenceNumber?: number | null;
    cost?: number | null;
    images?: string[] | null;
}

export interface CustomDay {
    id?: number;
    dayNumber?: number | null;
    tourDate?: string | null; // "YYYY-MM-DD"
    title?: string | null;
    description?: string | null;
    travels: CustomTravel[];
    stays: CustomStay[];
    activities: CustomActivity[];
}

export interface CustomTourPackage {
    id?: number;
    packageCode?: string;
    companyId?: number | null;
    baseTourPackageId?: number | null;
    title?: string | null;
    images?: string[] | null;
    startDate?: string | null;
    endDate?: string | null;
    adults?: number | null;
    children?: number | null;
    currency?: string | null;
    status?: CustomTourStatus | string;
    totalPrice?: number | null;
    specialRequests?: string | null;
    createdAt?: string | null;
    customer: CustomCustomer;
    days?: CustomDay[];
}

export const emptyCustomTour = (
    companyId: number | null
): CustomTourPackage => ({
    companyId,
    title: "",
    images: [],                                   // NEW
    currency: "INR",
    startDate: "",
    endDate: "",
    adults: 1,
    children: 0,
    specialRequests: "",
    customer: { fullName: "", phone: "", email: "", address: "" },
    days: [],
});
export const uploadCustomTourImage = async (
    file: File,
    type: CustomTourImageType
): Promise<{ key: string; url: string }> => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("type", type);

    return api.post<{ key: string; url: string }>(`${BASE}/images`, fd, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
        timeout: 120000, 
    });
};

export const createCustomTour = async (
    data: CustomTourPackage
): Promise<CustomTourPackage> => {
    if (!data.companyId) {
        throw new Error("Company ID is required.");
    }

    return api.post<CustomTourPackage>(BASE, data);
};

export const createCustomTourFromPackage = async (
    tourId: number,
    data: CustomTourPackage
): Promise<CustomTourPackage> => {
    return api.post<CustomTourPackage>(
        `${BASE}/from-package/${tourId}`,
        data
    );
};

export const getCustomTourByCode = async (
    packageCode: string
): Promise<CustomTourPackage> => {
    if (!packageCode?.trim()) {
        throw new Error("Custom tour package code is required.");
    }

    return api.get<CustomTourPackage>(
        `${BASE}/code/${encodeURIComponent(packageCode.trim())}`
    );
};

export const getCustomTourById = async (
    id: number
): Promise<CustomTourPackage> => {
    return api.get<CustomTourPackage>(`${BASE}/${id}`);
};

export const getCustomToursByCompany = async (
    companyId: number
): Promise<CustomTourPackage[]> => {
    return api.get<CustomTourPackage[]>(
        `${BASE}/company/${companyId}`
    );
};

export const updateCustomTour = async (
    id: number,
    data: CustomTourPackage
): Promise<CustomTourPackage> => {
    return api.put<CustomTourPackage>(`${BASE}/${id}`, data);
};

export const changeCustomTourStatus = async (
    id: number,
    status: CustomTourStatus
): Promise<CustomTourPackage> => {
    return api.post<CustomTourPackage>(
        `${BASE}/${id}/status?value=${encodeURIComponent(status)}`
    );
};

export const deleteCustomTour = async (
    id: number
): Promise<void> => {
    return api.delete<void>(`${BASE}/${id}`);
};