import { parsePhoneNumberFromString } from 'libphonenumber-js/max';

// A phone-number region, not citizenship or current location. Ambiguous numbers stay unknown.
export function signupCountryFromPhone(value: string): string | null {
    if (typeof value !== 'string' || !/^[+\d\s().-]+$/.test(value.trim())) return null;
    const phone = parsePhoneNumberFromString(value.trim(), { defaultCountry: 'KR', extract: false });
    return phone && !phone.ext && phone.isValid() ? phone.country ?? null : null;
}
