import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product } from '../../olmos-api/src/libs/dto/product/product';
import { Member } from '../../olmos-api/src/libs/dto/member/member';
import { ProductStatus } from '../../olmos-api/src/libs/enums/product.enum';
import { MemberStatus, MemberType } from '../../olmos-api/src/libs/enums/member.enum';

@Injectable()
export class BatchService {
  constructor(
    @InjectModel('Product') private readonly productModel: Model<Product>,
    @InjectModel('Member') private readonly memberModel: Model<Member>,
  ) { }

  public async batchRollback(): Promise<void> {
    await this.productModel
      .updateMany(
        {
          productStatus: ProductStatus.ACTIVE,
        },
        { productRank: 0 },
      )
      .exec();

    await this.memberModel
      .updateMany(
        {
          memberStatus: MemberStatus.ACTIVE,
          memberType: MemberType.EXPERT,
        },
        { memberRank: 0 },
      )
      .exec();
  }

  public async batchTopProducts(): Promise<void> {
    const products: Product[] = await this.productModel
      .find({
        productStatus: ProductStatus.ACTIVE,
        productRank: 0,
      })
      .exec();

    const promisedList = products.map(async (ele: Product) => {
      const { _id, productLikes, productViews } = ele;
      const rank = productLikes * 2 + productViews * 1;
      return await this.productModel.findByIdAndUpdate(_id, { productRank: rank });
    });
    await Promise.all(promisedList);
  }

  public async batchTopExperts(): Promise<void> {
    const experts: Member[] = await this.memberModel
      .find({
        memberType: MemberType.EXPERT,
        memberStatus: MemberStatus.ACTIVE,
        memberRank: 0,
      })
      .exec();

    const promisedList = experts.map(async (ele: Member) => {
      const { _id, memberProducts, memberLikes, memberArticles, memberViews } = ele;
      const rank =
        memberProducts * 5 + memberArticles * 3 + memberLikes * 2 + memberViews * 1;
      return await this.memberModel.findByIdAndUpdate(_id, { memberRank: rank });
    });
    await Promise.all(promisedList);
  }

  public getHello(): string {
    return 'Welcome to Olmos BATCH Server!';
  }
}