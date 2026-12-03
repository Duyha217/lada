import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Обёртка над glob: не кладёт в хранилище сырой markdown (body),
// оставляет только готовый HTML. Файл хранилища становится почти вдвое меньше.
// Это нужно, потому что Node не может прочитать файл хранилища размером больше ~512 МБ
// (ERR_STRING_TOO_LONG) и Astro молча считает коллекцию пустой.
function slimGlob(options: Parameters<typeof glob>[0]) {
	const loader = glob(options);
	return {
		...loader,
		load: (ctx: any) =>
			loader.load({
				...ctx,
				store: new Proxy(ctx.store, {
					get(target: any, prop: string | symbol) {
						if (prop === 'set') {
							return (entry: any) => target.set({ ...entry, body: undefined });
						}
						const v = target[prop];
						return typeof v === 'function' ? v.bind(target) : v;
					},
				}),
			}),
	};
}

const docs = defineCollection({
	loader: slimGlob({ pattern: '**/*.md', base: './src/content/docs' }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		category: z.string(),
		pubDate: z.date(),
	}),
});

export const collections = { docs };
