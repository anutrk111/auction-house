export type UserRole = 'buyer' | 'seller' | 'admin' | 'super_admin' | 'staff' | 'investigator';
export type KycStatus = 'not_submitted' | 'pending' | 'approved' | 'rejected' | 'expired';
export type KycLevel = 'none' | 'basic' | 'advanced' | 'video_verified';
export type PropertyType = 'residential' | 'commercial' | 'agricultural' | 'industrial';
export type PropertyStatus = 'draft' | 'pending_verification' | 'verified' | 'rejected' | 'published' | 'sold' | 'withdrawn';
export type AuctionStatus = 'scheduled' | 'active' | 'paused' | 'extended' | 'ended' | 'cancelled';
export type BidStatus = 'active' | 'outbid' | 'winning' | 'won' | 'lost' | 'cancelled';
export type PaymentStatus = 'pending' | 'initiated' | 'processing' | 'captured' | 'failed' | 'refunded' | 'partially_refunded';
export type PaymentMethod = 'credit_card' | 'debit_card' | 'net_banking' | 'upi' | 'nft';
export type DisputeStatus = 'open' | 'investigation' | 'resolved' | 'closed';
export type DisputeSeverity = 'low' | 'medium' | 'high' | 'critical';
export type NotificationChannel = 'email' | 'sms' | 'push' | 'in_app';
export type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent';

// Agent 5: AI & Fraud types
export type AiAgentType = 'valuation' | 'bid_strategy' | 'listing_optimization' | 'chatbot' | 'document_analysis';
export type FraudRiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type FraudEventType = 'kyc_mismatch' | 'suspicious_bid' | 'multiple_accounts' | 'unusual_payment' | 'ip_anomaly' | 'device_anomaly' | 'rapid_bidding';
export type FraudEventSource = 'system' | 'admin' | 'automated' | 'model';
export type FraudEventStatus = 'flagged' | 'investigating' | 'resolved' | 'dismissed';
export type FraudResolutionAction = 'dismissed' | 'user_suspended' | 'escalated';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type ApprovalAction = 'pause_auction' | 'suspend_user' | 'approve_kyc' | 'reject_kyc' | 'release_refund' | 'change_reserve' | 'escalate_fraud';

export interface FraudScore {
  id: string;
  userId: string;
  overallScore: number;
  riskLevel: FraudRiskLevel;
  factors: Record<string, any>;
  deviceCount: number;
  ipCount: number;
  bidVelocity: number;
  kycConfidence: number;
  lastEvaluatedAt: string;
  nextEvaluationAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FraudEvent {
  id: string;
  userId: string;
  eventType: FraudEventType;
  severity: FraudRiskLevel;
  scoreImpact: number;
  details: Record<string, any>;
  source: FraudEventSource;
  status: FraudEventStatus;
  resolvedBy?: string;
  resolutionAction?: FraudResolutionAction;
  resolutionNotes?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface AiAgentLog {
  id: string;
  agentType: AiAgentType;
  userId?: string;
  sessionId?: string;
  requestData: Record<string, any>;
  responseData?: Record<string, any>;
  modelUsed?: string;
  tokensUsed?: number;
  latencyMs?: number;
  confidenceScore?: number;
  wasHelpful?: boolean;
  userFeedback?: string;
  createdAt: string;
}

export interface HumanApprovalRequest {
  id: string;
  action: ApprovalAction;
  status: ApprovalStatus;
  requestedBy: string;
  reviewedBy?: string;
  entityType: string;
  entityId: string;
  reason: string;
  metadata: Record<string, any>;
  reviewNotes?: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface ValuationResult {
  estimatedValue: number;
  confidence: number;
  rangeLow: number;
  rangeHigh: number;
  comparableCount: number;
  factors: string[];
}

export interface ListingSuggestion {
  field: string;
  currentValue: string;
  suggestion: string;
  reason: string;
  impact: 'low' | 'medium' | 'high';
}

export interface User {
  id: string;
  email: string;
  phone: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  profileImageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Property {
  id: string;
  sellerId: string;
  title: string;
  description?: string;
  type: PropertyType;
  status: PropertyStatus;
  address: string;
  city: string;
  state: string;
  pincode: string;
  reservePrice: number;
  emd?: number;
  carpetArea?: number;
  plotArea?: number;
  reraNumber?: string;
  latitude?: number;
  longitude?: number;
  createdAt: string;
  updatedAt: string;
}

export interface KycRecord {
  id: string;
  userId: string;
  status: KycStatus;
  kycLevel: KycLevel;
  fullName?: string;
  dateOfBirth?: string;
  panLast4?: string;
  aadhaarLast4?: string;
  isPanVerified: boolean;
  isAadhaarVerified: boolean;
  submittedAt?: string;
  verifiedAt?: string;
  expiresAt?: string;
}

export interface Auction {
  id: string;
  propertyId: string;
  status: AuctionStatus;
  startTime: string;
  endTime: string;
  actualEndTime?: string;
  startingPrice: number;
  reservePrice: number;
  currentPrice?: number;
  winningBidAmount?: number;
  totalBids: number;
  participantCount: number;
  extendCount: number;
  createdAt: string;
}

export interface Bid {
  id: string;
  auctionId: string;
  buyerId: string;
  amount: number;
  status: BidStatus;
  createdAt: string;
}

export interface Dispute {
  id: string;
  userId: string;
  relatedEntityType: string;
  relatedEntityId: string;
  subject: string;
  description: string;
  status: DisputeStatus;
  severity: DisputeSeverity;
  assignedTo?: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod: PaymentMethod;
  gatewayReference?: string;
  description?: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  channel: NotificationChannel;
  priority: NotificationPriority;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: any;
  ipAddress?: string;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface ApiError {
  statusCode: number;
  message: string;
  error?: string;
  timestamp: string;
  path?: string;
}

export interface ApiSuccess<T> {
  data: T;
  message?: string;
}
