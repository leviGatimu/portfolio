export interface Testimonial {
  id: string;
  name: string;
  designation: string;
  quote: string;
  image: string;
  /**
   * Set to true only once this person has read the quote and said yes.
   * Unapproved quotes are drafts: they show in local development and never
   * appear on the live site.
   */
  approved: boolean;
}

export const testimonials: Testimonial[] = [
  {
    id: "ibrahim",
    name: "Ibrahim Ngugi Gatimu",
    designation: "Client · Zibrah Code, SoW!SE Africa",
    quote:
      "From the moment I trusted Levi with my first website he proved himself exemplary. I couldn't resist giving him two more jobs. Levi is creative, diligent, timely and reliable in delivering high quality, professional results and benefits.",
    image: "/people/ibrahim.jpg",
    approved: true,
  },
  {
    id: "kenny",
    name: "Kenny Kelvin",
    designation: "Fellow developer",
    quote:
      "Levi is the developer who keeps going until something actually works. He learns fast, shares what he finds, and always cares about the details users notice.",
    image: "/people/kenny-portrait.jpg",
    approved: true,
  },
  {
    id: "eric",
    name: "Eric Tuyishimire",
    designation: "Instructor",
    quote:
      "Levi is the kind of developer who doesn't stop at the assignment. Give him a problem and he comes back with something that works, along with a clear explanation of how he got there.",
    image: "/people/eric.jpg",
    approved: true,
  },
  {
    id: "alpha",
    name: "Alpha Mugisha",
    designation: "Collaborator on Tembera Rwanda and RwaSport",
    quote:
      "I've had the opportunity to work with Levi on projects like Tembera Rwanda and RwaSport, and I can confidently say he's a hardworking, dedicated, and passionate developer. He's always willing to learn, take on challenges, and turn ideas into something meaningful. Working alongside him has shown me his commitment to delivering quality work, his problem-solving mindset, and his ability to collaborate effectively. He's definitely someone I'd be happy to work with on future projects.",
    image: "/people/alpha.jpg",
    approved: true,
  },
  {
    id: "kheilla",
    name: "Kheilla Gwiza",
    designation: "",
    quote:
      "Levi is one of the best developers I know. He is creative, innovative, and open-minded. He is never afraid to take risks for what he believes in and what he wants to create. He is a true change-maker in the tech industry. Trust me, he is someone to watch!",
    image: "/people/kheilla-portrait.jpg",
    approved: true,
  },
  {
    id: "deborah",
    name: "Deborah",
    designation: "",
    quote:
      "Levi is a hardworking, dedicated, and detail-oriented individual with excellent problem solving and teamwork skills he is determined to find solutions to challenges and ensures every task is completed with precision As a team member, he is inclusive and collaborative making sure everyone has a role to play and feels involved. His commitment to excellence, ability to work well with others, and passion for solving problems make him a valuable asset to any development team",
    image: "/people/deborah.jpg",
    approved: true,
  },
  {
    id: "malvyn",
    name: "Malvyn",
    designation: "Fellow developer",
    quote:
      "Building alongside Levi pushes you to level up. He moves fast without cutting corners, writes code other people can actually pick up, and he's always the first to help when someone on the team is stuck. Whatever he ships, you can tell he cared about it.",
    image: "/people/malvyn-portrait.jpg",
    approved: true,
  },
];
