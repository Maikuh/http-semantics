// Prints the `CHANGELOG.md` entry of a version, e.g. `bun scripts/release-notes.ts v0.5.0`.
const version = process.argv[2]?.replace(/^v/, '')
const changelog = await Bun.file(new URL('../CHANGELOG.md', import.meta.url)).text()

const entry = changelog.split(/^## /m).find((section) => section.split(/\s/, 1)[0] === version)
const notes = entry?.slice(entry.indexOf('\n')).trim()
if (!version || !notes) {
	console.error(`CHANGELOG.md has no entry for version "${version ?? ''}"`)
	process.exit(1)
}

// GitHub renders the line breaks of wrapped list items in release notes
console.log(notes.replaceAll(/\n +(?!- )(?=\S)/g, ' '))
