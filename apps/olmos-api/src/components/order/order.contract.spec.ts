jest.mock('uuid', () => ({ v4: jest.fn() }));
import { Test } from '@nestjs/testing';
import { GraphQLSchemaBuilderModule, GraphQLSchemaFactory } from '@nestjs/graphql';
import { parse, validate } from 'graphql';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { ProductResolver } from '../product/product.resolver';
import { OrderResolver } from './order.resolver';

it('validates the actual storefront cart and order operations against the code-first API schema without a database', async () => {
	const testing = await Test.createTestingModule({ imports: [GraphQLSchemaBuilderModule] }).compile();
	try {
		const schema = await testing.get(GraphQLSchemaFactory).create([ProductResolver, OrderResolver]);
		const frontend = resolve(__dirname, '../../../../../../olmos-next/apollo/user/commerce.ts');
		// Backend-only CI uses the committed contract fixture; local integration reads the real frontend.
		const source = readFileSync(
			existsSync(frontend) ? frontend : resolve(__dirname, 'commerce.contract.fixture.txt'),
			'utf8',
		);
		const documents = [...source.matchAll(/gql`([\s\S]*?)`/g)].map((match) => match[1]);
		const fragment = documents.find((document) => document.includes('fragment ShopOrderFields'))!;
		expect(documents.length).toBe(5);
		for (const document of documents.filter((document) => document !== fragment)) {
			const operation = parse(document.replace('${ORDER_FIELDS}', fragment));
			expect(validate(schema, operation)).toEqual([]);
		}
		expect(schema.getType('ShopOrder')).toBeDefined();
		expect(schema.getType('CreateDemoOrderInput')).toBeDefined();
	} finally {
		await testing.close();
	}
});
