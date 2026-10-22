import { Field, InputType } from '@nestjs/graphql';
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsMongoId } from 'class-validator';

@InputType()
export class CartProductsInput {
	@Field(() => [String])
	@IsArray()
	@ArrayMinSize(1)
	@ArrayMaxSize(50)
	@ArrayUnique()
	@IsMongoId({ each: true })
	productIds: string[];
}
