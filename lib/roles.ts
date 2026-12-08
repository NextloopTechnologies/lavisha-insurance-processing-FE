import Cookies from "js-cookie";
import { useEffect, useState } from "react";

/**
 * Roles from the `user_role` cookie the login flow sets.
 *
 * These helpers are for deciding what to render, nothing more. Every rule they
 * stand in for is enforced again by the API's permission guard, which is what
 * actually keeps a hospital user out of Larisha's data -- a cookie can be
 * edited, a guard cannot.
 */
export const currentRoles = (): string[] =>
  Cookies.get("user_role")?.split(",").filter(Boolean) ?? [];

/** Larisha's own staff: the admin roles. */
export const isLarishaUser = (roles: string[] = currentRoles()): boolean =>
  roles.includes("ADMIN") || roles.includes("SUPER_ADMIN");

export const isHospitalUser = (roles: string[] = currentRoles()): boolean =>
  roles.includes("HOSPITAL") || roles.includes("HOSPITAL_MANAGER");

/**
 * The roles, read after the first render. Use this instead of `currentRoles()`
 * for anything a page renders: the server has no cookies, so reading them during
 * render makes the server and browser HTML differ (a hydration error).
 */
export const useRoles = (): string[] => {
  const [roles, setRoles] = useState<string[]>([]);
  useEffect(() => setRoles(currentRoles()), []);
  return roles;
};
