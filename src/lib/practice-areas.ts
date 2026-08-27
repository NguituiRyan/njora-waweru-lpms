export type Area = {
  slug: string;
  name: string;
  icon: string;
  summary: string;
  description: string;
  bullets: string[];
};

/** Mirrors lf_practice_areas — kept in code so the marketing pages render
 *  statically without a database round-trip. */
export const AREAS: Area[] = [
  {
    slug: "conveyancing",
    name: "Conveyancing",
    icon: "FileSignature",
    summary: "Sale, purchase, transfer and charging of land — from offer letter to registered title.",
    description:
      "We act for buyers, sellers, developers and lenders on the full conveyancing cycle. Our team handles official searches at the relevant land registry, drafting and negotiation of sale agreements, computation and payment of stamp duty, obtention of land rates and land rent clearance certificates, consent to transfer, and lodgement for registration — keeping you informed at every stage.",
    bullets: [
      "Sale and purchase agreements for freehold and leasehold property",
      "Official searches, land rates and land rent clearance certificates",
      "Stamp duty assessment, valuation liaison and payment",
      "Consents to transfer from the Land Control Board and lessors",
      "Transfers, charges, discharges and registration at the lands registry",
      "Off-plan and sectional properties title reviews",
    ],
  },
  {
    slug: "real-estate-property-management",
    name: "Real Estate & Property Management",
    icon: "Building2",
    summary: "Leases, tenancy disputes, developments and long-term property portfolio advice.",
    description:
      "Beyond the transaction, we advise landlords, tenants and property managers on the day-to-day life of a property. We prepare and register leases and tenancy agreements, advise on service charge structures, act in landlord and tenant disputes before the Business Premises Rent Tribunal and the Environment and Land Court, and guide developers through joint ventures and project documentation.",
    bullets: [
      "Commercial and residential lease drafting, review and registration",
      "Landlord and tenant disputes and Rent Tribunal representation",
      "Service charge, sinking fund and management company structures",
      "Joint venture and development agreements",
      "Environment and Land Court litigation",
      "Property due diligence for institutional investors",
    ],
  },
  {
    slug: "banking-finance",
    name: "Banking & Finance",
    icon: "Landmark",
    summary: "Security documentation, facility perfection and recovery for lenders and borrowers.",
    description:
      "We act for banks, microfinance institutions, SACCOs and corporate borrowers. Our work covers the preparation and perfection of security documentation, legal due diligence on borrowers and assets, discharge of securities on repayment, and enforcement — including statutory notices and realisation of security where facilities fall into default.",
    bullets: [
      "Charges, debentures, guarantees and letters of set-off",
      "Perfection, registration and stamping of security instruments",
      "Legal opinions and due diligence reports for credit committees",
      "Discharges, reconveyances and release of securities",
      "Statutory notices under the Land Act and enforcement of security",
      "Debt recovery and negotiated settlement of facilities",
    ],
  },
  {
    slug: "litigation-dispute-resolution",
    name: "Litigation & Dispute Resolution",
    icon: "Gavel",
    summary: "Advocacy before the Kenyan courts and tribunals, plus arbitration and mediation.",
    description:
      "Our advocates appear regularly before the Magistrates' Courts, the High Court and the Court of Appeal, as well as specialised tribunals. We approach every dispute with a clear strategy — often resolving matters through negotiation or court-annexed mediation before trial where that serves the client's commercial interests, and litigating firmly where it does not.",
    bullets: [
      "Commercial and contractual disputes",
      "Civil claims, defamation and negligence",
      "Judicial review and constitutional petitions",
      "Employment and labour relations disputes",
      "Arbitration and court-annexed mediation",
      "Enforcement of judgments and decrees",
    ],
  },
  {
    slug: "family-matrimonial",
    name: "Family & Matrimonial",
    icon: "HeartHandshake",
    summary: "Divorce, matrimonial property, children's matters, succession and wills — handled discreetly.",
    description:
      "Family matters demand discretion and patience. We advise on divorce and judicial separation, division of matrimonial property, custody and maintenance of children, adoption, and the drafting of wills and administration of estates. Where possible we pursue settlement to spare families the cost and strain of a contested hearing.",
    bullets: [
      "Divorce, judicial separation and annulment",
      "Matrimonial property division and prenuptial agreements",
      "Custody, access and child maintenance",
      "Wills, trusts and estate planning",
      "Grants of probate and letters of administration",
      "Contested succession causes",
    ],
  },
  {
    slug: "procurement-law",
    name: "Procurement Law",
    icon: "ClipboardCheck",
    summary: "Tender advisory, bid challenges and review board representation for public procurement.",
    description:
      "Public procurement in Kenya is tightly regulated by the Public Procurement and Asset Disposal Act. We advise both procuring entities and bidders on compliance, prepare and review tender documentation, and represent clients in requests for review before the Public Procurement Administrative Review Board and on appeal to the High Court.",
    bullets: [
      "Tender document preparation and bid review",
      "Compliance advisory under the PPAD Act and regulations",
      "Requests for review before the Review Board",
      "Debarment proceedings and appeals",
      "Contract award challenges and judicial review",
      "Framework agreements and supplier contracting",
    ],
  },
  {
    slug: "tax-law",
    name: "Tax Law",
    icon: "Percent",
    summary: "KRA disputes, objections, tax appeals and transaction structuring advice.",
    description:
      "We assist businesses and individuals in their dealings with the Kenya Revenue Authority — from responding to audits and assessments, through notices of objection, to appeals before the Tax Appeals Tribunal and the High Court. We also advise on the tax consequences of transactions before they are signed, where the savings are greatest.",
    bullets: [
      "Responses to KRA audits, assessments and demand notices",
      "Notices of objection and appeals to the Tax Appeals Tribunal",
      "Tax health checks and voluntary disclosure",
      "Stamp duty, capital gains tax and VAT advisory",
      "Transaction structuring and tax opinions",
      "Negotiated settlements and payment plans with the KRA",
    ],
  },
];

export const areaBySlug = (slug: string) => AREAS.find((a) => a.slug === slug);
