import { parseMemberPhone } from './member-phone';

// A phone-number region, not citizenship or current location. Ambiguous numbers stay unknown.
export function signupCountryFromPhone(value: string): string | null {
    return parseMemberPhone(value)?.country ?? null;
}
