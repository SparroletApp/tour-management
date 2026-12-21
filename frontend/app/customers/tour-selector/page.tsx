"use client";

// save as: app/customers/components/TourSelector.tsx
import { useEffect, useMemo, useState } from "react";
import { tourPackageService } from "@/app/apiservice/tourservice";
import { getCustomToursByCompany, CustomTourPackage } from "@/app/apiservice/custometours";
import { TourPackage } from "@/app/types/tour";

export type TourKind = "GROUP" | "CUSTOM";

export interface TourLink {
    kind: TourKind | null;
    tourPackageId: number | null;
    customPackageId: number | null;
}

export const emptyTourLink: TourLink = {
    kind: null,
    tourPackageId: null,
    customPackageId: null,
};

interface Props {
    companyId: number;
    value: TourLink;
    onChange: (next: TourLink) => void;
    /** custom tours that already belong to another customer (cannot be picked) */
    disabledCustomIds?: number[];
}

function TourSelector({ companyId, value, onChange, disabledCustomIds = [] }: Props) {
    const [groups, setGroups] = useState<TourPackage[] | null>(null);
    const [customs, setCustoms] = useState<CustomTourPackage[] | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [query, setQuery] = useState("");

    // load the list for the chosen option, using the company id
    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            setError("");
            try {
                if (value.kind === "GROUP" && groups === null) {
                    setLoading(true);
                    const res = await tourPackageService.getByCompanyId(companyId);
                    if (!cancelled) setGroups(res ?? []);
                } else if (value.kind === "CUSTOM" && customs === null) {
                    setLoading(true);
                    const res = await getCustomToursByCompany(companyId);
                    if (!cancelled) setCustoms(res ?? []);
                }
            } catch (e: any) {
                if (!cancelled) setError(e?.message || "Failed to load tours");
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        load();
        return () => {
            cancelled = true;
        };
    }, [value.kind, companyId, groups, customs]);

    const q = query.trim().toLowerCase();

    const filteredGroups = useMemo(
        () =>
            (groups ?? []).filter(
                (g: any) =>
                    !q || `${g.tourName ?? ""} ${g.tourCode ?? ""}`.toLowerCase().includes(q)
            ),
        [groups, q]
    );

    const filteredCustoms = useMemo(
        () =>
            (customs ?? []).filter(
                (c) => !q || `${c.title ?? ""} ${c.packageCode ?? ""}`.toLowerCase().includes(q)
            ),
        [customs, q]
    );

    const chooseKind = (kind: TourKind | null) => {
        setQuery("");
        onChange({ kind, tourPackageId: null, customPackageId: null });
    };

    return (
        <div className="tour-selector">
            <label className="cu-label">Link to a tour (optional)</label>

            <div className="tour-kind">
                <button
                    type="button"
                    className={value.kind === null ? "active" : ""}
                    onClick={() => chooseKind(null)}
                >
                    None
                </button>
                <button
                    type="button"
                    className={value.kind === "GROUP" ? "active" : ""}
                    onClick={() => chooseKind("GROUP")}
                >
                    Group tour
                </button>
                <button
                    type="button"
                    className={value.kind === "CUSTOM" ? "active" : ""}
                    onClick={() => chooseKind("CUSTOM")}
                >
                    Customised tour
                </button>
            </div>

            {value.kind && (
                <>
                    <input
                        className="cu-input"
                        placeholder="Search tours..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />

                    {loading && <p className="cu-muted">Loading...</p>}
                    {error && <p className="cu-error">{error}</p>}

                    <ul className="tour-list">
                        {value.kind === "GROUP" &&
                            filteredGroups.map((g: any) => (
                                <li
                                    key={g.id}
                                    className={value.tourPackageId === g.id ? "selected" : ""}
                                    onClick={() =>
                                        onChange({
                                            kind: "GROUP",
                                            tourPackageId: g.id,
                                            customPackageId: null,
                                        })
                                    }
                                >
                                    <span className="tour-code">{g.tourCode}</span>
                                    <span className="tour-name">{g.tourName}</span>
                                </li>
                            ))}

                        {value.kind === "CUSTOM" &&
                            filteredCustoms.map((c) => {
                                const taken =
                                    c.id != null &&
                                    disabledCustomIds.includes(c.id) &&
                                    value.customPackageId !== c.id;
                                return (
                                    <li
                                        key={c.id}
                                        className={`${
                                            value.customPackageId === c.id ? "selected" : ""
                                        } ${taken ? "disabled" : ""}`}
                                        onClick={() => {
                                            if (taken || c.id == null) return;
                                            onChange({
                                                kind: "CUSTOM",
                                                customPackageId: c.id,
                                                tourPackageId: c.baseTourPackageId ?? null,
                                            });
                                        }}
                                    >
                                        <span className="tour-code">{c.packageCode}</span>
                                        <span className="tour-name">{c.title}</span>
                                        {taken && (
                                            <span className="tour-tag">already has a customer</span>
                                        )}
                                    </li>
                                );
                            })}

                        {!loading &&
                            value.kind === "GROUP" &&
                            groups !== null &&
                            filteredGroups.length === 0 && (
                                <li className="empty">No group tours found</li>
                            )}
                        {!loading &&
                            value.kind === "CUSTOM" &&
                            customs !== null &&
                            filteredCustoms.length === 0 && (
                                <li className="empty">No customised tours found</li>
                            )}
                    </ul>
                </>
            )}
        </div>
    );
}

export default TourSelector;