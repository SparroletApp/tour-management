"use client";

import { useEffect, useRef } from "react";
import userService from "../apiservice/userservice";

export function usePresence() {
    const lastInput = useRef(Date.now());

    useEffect(() => {
        const mark = () => { lastInput.current = Date.now(); };
        const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];

        events.forEach((e) => window.addEventListener(e, mark, { passive: true }));

        const send = () => {
            if (!sessionStorage.getItem("token") && !localStorage.getItem("token")) return;

            const active =
                !document.hidden && Date.now() - lastInput.current < 60000;

            userService.heartbeat(active).catch(() => {});
        };

        send();
        const timer = setInterval(send, 30000);

        return () => {
            clearInterval(timer);
            events.forEach((e) => window.removeEventListener(e, mark));
        };
    }, []);
}