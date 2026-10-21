import { parsePhoneNumberFromString } from 'libphonenumber-js/max';

export const MEMBER_PHONE_ERROR = 'Enter a valid phone number, including the country code (e.g. +821012345678).';

// Format validation only. Preserve stored representations and support legacy Korean numbers.
export function parseMemberPhone(value: unknown) {
    if (typeof value !== 'string' || value.length > 40 || !/^[+\d\s().-]+$/.test(value.trim())) return undefined;
    const phone = parsePhoneNumberFromString(value.trim(), { defaultCountry: 'KR', extract: false });
    return phone && !phone.ext && phone.isValid() ? phone : undefined;
}

export function isValidMemberPhone(value: unknown): boolean {
    return Boolean(parseMemberPhone(value));
}
