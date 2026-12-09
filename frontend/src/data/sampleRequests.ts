export interface SampleRequest {
  id: string;
  label: string;
  text: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: "clothing-store",
    label: "Clothing Business Website",
    text: "I need a modern website for my clothing business with product pages and online ordering.",
  },
  {
    id: "vague-quick",
    label: "Very Vague Request",
    text: "Build a website quickly.",
  },
  {
    id: "portfolio-deadline",
    label: "Portfolio With Deadline",
    text: "Create a portfolio website with Home, About, Projects and Contact pages. Deliver it by 20 December.",
  },
  {
    id: "undecided-payments",
    label: "Undecided Payment Store",
    text: "I need an online store with payment functionality, but I haven't decided which payment methods to use.",
  },
];

export const HOME_EXAMPLE = {
  request:
    "I need a modern website for my clothing business with product pages and online ordering.",
  confirmed: [
    {
      requirement: "Website for a clothing business",
      evidence: "website for my clothing business",
    },
    {
      requirement: "Product pages included",
      evidence: "product pages",
    },
    {
      requirement: "Online ordering capability",
      evidence: "online ordering",
    },
  ],
  clarify: [
    {
      item: 'What "modern" style or brand look is expected',
      evidence: "modern website",
    },
    {
      item: "Product catalog size, variants (size/color), and ordering flow",
      evidence: "product pages and online ordering",
    },
  ],
  missing: [
    "Target launch date or timeline",
    "Project budget range",
    "Accepted payment methods and shipping rules",
  ],
};
