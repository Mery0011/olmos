import { ValidateBy } from 'class-validator';
import { isValidMemberPhone, MEMBER_PHONE_ERROR } from '../member-phone';

export function IsMemberPhone(): PropertyDecorator {
    return ValidateBy({
        name: 'isMemberPhone',
        validator: {
            validate: isValidMemberPhone,
            defaultMessage: () => MEMBER_PHONE_ERROR,
        },
    });
}
