/** Builds a resized ImageKit URL. Usable on both the server and in the browser. */
export function ikUrl(src: string, w: number) {
  const sep = src.includes("?") ? "&" : "?";
  return `${src}${sep}tr=w-${w},q-80,f-auto`;
}