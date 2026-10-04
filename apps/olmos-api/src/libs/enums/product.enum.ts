import { registerEnumType } from '@nestjs/graphql';

export enum ProductType {
    RING = 'RING',
    EARRINGS = 'EARRINGS',
    NECKLACE = 'NECKLACE',
    BRACELET = 'BRACELET',
}
registerEnumType(ProductType, { name: 'ProductType' });

export enum ProductStatus {
    ACTIVE = 'ACTIVE',
    SOLD = 'SOLD',
    DELETE = 'DELETE',
}
registerEnumType(ProductStatus, { name: 'ProductStatus' });

export enum ProductMaterial {
    YELLOW_GOLD = 'YELLOW_GOLD',
    WHITE_GOLD = 'WHITE_GOLD',
    ROSE_GOLD = 'ROSE_GOLD',
}
registerEnumType(ProductMaterial, { name: 'ProductMaterial' });

export enum ProductKarat {
    K14 = '14K',
    K18 = '18K',
    K22 = '22K',
    K24 = '24K',
}
registerEnumType(ProductKarat, { name: 'ProductKarat' });

export enum ProductGender {
    MALE = 'MALE',
    FEMALE = 'FEMALE',
}
registerEnumType(ProductGender, { name: 'ProductGender' });
