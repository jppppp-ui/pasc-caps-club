import "server-only";
import { cache } from "react";
import { one } from "./db";
export const getLogoId = cache(async () => {
  const r = await one<{ value: string | null }>("SELECT value FROM settings WHERE key = 'logo_image_id'");
  return (r?.value as string | null) ?? null;
});
