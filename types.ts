
export enum UserRole {
  ADMIN = 'ADMIN',
  ADVERTISER = 'ADVERTISER',
  GUEST = 'GUEST'
}

export enum AdStatus {
  DRAFT = 'DRAFT',
  PENDING = 'PENDING',
  PUBLISHED = 'PUBLISHED',
  SCHEDULED = 'SCHEDULED',
  REJECTED = 'REJECTED'
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  credits: number;
  avatarInitials: string;
  companyName?: string;
  vatNumber?: string;
  siret?: string;
  address?: string;
  status?: 'ACTIVE' | 'BANNED';
  joinedDate?: string;
  totalSpent?: number;
}

export interface Ad {
  id: string;
  title: string;
  body: string;
  department: string;
  sector: string;
  price?: number;
  status: AdStatus;
  clicks: number;
  ctr: number;
  createdAt: string;
  updatedAt: string;
  imageUrl?: string;
  image?: string;
  ctaText?: string;
  country?: string;
  dailyClicks?: number[];
  isPremium?: boolean;
  userEmail?: string;
  targetUrl?: string;
  startDate?: string;
  endDate?: string;
}

export interface Transaction {
  id: string;
  userId?: string;
  userEmail: string;
  amount: number;
  credits: number;
  date: string;
  status: 'COMPLETED' | 'REFUNDED' | 'FAILED';
  packName: string;
}

export interface KPIData {
  label: string;
  value: string | number;
  trend?: number;
  trendLabel?: string;
  icon: string;
  colorClass: string;
}

export interface GeneratedVariant {
  title: string;
  body: string;
  cta: string;
}

export interface InventoryStat {
  departmentCode: string;
  departmentName: string;
  capacity: number;
  booked: number;
  fillRate: number;
  revenue: number;
}

export interface FillRateData {
  department: string;
  departmentName: string;
  clientAds: number;
  affiliateOffers: number;
  totalAvailable: number;
  maxSlots: number;
  fillRate: number;
  status: 'OK' | 'WARNING' | 'FULL';
}

export interface Pack {
  id: string;
  name: string;
  description: string;
  price: number;
  credits: number;
  isPopular?: boolean;
  features: string[];
}

export enum PromoType {
  PERCENT = 'PERCENT',
  FIXED = 'FIXED',
  CREDIT_BONUS = 'CREDIT_BONUS'
}

export interface PromoCode {
  id: string;
  code: string;
  type: PromoType;
  value: number;
  maxUses?: number;
  currentUses: number;
  expirationDate?: string;
  active: boolean;
}

// --- NEW TYPES FOR NEWSLETTER & AFFILIATION ---

export interface AffiliateOffer {
  id: string;
  title: string;
  body: string;
  ctaText: string;
  targetUrl: string;
  imageUrl?: string;
  countries: string[]; // ['France', 'Belgique'] or ['All']
  departments?: string[]; // ['75', '33'] or ['All']
  active: boolean;
  priority: number; // 1 = High (fill first), 10 = Low
  rotationEnabled?: boolean;
  servedCount?: number;
  lastServedAt?: string;
}

export interface NewsletterConfig {
  country: string;
  frequency: 'WEEKLY' | 'MONTHLY';
  day: string; // 'Monday', 'Tuesday'... or '1' (for 1st of month)
  time: string; // '09:00'
  timezone: string; // 'Europe/Paris'
  active: boolean;
}

export interface NewsletterTemplate {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  html: string;
  text?: string | null;
  variables?: Record<string, unknown> | null;
  isActive: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface NewsletterPreviewItem {
  type: 'CLIENT' | 'AFFILIATE';
  data: Ad | AffiliateOffer;
}

export interface NewsletterJobInfo {
  id: string;
  status: string;
  scheduledAt: string;
  sentAt?: string | null;
  config: {
    country: string;
  };
  items: Array<{ id: string }>;
}

export interface NewsletterAnalyticsStats {
  jobId: string;
  totalSent: number;
  uniqueOpens: number;
  uniqueClicks: number;
  openRate: number;
  clickRate: number;
  itemsCount: number;
  status: string;
  scheduledAt: string;
  sentAt?: string | null;
}

export interface DailyClickEntry {
  date: string;
  clicks: number;
}

export interface NewsletterHistoryRecord {
  jobId: string;
  scheduledAt: string;
  sentAt?: string | null;
  status: string;
  departmentCode?: string | null;
  country?: string | null;
  totalOpens: number;
  totalClicks: number;
  itemsCount: number;
}

export interface AdPerformanceStats {
  id: string;
  title: string;
  body?: string;
  department: string;
  sector: string;
  status: AdStatus;
  clicks: number;
  ctr: number;
  imageUrl?: string;
  isPremium?: boolean;
  country?: string;
  targetUrl?: string;
  createdAt: string;
  updatedAt: string;
  dailyClicks: number[];
  dailyClicksTimeline: DailyClickEntry[];
  newsletterHistory: NewsletterHistoryRecord[];
  averageClicksPerNewsletter: number;
  newsletterCount: number;
  lastNewsletterSentAt?: string | null;
  relatedDepartments: string[];
}
