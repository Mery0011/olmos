import { Schema } from "mongoose";
import { MemberAuthType, MemberStatus, MemberType, ExpertSpecialty } from "../libs/enums/member.enum";
import { getCountries } from 'libphonenumber-js/max';

const MemberSchema = new Schema({
    memberType: {
        type: String,
        enum: MemberType,
        default: MemberType.USER
    },
    memberStatus: {
        type: String,
        enum: MemberStatus,
        default: MemberStatus.ACTIVE
    },
    memberAuthType: {
        type: String,
        enum: MemberAuthType,
        default: MemberAuthType.PHONE
    },

    memberPhone: {
        type: String,
        index: { unique: true, sparse: true },
        required: true,
    },

    // Signup phone region is write-once, including when the phone is later changed.
    memberCountry: {
        type: String,
        enum: [...getCountries(), null],
        default: null,
        immutable: true,
    },

    memberNick: {
        type: String,
        index: { unique: true, sparse: true },
        required: true,
    },
    memberPassword: {
        type: String,
        select: false,
        required: true
    },
    memberFullName: {
        type: String,
    },
    memberImage: {
        type: String,
        default: '',
    },
    memberAddress: {
        type: String,
    },
    memberDesc: {
        type: String,
    },
    expertSpecialty: {
        type: String,
        enum: [...Object.values(ExpertSpecialty), null],
        default: null,
    },
    memberProducts: {
        type: Number,
        default: 0,
    },
    memberArticles: {
        type: Number,
        default: 0,
    },
    memberFollowers: {
        type: Number,
        default: 0,
    },
    memberFollowings: {
        type: Number,
        default: 0,
    },
    memberPoints: {
        type: Number,
        default: 0,
    },
    memberLikes: {
        type: Number,
        default: 0,
    },
    memberViews: {
        type: Number,
        default: 0,
    },
    memberComments: {
        type: Number,
        default: 0,
    },
    memberRank: {
        type: Number,
        default: 0,
    },
    memberWarnings: {
        type: Number,
        default: 0,
    },
    memberBlocks: {
        type: Number,
        default: 0,
    },
    deletedAt: {
        type: Date,
    },
},
    { timestamps: true, collection: 'members' },
);
export default MemberSchema;
