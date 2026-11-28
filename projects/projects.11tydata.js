// Directory data for everything under projects/.
// Each projects/<slug>/index.html is rendered with the project layout and
// gets its metadata from the matching entry in _data/projects.js.
// (projects/index.njk, the listing, overrides `layout` in its front matter.)
export default {
  layout: "layouts/project.njk",
  section: "projects",
  eleventyComputed: {
    // For projects/<slug>/index.html, page.fileSlug is "<slug>".
    project: (data) => data.projects.find((p) => p.slug === data.page.fileSlug),
  },
};
