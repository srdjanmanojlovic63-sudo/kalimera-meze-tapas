/** Proven kör källkoden direkt. Paketet med färdiga 3D-modeller sätts ihop först vid bygget, så här är det tomt. */
export default { plugins: [{ name: 'modeller', resolveId: (id: string) => (id === 'models:pack' ? '\0modeller' : null), load: (id: string) => (id === '\0modeller' ? 'export default new Uint8Array(0)' : null) }], test: { include: ['test/**/*.test.ts'] } };
