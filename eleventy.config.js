import path from "node:path";
import Image, { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import site from "./_data/site.js";

// Rendered width of the content column: 76ch of JetBrains Mono at 15px.
const CONTENT_SIZES = "(min-width: 760px) 684px, calc(100vw - 2rem)";

const escapeAttr = (value) =>
  String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

export default function (eleventyConfig) {
  // ---- files copied as-is ----
  eleventyConfig.addPassthroughCopy("assets/css");
  eleventyConfig.addPassthroughCopy("assets/js");
  eleventyConfig.addPassthroughCopy("assets/fonts");
  eleventyConfig.addPassthroughCopy("assets/images/*.svg"); // r/mobile-landing photo fallback
  eleventyConfig.addPassthroughCopy("projects/*/assets/css");
  // r/: URL redirector (shipped untouched) + the business-card landing page,
  // which is built like other pages so its photo gets optimised.
  eleventyConfig.addPassthroughCopy("r/index.html");
  eleventyConfig.addPassthroughCopy("r/redirects.json");
  eleventyConfig.addPassthroughCopy("r/mobile-landing/*.css");

  // ---- not part of the site ----
  eleventyConfig.ignores.add("README.md");
  eleventyConfig.ignores.add("r/index.html");
  eleventyConfig.ignores.add("style-examples-v6/**");

  // ---- images ----
  // Every <img> in the built HTML is resized into AVIF/WebP plus the original
  // format, wrapped in <picture>, and given width/height (no layout shift),
  // loading="lazy" and decoding="async". Per-image overrides go on the tag:
  //   loading="eager" fetchpriority="high"   above-the-fold images
  //   sizes="..."                            images narrower than the column
  //   eleventy:widths="140,280"             custom output widths
  // Output: _site/img/ (content-hashed filenames, cached between builds).
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ["avif", "webp", "auto"],
    widths: [480, 960, 1400],
    htmlOptions: {
      imgAttributes: {
        loading: "lazy",
        decoding: "async",
        sizes: CONTENT_SIZES,
      },
    },
  });

  // {% ogImage "path", "alt" %}: share-preview <meta> tags with a 1200px JPEG.
  // Paths starting with "/" are from the repo root; others are relative to
  // the page's source file.
  eleventyConfig.addShortcode("ogImage", async function (src, alt) {
    const input = src.startsWith("/")
      ? path.join(".", src)
      : path.join(path.dirname(this.page.inputPath), src);
    const metadata = await Image(input, {
      widths: [1200],
      formats: ["jpeg"],
      outputDir: path.join(eleventyConfig.directories.output, "img"),
      urlPath: "/img/",
    });
    const image = metadata.jpeg[0];
    return [
      `<meta property="og:image" content="${escapeAttr(site.url + image.url)}" />`,
      `<meta property="og:image:width" content="${image.width}" />`,
      `<meta property="og:image:height" content="${image.height}" />`,
      `<meta property="og:image:alt" content="${escapeAttr(alt)}" />`,
    ].join("\n    ");
  });

  return {
    // .html files may use Nunjucks (front matter, layouts, loops).
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
    templateFormats: ["html", "njk", "md"],
  };
}
