import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Берёт заголовок H1 из текста статьи (то, что видит читатель) и подставляет его
// как title: карточки, «Похожие статьи», <title> и поиск показывают полный заголовок,
// а не «поисковый запрос» из имени файла/темы. Если H1 нет — остаётся прежний title.
function cleanHeading(s: string) {
	return s
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/[*_`]+/g, '')
		.replace(/\s+/g, ' ')
		.trim();
}

// Обёртка над glob: подставляет H1 как title и не кладёт в хранилище сырой markdown (body),
// оставляя только готовый HTML. Файл хранилища становится почти вдвое меньше.
// (Node не читает файл хранилища > ~512 МБ — ERR_STRING_TOO_LONG, и Astro считает коллекцию пустой.)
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
							return (entry: any) => {
								const m = typeof entry.body === 'string' ? entry.body.match(/^#[ \t]+(.+?)[ \t]*#*[ \t]*$/m) : null;
								const h1 = m ? cleanHeading(m[1]) : '';
								const data = h1.length >= 10 ? { ...entry.data, title: h1 } : entry.data;
								return target.set({ ...entry, data, body: undefined });
							};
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
