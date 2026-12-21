"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Header from "@/app/header/page";
import "./custom-view.css";
import {
    CustomActivity,
    CustomDay,
    CustomStay,
    CustomTourPackage,
    CustomTravel,
    getCustomTourByCode,
} from "@/app/apiservice/custometours";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

const money = (amount?: number | null, currency?: string | null) => {
    if (amount == null || !Number.isFinite(Number(amount))) return "-";
    try {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: currency || "INR",
            maximumFractionDigits: 0,
        }).format(Number(amount));
    } catch {
        return `${currency || "INR"} ${Number(amount).toLocaleString("en-IN")}`;
    }
};

const formatDate = (value?: string | null) => {
    if (!value) return "-";
    const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const formatDateTime = (value?: string | null) => {
    if (!value) return "-";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const travelIcon = (mode?: string | null) => {
    switch ((mode || "").toUpperCase()) {
        case "FLIGHT":
            return "bi-airplane";
        case "TRAIN":
            return "bi-train-front";
        case "BUS":
            return "bi-bus-front";
        case "CAR":
        case "CAB":
        case "TAXI":
            return "bi-car-front";
        default:
            return "bi-signpost-split";
    }
};

const sum = (values: (number | null | undefined)[]) =>
    values.reduce<number>((t, v) => t + (v != null ? Number(v) || 0 : 0), 0);

const uniq = (list: (string | null | undefined)[]) =>
    Array.from(new Set(list.filter((x): x is string => !!x)));

interface HotelGroup {
    key: string;
    stay: CustomStay;
    nights: number;
    cost: number;
    images: string[];
    firstDate?: string | null;
    lastDate?: string | null;
}

const derive = (pkg: CustomTourPackage) => {
    const days: CustomDay[] = [...(pkg.days ?? [])].sort(
        (a, b) => (a.dayNumber ?? 0) - (b.dayNumber ?? 0)
    );

    const hotels = new Map<string, HotelGroup>();
    days.forEach((day) =>
        (day.stays ?? []).forEach((s) => {
            const key = `${s.hotelName || ""}|${s.cityName || ""}`;
            const g = hotels.get(key);
            if (g) {
                g.nights += 1;
                g.cost += Number(s.cost) || 0;
                g.images = uniq([...g.images, ...(s.images ?? [])]);
                g.lastDate = day.tourDate ?? g.lastDate;
            } else {
                hotels.set(key, {
                    key,
                    stay: s,
                    nights: 1,
                    cost: Number(s.cost) || 0,
                    images: uniq(s.images ?? []),
                    firstDate: day.tourDate,
                    lastDate: day.tourDate,
                });
            }
        })
    );
    const hotelList = Array.from(hotels.values());

    const travels = days.flatMap((d) =>
        (d.travels ?? []).map((t) => ({ t, dayNumber: d.dayNumber }))
    );

    const destinations = Array.from(
        hotelList
            .reduce((m, h) => {
                const city = h.stay.cityName;
                if (!city) return m;
                const cur = m.get(city);
                if (cur) {
                    cur.nights += h.nights;
                    if (!cur.image && h.images[0]) cur.image = h.images[0];
                } else {
                    m.set(city, { city, nights: h.nights, image: h.images[0] || "", hotel: h.stay.hotelName });
                }
                return m;
            }, new Map<string, { city: string; nights: number; image: string; hotel?: string | null }>())
            .values()
    );

    const activityImages = days.flatMap((d) => (d.activities ?? []).flatMap((a) => a.images ?? []));
    const allImages = uniq([
        ...(pkg.images ?? []),
        ...hotelList.flatMap((h) => h.images),
        ...activityImages,
    ]);

    const travelTotal = sum(travels.map((x) => x.t.cost));
    const stayTotal = sum(days.flatMap((d) => (d.stays ?? []).map((s) => s.cost)));
    const activityTotal = sum(days.flatMap((d) => (d.activities ?? []).map((a) => a.cost)));

    let durationDays = days.length;
    if (pkg.startDate && pkg.endDate) {
        const diff =
            Math.round(
                (new Date(pkg.endDate).getTime() - new Date(pkg.startDate).getTime()) / 86400000
            ) + 1;
        if (Number.isFinite(diff) && diff > 0) durationDays = diff;
    }

    return {
        days,
        hotelList,
        travels,
        destinations,
        allImages,
        travelTotal,
        stayTotal,
        activityTotal,
        durationDays,
        nights: Math.max(durationDays - 1, 0),
    };
};

/* ------------------------------------------------------------------ */
/* small components                                                    */
/* ------------------------------------------------------------------ */

type OpenLightbox = (images: string[], index: number) => void;

function Carousel({
    images,
    alt,
    onOpen,
    badge,
}: {
    images: string[];
    alt: string;
    onOpen: OpenLightbox;
    badge?: string | null;
}) {
    const [i, setI] = useState(0);
    const list = images.filter(Boolean);

    if (list.length === 0) {
        return (
            <div className="cv-hotel-image">
                <div className="cv-placeholder">
                    <i className="bi bi-building" />
                    <span>No photos added</span>
                </div>
                {badge && <span className="cv-hotel-badge">{badge}</span>}
            </div>
        );
    }

    const cur = Math.min(i, list.length - 1);

    return (
        <>
            <div className="cv-hotel-image">
                <img src={list[cur]} alt={alt} onClick={() => onOpen(list, cur)} />
                {list.length > 1 && (
                    <>
                        <button
                            type="button"
                            className="cv-arrow cv-arrow-prev"
                            aria-label="Previous photo"
                            onClick={() => setI((cur - 1 + list.length) % list.length)}
                        >
                            <i className="bi bi-chevron-left" />
                        </button>
                        <button
                            type="button"
                            className="cv-arrow cv-arrow-next"
                            aria-label="Next photo"
                            onClick={() => setI((cur + 1) % list.length)}
                        >
                            <i className="bi bi-chevron-right" />
                        </button>
                        <span className="cv-photo-count">
                            <i className="bi bi-images" /> {cur + 1}/{list.length}
                        </span>
                    </>
                )}
                {badge && <span className="cv-hotel-badge">{badge}</span>}
            </div>

            {list.length > 1 && (
                <div className="cv-thumbs">
                    {list.map((img, idx) => (
                        <button
                            type="button"
                            key={img + idx}
                            className={idx === cur ? "active" : ""}
                            onClick={() => setI(idx)}
                        >
                            <img src={img} alt={`${alt} ${idx + 1}`} />
                        </button>
                    ))}
                </div>
            )}
        </>
    );
}

function ActivityCard({
    activity,
    currency,
    onOpen,
}: {
    activity: CustomActivity;
    currency?: string | null;
    onOpen: OpenLightbox;
}) {
    const imgs = (activity.images ?? []).filter(Boolean);
    return (
        <article className="cv-activity">
            {imgs.length > 0 ? (
                <div className="cv-activity-img" onClick={() => onOpen(imgs, 0)}>
                    <img src={imgs[0]} alt={activity.activityName || "Activity"} loading="lazy" />
                    {imgs.length > 1 && (
                        <span className="cv-photo-count">
                            <i className="bi bi-images" /> {imgs.length}
                        </span>
                    )}
                </div>
            ) : (
                <div className="cv-activity-img cv-activity-noimg">
                    <i className="bi bi-stars" />
                </div>
            )}
            <div className="cv-activity-body">
                <h5>{activity.activityName || "Activity"}</h5>
                {activity.description && <p>{activity.description}</p>}
                {activity.cost != null && Number(activity.cost) > 0 && (
                    <span className="cv-activity-cost">{money(activity.cost, currency)}</span>
                )}
            </div>
        </article>
    );
}

function RouteCard({
    travel,
    dayNumber,
    currency,
}: {
    travel: CustomTravel;
    dayNumber?: number | null;
    currency?: string | null;
}) {
    return (
        <article className="cv-route-card">
            <div className="cv-route-top">
                <span className="cv-route-mode">
                    <i className={`bi ${travelIcon(travel.travelMode)}`} />
                    {travel.travelMode || "Travel"}
                </span>
                {dayNumber != null && <span>Day {dayNumber}</span>}
                {travel.referenceNumber && <span>{travel.referenceNumber}</span>}
                {travel.cost != null && Number(travel.cost) > 0 && (
                    <span className="cv-route-cost">{money(travel.cost, currency)}</span>
                )}
            </div>
            <div className="cv-route">
                <div>
                    <strong>{travel.fromLocation || "-"}</strong>
                    <span>{formatDateTime(travel.departureTime)}</span>
                </div>
                <div className="cv-route-line">
                    <i className={`bi ${travelIcon(travel.travelMode)}`} />
                    <span />
                </div>
                <div>
                    <strong>{travel.toLocation || "-"}</strong>
                    <span>{formatDateTime(travel.arrivalTime)}</span>
                </div>
            </div>
        </article>
    );
}

/* ------------------------------------------------------------------ */
/* page                                                                */
/* ------------------------------------------------------------------ */

function CustomViewContent() {
    const searchParams = useSearchParams();
    const code = searchParams.get("code") ?? "";

    const [pkg, setPkg] = useState<CustomTourPackage | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [heroImage, setHeroImage] = useState("");
    const [lightbox, setLightbox] = useState<{ images: string[]; index: number } | null>(null);

    useEffect(() => {
        let alive = true;

        const load = async () => {
            if (!code.trim()) {
                setError("This link is missing a package code.");
                setLoading(false);
                return;
            }
            try {
                setLoading(true);
                setError("");
                const data = await getCustomTourByCode(code);
                if (!alive) return;
                setPkg(data);
            } catch (err: any) {
                if (!alive) return;
                setPkg(null);
                setError(
                    err?.response?.status === 404
                        ? "We couldn't find a tour for this link."
                        : err?.response?.data?.message ||
                              err?.message ||
                              "Unable to load your tour. Please try again."
                );
            } finally {
                if (alive) setLoading(false);
            }
        };

        load();
        return () => {
            alive = false;
        };
    }, [code]);

    const d = useMemo(() => (pkg ? derive(pkg) : null), [pkg]);

    useEffect(() => {
        if (d) setHeroImage(d.allImages[0] || "");
    }, [d]);

    useEffect(() => {
        if (!lightbox) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setLightbox(null);
            if (e.key === "ArrowRight")
                setLightbox((l) => l && { ...l, index: (l.index + 1) % l.images.length });
            if (e.key === "ArrowLeft")
                setLightbox((l) => l && { ...l, index: (l.index - 1 + l.images.length) % l.images.length });
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [lightbox]);

    const openLightbox: OpenLightbox = (images, index) => setLightbox({ images, index });

    if (loading) {
        return (
            <div className="cv-site">
                <Header />
                <div className="cv-loading">
                    <div className="cv-spinner" />
                    <h3>Preparing your tour</h3>
                    <p>Please wait while we load your itinerary.</p>
                </div>
            </div>
        );
    }

    if (error || !pkg || !d) {
        return (
            <div className="cv-site">
                <Header />
                <div className="cv-error">
                    <i className="bi bi-exclamation-circle" />
                    <h3>Tour not available</h3>
                    <p>{error || "We couldn't find this tour package."}</p>
                </div>
            </div>
        );
    }

    const currency = pkg.currency || "INR";
    const travellers = (pkg.adults ?? 0) + (pkg.children ?? 0);
    const cities = d.destinations.map((x) => x.city);
    const status = String(pkg.status || "").toLowerCase();

    return (
        <div className="cv-site">
            <Header />

            <main className="cv-page">
                {/* ---------------- Hero ---------------- */}
                <section className="cv-hero">
                    <div className="cv-hero-image">
                        {heroImage ? (
                            <img src={heroImage} alt={pkg.title || "Custom tour"} />
                        ) : (
                            <div className="cv-hero-fallback">
                                <i className="bi bi-airplane-engines" />
                            </div>
                        )}
                        <div className="cv-hero-overlay" />

                        <div className="cv-hero-content">
                            <span className="cv-eyebrow">
                                <i className="bi bi-stars" />
                                YOUR CUSTOMIZED TOUR
                            </span>
                            <h1>{pkg.title || "Custom Tour Package"}</h1>
                            <p>
                                <i className="bi bi-geo-alt-fill" />
                                {cities.join(" · ") || "Your personalised itinerary"}
                            </p>
                            <div className="cv-hero-tags">
                                {pkg.packageCode && <span className="cv-chip">{pkg.packageCode}</span>}
                                {pkg.status && (
                                    <span className={`cv-chip cv-status cv-status-${status}`}>
                                        {pkg.status}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {d.allImages.length > 1 && (
                        <div className="cv-gallery-strip">
                            {d.allImages.slice(0, 14).map((img, idx) => (
                                <button
                                    type="button"
                                    key={img + idx}
                                    className={`cv-strip-item ${heroImage === img ? "active" : ""}`}
                                    onClick={() => setHeroImage(img)}
                                    aria-label={`View photo ${idx + 1}`}
                                >
                                    <img src={img} alt="" />
                                </button>
                            ))}
                        </div>
                    )}
                </section>

                <div className="cv-layout">
                    <div className="cv-main">
                        {/* ---------------- Overview ---------------- */}
                        <section className="cv-section">
                            <div className="cv-heading">
                                <div>
                                    <span className="cv-label">PREPARED FOR YOU</span>
                                    <h2>Tour Overview</h2>
                                </div>
                                {pkg.customer?.fullName && (
                                    <span className="cv-pill">
                                        <i className="bi bi-person-heart" /> {pkg.customer.fullName}
                                    </span>
                                )}
                            </div>

                            <div className="cv-highlights">
                                <div>
                                    <i className="bi bi-calendar2-week" />
                                    <span>Duration</span>
                                    <strong>
                                        {d.durationDays} Days / {d.nights} Nights
                                    </strong>
                                </div>
                                <div>
                                    <i className="bi bi-people" />
                                    <span>Travellers</span>
                                    <strong>
                                        {pkg.adults ?? 0} Adults
                                        {pkg.children ? ` · ${pkg.children} Children` : ""}
                                    </strong>
                                </div>
                                <div>
                                    <i className="bi bi-calendar-event" />
                                    <span>Start Date</span>
                                    <strong>{formatDate(pkg.startDate)}</strong>
                                </div>
                                <div>
                                    <i className="bi bi-calendar-check" />
                                    <span>End Date</span>
                                    <strong>{formatDate(pkg.endDate)}</strong>
                                </div>
                            </div>

                            {pkg.specialRequests && (
                                <div className="cv-special">
                                    <i className="bi bi-chat-heart" />
                                    <div>
                                        <strong>Your special requests</strong>
                                        <p>{pkg.specialRequests}</p>
                                    </div>
                                </div>
                            )}
                        </section>

                        {/* ---------------- Destinations ---------------- */}
                        {d.destinations.length > 0 && (
                            <section className="cv-section">
                                <div className="cv-heading">
                                    <div>
                                        <span className="cv-label">WHERE YOU WILL GO</span>
                                        <h2>Destinations</h2>
                                    </div>
                                    <span className="cv-count">{d.destinations.length} Places</span>
                                </div>

                                <div className="cv-destinations">
                                    {d.destinations.map((dest, idx) => (
                                        <article
                                            className="cv-destination"
                                            key={dest.city}
                                            onClick={() => dest.image && openLightbox([dest.image], 0)}
                                        >
                                            {dest.image ? (
                                                <img src={dest.image} alt={dest.city} loading="lazy" />
                                            ) : (
                                                <div className="cv-destination-fallback" />
                                            )}
                                            <div className="cv-destination-shade" />
                                            <span className="cv-destination-no">
                                                {String(idx + 1).padStart(2, "0")}
                                            </span>
                                            <div className="cv-destination-info">
                                                <h4>{dest.city}</h4>
                                                <span>
                                                    {dest.nights} Night{dest.nights !== 1 ? "s" : ""}
                                                    {dest.hotel ? ` · ${dest.hotel}` : ""}
                                                </span>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* ---------------- Itinerary ---------------- */}
                        <section className="cv-section">
                            <div className="cv-heading">
                                <div>
                                    <span className="cv-label">YOUR JOURNEY</span>
                                    <h2>Day by Day Itinerary</h2>
                                </div>
                                <span className="cv-count">{d.days.length} Days</span>
                            </div>

                            {d.days.length === 0 ? (
                                <p className="cv-empty">Your itinerary is being prepared.</p>
                            ) : (
                                <div className="cv-itinerary">
                                    {d.days.map((day, index) => (
                                        <article className="cv-day" key={day.id ?? index}>
                                            <div className="cv-day-marker">
                                                <span>DAY</span>
                                                <strong>{day.dayNumber ?? index + 1}</strong>
                                            </div>

                                            <div className="cv-day-content">
                                                <div className="cv-day-heading">
                                                    <h3>{day.title || "Day Plan"}</h3>
                                                    <span>
                                                        <i className="bi bi-calendar3" /> {formatDate(day.tourDate)}
                                                    </span>
                                                </div>

                                                {day.description && (
                                                    <p className="cv-day-description">{day.description}</p>
                                                )}

                                                {(day.stays ?? []).length > 0 && (
                                                    <div className="cv-day-stays">
                                                        {day.stays.map((s, k) => (
                                                            <div className="cv-day-stay" key={s.id ?? k}>
                                                                {s.images?.[0] ? (
                                                                    <img
                                                                        src={s.images[0]}
                                                                        alt={s.hotelName || "Hotel"}
                                                                        onClick={() => openLightbox(s.images!, 0)}
                                                                    />
                                                                ) : (
                                                                    <div className="cv-day-stay-icon">
                                                                        <i className="bi bi-building" />
                                                                    </div>
                                                                )}
                                                                <div>
                                                                    <small>OVERNIGHT STAY</small>
                                                                    <strong>{s.hotelName || "Hotel"}</strong>
                                                                    <span>
                                                                        {[s.cityName, s.roomType, s.mealPlan]
                                                                            .filter(Boolean)
                                                                            .join(" · ")}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                {(day.travels ?? []).length > 0 && (
                                                    <div className="cv-day-block">
                                                        <h4>
                                                            <i className="bi bi-signpost-2" /> Getting Around
                                                        </h4>
                                                        {day.travels.map((t, k) => (
                                                            <RouteCard key={t.id ?? k} travel={t} currency={currency} />
                                                        ))}
                                                    </div>
                                                )}

                                                {(day.activities ?? []).length > 0 && (
                                                    <div className="cv-day-block">
                                                        <h4>
                                                            <i className="bi bi-stars" /> Activities
                                                        </h4>
                                                        <div className="cv-activity-grid">
                                                            {day.activities.map((a, k) => (
                                                                <ActivityCard
                                                                    key={a.id ?? k}
                                                                    activity={a}
                                                                    currency={currency}
                                                                    onOpen={openLightbox}
                                                                />
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* ---------------- Accommodation ---------------- */}
                        {d.hotelList.length > 0 && (
                            <section className="cv-section">
                                <div className="cv-heading">
                                    <div>
                                        <span className="cv-label">YOUR STAY</span>
                                        <h2>Accommodation</h2>
                                    </div>
                                    <span className="cv-count">{d.hotelList.length} Hotels</span>
                                </div>

                                <div className="cv-hotel-grid">
                                    {d.hotelList.map((h) => (
                                        <article className="cv-hotel-card" key={h.key}>
                                            <Carousel
                                                images={h.images}
                                                alt={h.stay.hotelName || "Hotel"}
                                                onOpen={openLightbox}
                                                badge={h.stay.hotelCategory}
                                            />
                                            <div className="cv-hotel-body">
                                                <span className="cv-hotel-city">
                                                    <i className="bi bi-geo-alt" /> {h.stay.cityName || "Location"}
                                                </span>
                                                <h3>{h.stay.hotelName || "Hotel"}</h3>
                                                <div className="cv-hotel-details">
                                                    <span>
                                                        <small>Room</small>
                                                        <strong>{h.stay.roomType || "-"}</strong>
                                                    </span>
                                                    <span>
                                                        <small>Meals</small>
                                                        <strong>{h.stay.mealPlan || "-"}</strong>
                                                    </span>
                                                    <span>
                                                        <small>Nights</small>
                                                        <strong>{h.nights}</strong>
                                                    </span>
                                                </div>
                                                <div className="cv-hotel-dates">
                                                    <i className="bi bi-calendar-range" />
                                                    {formatDate(h.firstDate)}
                                                    {h.lastDate && h.lastDate !== h.firstDate
                                                        ? ` – ${formatDate(h.lastDate)}`
                                                        : ""}
                                                </div>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* ---------------- Travel ---------------- */}
                        {d.travels.length > 0 && (
                            <section className="cv-section">
                                <div className="cv-heading">
                                    <div>
                                        <span className="cv-label">GETTING THERE</span>
                                        <h2>Travel Details</h2>
                                    </div>
                                    <span className="cv-count">{d.travels.length} Legs</span>
                                </div>
                                <div className="cv-route-list">
                                    {d.travels.map((x, k) => (
                                        <RouteCard
                                            key={x.t.id ?? k}
                                            travel={x.t}
                                            dayNumber={x.dayNumber}
                                            currency={currency}
                                        />
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* ---------------- Photo gallery ---------------- */}
                        {d.allImages.length > 2 && (
                            <section className="cv-section">
                                <div className="cv-heading">
                                    <div>
                                        <span className="cv-label">GLIMPSES</span>
                                        <h2>Photo Gallery</h2>
                                    </div>
                                    <span className="cv-count">{d.allImages.length} Photos</span>
                                </div>
                                <div className="cv-mosaic">
                                    {d.allImages.slice(0, 9).map((img, idx) => (
                                        <button
                                            type="button"
                                            key={img + idx}
                                            className="cv-mosaic-item"
                                            onClick={() => openLightbox(d.allImages, idx)}
                                        >
                                            <img src={img} alt={`Photo ${idx + 1}`} loading="lazy" />
                                            {idx === 8 && d.allImages.length > 9 && (
                                                <span className="cv-mosaic-more">
                                                    +{d.allImages.length - 9}
                                                </span>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>

                    {/* ---------------- Sidebar ---------------- */}
                    <aside className="cv-sidebar">
                        <div className="cv-booking-card">
                            <span className="cv-label">YOUR PACKAGE</span>
                            <h3>{pkg.title || "Custom Tour"}</h3>
                            <p className="cv-booking-code">{pkg.packageCode}</p>

                            <div className="cv-booking-detail">
                                <i className="bi bi-calendar-range" />
                                <div>
                                    <span>Duration</span>
                                    <strong>
                                        {d.durationDays} Days / {d.nights} Nights
                                    </strong>
                                </div>
                            </div>
                            <div className="cv-booking-detail">
                                <i className="bi bi-people" />
                                <div>
                                    <span>Travellers</span>
                                    <strong>{travellers || "-"} Guests</strong>
                                </div>
                            </div>
                            <div className="cv-booking-detail">
                                <i className="bi bi-calendar-event" />
                                <div>
                                    <span>Travel Dates</span>
                                    <strong>
                                        {formatDate(pkg.startDate)} – {formatDate(pkg.endDate)}
                                    </strong>
                                </div>
                            </div>

                            <div className="cv-divider" />

                            <div className="cv-breakdown">
                                {d.travelTotal > 0 && (
                                    <div>
                                        <span>
                                            <i className="bi bi-airplane" /> Travel
                                        </span>
                                        <strong>{money(d.travelTotal, currency)}</strong>
                                    </div>
                                )}
                                {d.stayTotal > 0 && (
                                    <div>
                                        <span>
                                            <i className="bi bi-building" /> Accommodation
                                        </span>
                                        <strong>{money(d.stayTotal, currency)}</strong>
                                    </div>
                                )}
                                {d.activityTotal > 0 && (
                                    <div>
                                        <span>
                                            <i className="bi bi-stars" /> Activities
                                        </span>
                                        <strong>{money(d.activityTotal, currency)}</strong>
                                    </div>
                                )}
                            </div>

                            <div className="cv-total">
                                <span>Total Package Price</span>
                                <strong>{money(pkg.totalPrice, currency)}</strong>
                            </div>

                            <button type="button" className="cv-print-btn" onClick={() => window.print()}>
                                <i className="bi bi-download" /> Save / Print Itinerary
                            </button>

                            <div className="cv-trust">
                                <i className="bi bi-shield-check" />
                                <span>Personalised travel assistance</span>
                            </div>
                        </div>
                    </aside>
                </div>
            </main>

            {/* Sticky bottom bar */}
            <div className="cv-sticky">
                <div>
                    <span>Total Package Price</span>
                    <strong>{money(pkg.totalPrice, currency)}</strong>
                </div>
                <button type="button" onClick={() => window.print()}>
                    <i className="bi bi-download" /> Save Itinerary
                </button>
            </div>

            {/* Lightbox */}
            {lightbox && (
                <div className="cv-lightbox" onClick={() => setLightbox(null)}>
                    <button
                        type="button"
                        className="cv-lightbox-close"
                        aria-label="Close"
                        onClick={() => setLightbox(null)}
                    >
                        <i className="bi bi-x-lg" />
                    </button>

                    {lightbox.images.length > 1 && (
                        <button
                            type="button"
                            className="cv-lightbox-nav cv-lightbox-prev"
                            aria-label="Previous"
                            onClick={(e) => {
                                e.stopPropagation();
                                setLightbox({
                                    ...lightbox,
                                    index: (lightbox.index - 1 + lightbox.images.length) % lightbox.images.length,
                                });
                            }}
                        >
                            <i className="bi bi-chevron-left" />
                        </button>
                    )}

                    <img
                        src={lightbox.images[lightbox.index]}
                        alt=""
                        onClick={(e) => e.stopPropagation()}
                    />

                    {lightbox.images.length > 1 && (
                        <button
                            type="button"
                            className="cv-lightbox-nav cv-lightbox-next"
                            aria-label="Next"
                            onClick={(e) => {
                                e.stopPropagation();
                                setLightbox({
                                    ...lightbox,
                                    index: (lightbox.index + 1) % lightbox.images.length,
                                });
                            }}
                        >
                            <i className="bi bi-chevron-right" />
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

export default function CustomView() {
    return (
        <Suspense fallback={null}>
            <CustomViewContent />
        </Suspense>
    );
}