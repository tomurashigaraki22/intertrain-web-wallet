/** Fully client-side site: exported as static files and served by nginx. */
export default {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};
