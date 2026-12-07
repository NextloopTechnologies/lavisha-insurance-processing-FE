import Cookies from "js-cookie";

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
