"use client";
import { useSyncExternalStore } from "react";

const never = () => () => {};

/**
 * False on the server and during the first render, then true. Dates wait for it, because
 * the server doesn't know the reader's time zone or how they write the time.
 */
export const useMounted = () => useSyncExternalStore(never, () => true, () => false);
