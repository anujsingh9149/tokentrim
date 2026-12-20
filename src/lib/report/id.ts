import { customAlphabet } from "nanoid";

// 12 chars from 56 symbols = about 70 bits: not guessable, and still short in a URL.
const make = customAlphabet("23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ", 12);
export const newReportId = (): string => make();
