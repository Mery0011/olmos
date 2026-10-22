import { Field, Float, InputType, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import {
	ArrayMaxSize,
	ArrayMinSize,
	ArrayUnique,
	IsArray,
	IsInt,
	IsMongoId,
	IsString,
	IsUUID,
	Length,
	Max,
	Min,
	ValidateNested,
} from 'class-validator';
import { IsMemberPhone } from '../../validators/member-phone.validator';

@InputType()
export class OrderItemInput {
	@Field(() => String) @IsMongoId() productId: string;
	@Field(() => Int) @IsInt() @Min(1) @Max(10) quantity: number;
}

@InputType()
export class ShippingAddressInput {
	@Field() @IsString() @Length(2, 100) recipient: string;
	@Field() @IsString() @Length(5, 40) @IsMemberPhone() phone: string;
	@Field() @IsString() @Length(2, 80) country: string;
	@Field() @IsString() @Length(2, 100) city: string;
	@Field() @IsString() @Length(5, 240) address: string;
	@Field() @IsString() @Length(2, 20) postalCode: string;
}

@InputType()
export class CreateDemoOrderInput {
	@Field(() => [OrderItemInput])
	@IsArray()
	@ArrayMinSize(1)
	@ArrayMaxSize(50)
	@ArrayUnique((item: OrderItemInput) => item?.productId?.toLowerCase())
	@ValidateNested({ each: true })
	@Type(() => OrderItemInput)
	items: OrderItemInput[];

	@Field(() => ShippingAddressInput)
	@ValidateNested()
	@Type(() => ShippingAddressInput)
	shipping: ShippingAddressInput;

	@Field() @IsUUID('4') requestId: string;
	// The displayed quote must still match the authoritative catalog at confirmation.
	@Field(() => Float)
	@IsInt()
	@Min(1)
	@Max(Number.MAX_SAFE_INTEGER)
	expectedSubtotalMinor: number;
}
