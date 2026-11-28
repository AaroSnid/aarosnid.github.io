// Site-wide values used by the layouts (titles, canonical URLs, metadata).
const site = {
  url: "https://aarosnid.github.io",
  name: "Aaron Snider",
  jobTitle: "Embedded Systems Developer & Hardware Designer",
  description: "Aaron Snider, Embedded Systems Developer and Hardware Designer.",
  email: "aj2snide@uwaterloo.ca",
  github: "https://github.com/AaroSnid",
  linkedin: "https://www.linkedin.com/in/aaronsnider1939",
  university: "University of Waterloo",
  // Default share-preview image for pages without their own (repo-root path).
  image: "/assets/images/profile-picture.jpg",
  imageAlt: "Aaron Snider",
};

// schema.org Person, emitted as JSON-LD on the home page for search engines.
site.personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: site.jobTitle,
  url: site.url + "/",
  email: "mailto:" + site.email,
  affiliation: { "@type": "CollegeOrUniversity", name: site.university },
  sameAs: [site.github, site.linkedin],
};

export default site;
