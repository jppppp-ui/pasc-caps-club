import "server-only";
import { randomInt } from "node:crypto";
// Alfabeto sin caracteres ambiguos (0/O, 1/I/L)
const ALPHA = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const rand = (n: number) => Array.from({ length: n }, () => ALPHA[randomInt(ALPHA.length)]).join("");
export const newCustomerCode = () => `PCC-${rand(6)}`;
export const newRedemptionCode = () => `RC-${rand(4)}-${rand(4)}`;
export const newTempPassword = () => `${rand(4)}-${rand(4)}`.toLowerCase();
