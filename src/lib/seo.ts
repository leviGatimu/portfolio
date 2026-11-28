import { site, socials } from "@/data/site";
import { stackGroups } from "@/data/stack";
import { projectWall } from "@/data/wall";

export const SITE_TITLE = "Levi Gatimu | Full-Stack Software Developer in Kigali, Rwanda";
export const SITE_DESCRIPTION =
  "Levi Gatimu is a full-stack software developer in Kigali, Rwanda, building web apps, platforms and dashboards. See his projects, tech stack and GitHub activity.";

/** Public profile photo, also used by the Open Graph image. */
export const PROFILE_IMAGE = "/levi2.png";

const PERSON_ID = `${site.url}/#person`;
const WEBSITE_ID = `${site.url}/#website`;
const WEBPAGE_ID = `${site.url}/#webpage`;

const absolute = (path: string) => new URL(path, site.url).toString();

/** Only real, public profiles: the same links the footer shows. */
export const sameAs = socials.filter((social) => social.url.startsWith("https://")).map((social) => social.url);

/**
 * One @graph so every entity references the same Person by @id. Facts come from
 * the site's own data files; nothing here is shown that the page doesn't say.
 */
export function structuredData() {
  const knowsAbout = stackGroups.flatMap((group) => group.tools.map((tool) => tool.label));

  const projects = projectWall.map((project) => ({
    "@type": "CreativeWork",
    "@id": `${site.url}/#project-${project.id}`,
    name: project.title,
    description: project.description,
    url: project.href,
    image: absolute(project.image),
    // Projects built with others credit Levi as a contributor, not the sole creator.
    [project.artist ? "contributor" : "creator"]: { "@id": PERSON_ID },
  }));

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": PERSON_ID,
        name: site.name,
        alternateName: "Levi",
        jobTitle: site.role,
        description:
          "Full-stack software developer in Kigali, Rwanda, building web applications, platforms and dashboards.",
        url: site.url,
        image: absolute(PROFILE_IMAGE),
        sameAs,
        knowsAbout,
        homeLocation: {
          "@type": "Place",
          name: site.location,
          address: { "@type": "PostalAddress", addressLocality: "Kigali", addressCountry: "RW" },
        },
        worksFor: {
          "@type": "Organization",
          name: "Malhot Technologies",
          url: "https://malhot.vercel.app",
        },
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: site.url,
        name: site.name,
        alternateName: `${site.name} Portfolio`,
        inLanguage: "en",
        publisher: { "@id": PERSON_ID },
      },
      {
        "@type": "ProfilePage",
        "@id": WEBPAGE_ID,
        url: site.url,
        name: SITE_TITLE,
        description: SITE_DESCRIPTION,
        inLanguage: "en",
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: { "@id": PERSON_ID },
        about: { "@id": PERSON_ID },
        primaryImageOfPage: { "@type": "ImageObject", url: absolute(PROFILE_IMAGE) },
        hasPart: projects,
      },
    ],
  };
}
