import { defineConfig, type UserConfig } from 'vitepress'

const repository = 'https://github.com/Maikuh/http-semantics'

const config: UserConfig = defineConfig({
	title: 'http-semantics',
	description: 'HTTP exceptions and status codes based on RFC 9110, RFC 9457 and RFC 6585.',
	base: '/http-semantics/',
	cleanUrls: true,
	// Partials included by other pages
	srcExclude: ['**/_*.md'],
	sitemap: { hostname: 'https://maikuh.github.io/http-semantics/' },
	themeConfig: {
		nav: [
			{ text: 'Guide', link: '/guide/getting-started', activeMatch: '/guide/' },
			{ text: 'Frameworks', link: '/frameworks/', activeMatch: '/frameworks/' },
			{ text: 'Reference', link: '/reference/exceptions', activeMatch: '/reference/' },
			{ text: 'Changelog', link: `${repository}/blob/main/CHANGELOG.md` },
		],
		sidebar: [
			{
				text: 'Guide',
				items: [
					{ text: 'Getting started', link: '/guide/getting-started' },
					{ text: 'Throwing exceptions', link: '/guide/exceptions' },
					{ text: 'Response headers', link: '/guide/response-headers' },
					{ text: 'Creating exceptions dynamically', link: '/guide/dynamic-exceptions' },
					{ text: 'Handling fetch responses', link: '/guide/fetch-responses' },
				],
			},
			{
				text: 'Frameworks',
				items: [
					{ text: 'Overview', link: '/frameworks/' },
					{ text: 'Express', link: '/frameworks/express' },
					{ text: 'Fastify', link: '/frameworks/fastify' },
					{ text: 'Hono', link: '/frameworks/hono' },
					{ text: 'Other frameworks', link: '/frameworks/other' },
				],
			},
			{
				text: 'Reference',
				items: [
					{ text: 'Available exceptions', link: '/reference/exceptions' },
					{ text: 'Enums', link: '/reference/enums' },
					{ text: 'Utilities', link: '/reference/utilities' },
					{ text: 'Types', link: '/reference/types' },
				],
			},
		],
		search: { provider: 'local' },
		socialLinks: [
			{ icon: 'github', link: repository },
			{ icon: 'npm', link: 'https://www.npmjs.com/package/http-semantics' },
		],
		editLink: { pattern: `${repository}/edit/main/docs/:path` },
	},
})

export default config
