export type Status = "ACTIVE" | "DEACTIVE" | "INPROGRESS" | "RENEWED" | "CANCELLED";

export type Banner = {
  id: string;
  title: string;
  description: string;
  image: string;
  link: string;
  lang: string;
  priority: number;
  status: Status;
};

export type FooterInfo = {
  id: string;
  location: string;
  email: string;
  phones: string;
  firstAddress: string | null;
  secondAddress: string | null;
  lang: string;
};

export type ContactUsInfo = {
  id: string;
  projectAddress: string;
  projectLocation: string;
  email: string;
  phones: string[];
  address: string;
  lang: string;
};

export type PhaseTable = {
  title: string;
  keyTitle: string;
  valueTitle: string;
  items: { key: string; value: string }[];
};

export type Phase = {
  id: string;
  title: string;
  text: string;
  image: string | null;
  table: PhaseTable | null;
  priority: number;
  lang: string;
  status: Status;
};

export type MediaItem = {
  id: string;
  title: string;
  description: string;
  image: string;
  lang: string;
  status: Status;
  createdAt?: string;
};

export type ElectronicService = {
  id: string;
  title: string;
  icon: string;
  description: string;
  link: string;
  items: string[];
  priority: number;
  lang: string;
  status: Status;
};

export type Certificate = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  text: string;
  items: string[];
  image: string;
  priority: number;
  lang: string;
  status: Status;
};

export type Honor = {
  id: string;
  title: string;
  text: string;
  items: string[];
  image: string;
  priority: number;
  lang: string;
  status: Status;
};

export type SocialResponsibility = {
  id: string;
  title: string;
  icon: string;
  description: string;
  items: string[];
  priority: number;
  lang: string;
  status: Status;
};

export type EventItem = {
  id: string;
  title: string;
  description: string;
  image: string;
  content: string;
  isTop: boolean | null;
  viewsCount: number | null;
  lang: string;
  status: Status;
  createdAt: string;
  updatedAt: string;
  eventCategoryId: string | null;
};

export type Job = {
  id: string;
  title: string;
  category: string;
  timeType: string;
  location: string;
  description: string;
  content: string;
  priority: number;
  lang: string;
  status: Status;
  createdAt: string;
};

export type AuctionType = "TENDER" | "AUCTION";

export type Auction = {
  id: string;
  type: AuctionType;
  content: string;
  subject: string;
  number: string;
  firstAd: string | null;
  secondAd: string | null;
  firstAdFile: string | null;
  secondAdFile: string | null;
  offerDue: string | null;
  docsSaleEnd: string | null;
  unit: "LEGAL" | "LOGISTICS";
  file: string | null;
  status: Status;
  lang: string;
  createdAt: string;
};

export type EditorBlock = {
  id?: string;
  type: string;
  data: Record<string, unknown>;
};

export type EditorContent = {
  time?: number;
  blocks: EditorBlock[];
  version?: string;
};

export const AUCTION_STATUS_LABELS: Record<string, string> = {
  INPROGRESS: "در حال انجام",
  RENEWED: "تجدید شده",
  CANCELLED: "باطل شده",
};

export const AUCTION_UNIT_LABELS: Record<string, string> = {
  LEGAL: "امور حقوقی و پیمان ها ",
  LOGISTICS: "تدارکات",
};

export const AUCTION_TYPE_LABELS: Record<string, string> = {
  TENDER: "مناقصه",
  AUCTION: "مزایده",
};
