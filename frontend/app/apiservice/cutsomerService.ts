import api from "./apiservice";

const BASE = "/api/custom-customers";

export type CustomerStatus = "ENQUIRED" | "IN_PROGRESS" | "CONFIRMED";

export const CUSTOMER_STATUSES: { value: CustomerStatus; label: string }[] = [
    { value: "ENQUIRED", label: "Enquired" },
    { value: "IN_PROGRESS", label: "In progress" },
    { value: "CONFIRMED", label: "Confirmed" },
];

export const DEFAULT_CUSTOMER_STATUS: CustomerStatus = "ENQUIRED";

export const statusLabel = (s?: string | null): string =>
    CUSTOMER_STATUSES.find((x) => x.value === s)?.label ?? (s || "-");

export interface Customer {
    id?: number;
    fullName: string;
    phone: string;
    email?: string | null;
    address?: string | null;
    status?: CustomerStatus | string;
    notes?: string[] | null;
    companyId?: number | null;
    tourPackageId?: number | null;
    customPackageId?: number | null;
}

export const getCompanyId = (): number | null => {
    if (typeof window === "undefined") return null;
    const raw = sessionStorage.getItem("company_id");
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
};

const requireCompanyId = (): number => {
    const id = getCompanyId();
    if (!id) throw new Error("Company ID not found. Please log in again.");
    return id;
};

export const customerService = {
    create: async (data: Customer): Promise<Customer> =>
        api.post<Customer>(BASE, { ...data, companyId: requireCompanyId() }),

    getById: async (id: number): Promise<Customer> =>
        api.get<Customer>(`${BASE}/${id}`),

    getAll: async (): Promise<Customer[]> =>
        api.get<Customer[]>(`${BASE}/company/${requireCompanyId()}`),

    getByCompanyId: async (companyId: number): Promise<Customer[]> =>
        api.get<Customer[]>(`${BASE}/company/${companyId}`),

    getByTourPackageId: async (tourPackageId: number): Promise<Customer[]> =>
        api.get<Customer[]>(`${BASE}/tour-package/${tourPackageId}`),

    getByCustomPackageId: async (customPackageId: number): Promise<Customer> =>
        api.get<Customer>(`${BASE}/custom-package/${customPackageId}`),

    update: async (id: number, data: Customer): Promise<Customer> =>
        api.put<Customer>(`${BASE}/${id}`, { ...data, companyId: requireCompanyId() }),

    changeStatus: async (id: number, status: CustomerStatus): Promise<Customer> =>
        api.put<Customer>(`${BASE}/${id}/status`, { status }),

    /** appends one note (string) or several (string[]) to the existing notes */
    addNotes: async (id: number, notes: string | string[]): Promise<Customer> =>
        api.post<Customer>(
            `${BASE}/${id}/notes`,
            Array.isArray(notes) ? { notes } : { note: notes }
        ),

    remove: async (id: number): Promise<void> =>
        api.delete<void>(`${BASE}/${id}`),
};