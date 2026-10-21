import { escapeRegExp } from '../../libs/config';
import { BadRequestException, Injectable, NotFoundException, UnauthorizedException, ForbiddenException, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, ObjectId } from 'mongoose';
import { Member, Members } from '../../libs/dto/member/member';
import { ExpertsInquiry, LoginInput, MemberInput, MembersInquiry } from '../../libs/dto/member/member.input';
import { MemberStatus, MemberType, ExpertSpecialty, publicSignupMemberTypes } from '../../libs/enums/member.enum';
import { Direction, Message } from '../../libs/enums/common.enum';
import { AuthService } from '../auth/auth.service';
import { MemberUpdate } from '../../libs/dto/member/member.update';
import { StatisticModifier, T } from '../../libs/types/common';
import { ViewService } from '../view/view.service'
import { ViewGroup } from '../../libs/enums/view.enum';
import { LikeInput } from '../../libs/dto/like/like.input';
import { LikeGroup } from '../../libs/enums/like.enum';
import { LikeService } from '../like/like.service';
import { ViewInput } from '../../libs/dto/view/view.input';
import { Follower, Following, MeFollowed } from '../../libs/dto/follow/follow';
import { lookupAuthMemberLiked } from '../../libs/config';
import { signupCountryFromPhone } from '../../libs/member-country';
import { isValidMemberPhone, MEMBER_PHONE_ERROR } from '../../libs/member-phone';
import { length as hasValidLength } from 'class-validator';

@Injectable()
export class MemberService {
    constructor(
        @InjectModel('Member') private readonly memberModel: Model<Member>,
        @InjectModel('Follow') private readonly followModel: Model<Follower | Following>,
        private authService: AuthService,
        private viewService: ViewService,
        private likeService: LikeService,
    ) { }

    public async signup(input: MemberInput): Promise<Member> {
        const memberType = input.memberType ?? MemberType.USER;
        if (!publicSignupMemberTypes.includes(memberType)) {
            throw new BadRequestException('This account type is not allowed for signup.');
        }
        if (!isValidMemberPhone(input.memberPhone)) throw new BadRequestException(MEMBER_PHONE_ERROR);
        const memberPassword = await this.authService.hashPassword(input.memberPassword);
        try {
            // Derive on the server once; ignore any client-supplied country.
            const result = await this.memberModel.create({
                memberNick: input.memberNick,
                memberPassword,
                memberPhone: input.memberPhone,
                memberAuthType: input.memberAuthType,
                memberType,
                memberCountry: signupCountryFromPhone(input.memberPhone),
            });
            result.accessToken = await this.authService.createToken(result);
            return result;
        } catch (err) {
            throw new BadRequestException(Message.USED_MEMBER_NICK_OR_PHONE);
        }
    }

    public async login(input: LoginInput): Promise<Member> {
        const { memberNick, memberPassword } = input;
        const response = await this.memberModel
            .findOne({ memberNick: memberNick })
            .select('+memberPassword')
            .exec();
        if (!response || response.memberStatus === MemberStatus.DELETE) {
            throw new UnauthorizedException(Message.NO_MEMBER_NICK);
        } else if (response.memberStatus === MemberStatus.BLOCK) {
            throw new ForbiddenException(Message.BLOCKED_USER);
        }
        const isMatch = await this.authService.comparePasswords(input.memberPassword, response.memberPassword);
        if (!isMatch) throw new UnauthorizedException(Message.WRONG_PASSWORD);
        response.accessToken = await this.authService.createToken(response);
        return response;
    }


    public async updateMember(memberId: ObjectId, input: MemberUpdate): Promise<Member> {
        const result = await this.memberModel
            .findOneAndUpdate(
                {
                    _id: memberId,
                    memberStatus: MemberStatus.ACTIVE,
                    ...this.specialtyFilter(input),
                },
                { $set: await this.buildMemberUpdate(input) },
                { new: true },
            )
            .exec();
        if (!result) throw new NotFoundException(Message.UPDATE_FAILED);

        result.accessToken = await this.authService.createToken(result);
        return result;
    }


    public async getMember(memberId: ObjectId | null, targetId: ObjectId): Promise<Member> {
        const search: T = {
            _id: targetId,
            memberStatus: {
                $in: [MemberStatus.ACTIVE, MemberStatus.BLOCK],
            },
        };
        const targetMember: Member | null = await this.memberModel
            .findOne(search)
            .lean()
            .exec();
        if (!targetMember) throw new NotFoundException(Message.NO_DATA_FOUND);

        if (memberId) {
            const viewInput: ViewInput = {
                memberId: memberId,
                viewRefId: targetId,
                viewGroup: ViewGroup.MEMBER,
            };
            const newView = await this.viewService.recordView(viewInput);
            if (newView) {
                await this.memberModel
                    .findOneAndUpdate(search, { $inc: { memberViews: 1 } }, { new: true })
                    .exec();
                targetMember.memberViews++;
            }

            const likeInput = {
                memberId: memberId,
                likeRefId: targetId,
                likeGroup: LikeGroup.MEMBER,
            };
            targetMember.meLiked = await this.likeService.checkLikeExistence(likeInput);
            targetMember.meFollowed = await this.checkSubscription(memberId, targetId);
        }
        return targetMember;
    }

    private async checkSubscription(
        followerId: ObjectId,
        followingId: ObjectId,
    ): Promise<MeFollowed[]> {
        const result = await this.followModel
            .findOne({ followingId: followingId, followerId: followerId })
            .exec();
        return result
            ? [{ followerId: followerId, followingId: followingId, myFollowing: true }]
            : [];
    }
    public async getExperts(memberId: ObjectId, input: ExpertsInquiry): Promise<Members> {
        const { text } = input.search;
        const match: T = { memberType: MemberType.EXPERT, memberStatus: MemberStatus.ACTIVE };
        const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

        if (text) match.memberNick = { $regex: new RegExp(escapeRegExp(text), 'i') };

        const result = await this.memberModel
            .aggregate([
                { $match: match },
                { $sort: sort },
                {
                    $facet: {
                        list: [
                            { $skip: (input.page - 1) * input.limit },
                            { $limit: input.limit },
                            lookupAuthMemberLiked(memberId),
                        ],
                        metaCounter: [{ $count: 'total' }],
                    },
                },
            ])
            .exec();
        return result[0] ?? { list: [], metaCounter: [] };
    }


    public async likeTargetMember(memberId: ObjectId, likeRefId: ObjectId): Promise<Member> {
        const target: Member | null = await this.memberModel.findOne({ _id: likeRefId, memberStatus: MemberStatus.ACTIVE }).exec();
        if (!target) throw new NotFoundException(Message.NO_DATA_FOUND);

        const input: LikeInput = {
            memberId: memberId,
            likeRefId: likeRefId,
            likeGroup: LikeGroup.MEMBER,
        };

        // LIKE TOGGLE via Like modules
        const modifier: number = await this.likeService.toggleLike(input);
        const result = await this.memberStatsEditor({ _id: likeRefId, targetKey: 'memberLikes', modifier: modifier });

        if (!result) throw new InternalServerErrorException(Message.SOMETHING_WENT_WRONG);
        return result;
    }

    public async getAllMembersByAdmin(input: MembersInquiry): Promise<Members> {
        const { memberStatus, memberType, text } = input.search;
        const match: T = {};
        const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

        if (memberStatus) match.memberStatus = memberStatus;
        if (memberType) match.memberType = memberType;
        if (text) match.memberNick = { $regex: new RegExp(escapeRegExp(text), 'i') };

        const result = await this.memberModel
            .aggregate([
                { $match: match },
                { $sort: sort },
                {
                    $facet: {
                        list: [{ $skip: (input.page - 1) * input.limit }, { $limit: input.limit }],
                        metaCounter: [{ $count: 'total' }],
                    },
                },
            ])
            .exec();
        return result[0] ?? { list: [], metaCounter: [] };
    }

    public async updateMemberByAdmin(input: MemberUpdate): Promise<Member> {
        const result = await this.memberModel.findOneAndUpdate({ _id: input._id, ...this.specialtyFilter(input) }, { $set: await this.buildMemberUpdate(input, true) }, { new: true }).exec();
        if (!result) throw new NotFoundException(Message.UPDATE_FAILED);
        return result;
    }

    private specialtyFilter(input: MemberUpdate): T {
        if (input.expertSpecialty === undefined) return {};
        if (input.expertSpecialty !== null && !Object.values(ExpertSpecialty).includes(input.expertSpecialty))
            throw new BadRequestException('Choose a valid expert specialty.');
        // Match the stored role atomically; client-provided memberType cannot grant access.
        return { memberType: MemberType.EXPERT };
    }

    private async buildMemberUpdate(input: MemberUpdate, admin = false): Promise<T> {
        if (input.memberPhone !== undefined && !isValidMemberPhone(input.memberPhone))
            throw new BadRequestException(MEMBER_PHONE_ERROR);
        const fields: (keyof MemberUpdate)[] = [
            'memberPhone', 'memberNick', 'memberPassword', 'memberFullName',
            'memberImage', 'memberAddress', 'memberDesc', 'expertSpecialty',
        ];
        if (admin) fields.push('memberType', 'memberStatus');
        const update: T = {};
        for (const field of fields) {
            if (!Object.prototype.hasOwnProperty.call(input, field) || input[field] === undefined) continue;
            if (field === 'memberPassword') {
                const password = input.memberPassword;
                if (typeof password !== 'string' || !hasValidLength(password, 5, 12))
                    throw new BadRequestException('Password must be between 5 and 12 characters.');
                update.memberPassword = await this.authService.hashPassword(password);
            } else {
                update[field] = input[field];
            }
        }
        return update;
    }

    public async memberStatsEditor(input: StatisticModifier): Promise<Member | null> {
        console.log('executed');
        const { _id, targetKey, modifier } = input;
        return await this.memberModel
            .findOneAndUpdate(
                { _id: _id },
                {
                    $inc: { [targetKey]: modifier },
                },
                { new: true },
            )
            .exec();
    }
}
