import { registerEnumType } from "@nestjs/graphql";

export enum MemberType {
    USER = 'USER',
    EXPERT = 'EXPERT',
    ADMIN = 'ADMIN',
}
registerEnumType(MemberType, {
    name: 'MemberType',
});

// Public signup must never grant administrative privileges.
export const publicSignupMemberTypes = [MemberType.USER, MemberType.EXPERT];

export enum MemberStatus {
    ACTIVE = 'ACTIVE',
    BLOCK = 'BLOCK',
    DELETE = 'DELETE',
}
registerEnumType(MemberStatus, {
    name: 'MemberStatus',
});

export enum MemberAuthType {
    PHONE = 'PHONE',
    EMAIL = 'EMAIL',
    TELEGRAM = 'TELEGRAM',
}

registerEnumType(MemberAuthType, {
    name: 'MemberAuthType',
});

export enum ExpertSpecialty {
    BRIDAL = 'BRIDAL',
    EVERYDAY = 'EVERYDAY',
    SPECIAL_OCCASION = 'SPECIAL_OCCASION',
}
registerEnumType(ExpertSpecialty, { name: 'ExpertSpecialty' });
