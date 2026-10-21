import { Field, InputType } from "@nestjs/graphql";
import { MemberStatus, MemberType, ExpertSpecialty } from "../../enums/member.enum";
import { IsEnum, IsNotEmpty, IsOptional, Length, ValidateIf } from 'class-validator'
import { ObjectId } from "mongoose";
import { IsMemberPhone } from '../../validators/member-phone.validator';

@InputType()
export class MemberUpdate {
    @IsNotEmpty()
    @Field(() => String)
    _id?: ObjectId;

    @IsOptional()
    @Field(() => MemberType, { nullable: true })
    memberType?: MemberType;

    @IsOptional()
    @Field(() => MemberStatus, { nullable: true })
    memberStatus?: MemberStatus;

    @ValidateIf((_object, value) => value !== undefined)
    @IsMemberPhone()
    @Field(() => String, { nullable: true })
    memberPhone?: string;

    @IsOptional()
    @Length(3, 12)
    @Field(() => String, { nullable: true })
    memberNick?: string;

    @ValidateIf((_object, value) => value !== undefined)
    @Length(5, 12)
    @Field(() => String, { nullable: true })
    memberPassword?: string;

    @IsOptional()
    @Length(3, 100)
    @Field(() => String, { nullable: true })
    memberFullName?: string;

    @IsOptional()
    @Field(() => String, { nullable: true })
    memberImage?: string;

    @IsOptional()
    @Field(() => String, { nullable: true })
    memberAddress?: string;

    @IsOptional()
    @Field(() => String, { nullable: true })
    memberDesc?: string;

    @IsOptional()
    @IsEnum(ExpertSpecialty)
    @Field(() => ExpertSpecialty, { nullable: true })
    expertSpecialty?: ExpertSpecialty | null;

    deletedAt?: Date;

}
