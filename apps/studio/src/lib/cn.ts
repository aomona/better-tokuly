import { type ClassValue, clsx } from "clsx";

/** Joins class names; falsy parts drop out. */
export const cn = (...parts: ClassValue[]) => clsx(parts);
