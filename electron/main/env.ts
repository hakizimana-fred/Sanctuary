/** Dev mode is explicit (SANCTUARY_DEV=1): `electron .` on a built tree must use the static export, like production. */
export const isDev = process.env.SANCTUARY_DEV === "1";
