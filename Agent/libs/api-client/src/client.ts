interface FetchOptions {
  method?: string;
  body?: any;
  headers?: Record<string, string>;
  params?: Record<string, any>;
}

class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1') {
    this.baseUrl = baseUrl;
  }

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
    const { method = 'GET', body, headers = {}, params } = options;

    let url = `${this.baseUrl}${endpoint}`;
    if (params) {
      const searchParams = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== '') {
          searchParams.append(key, String(value));
        }
      }
      const qs = searchParams.toString();
      if (qs) url += `?${qs}`;
    }

    const requestHeaders: Record<string, string> = { ...headers };
    if (this.token) {
      requestHeaders['Authorization'] = `Bearer ${this.token}`;
    }
    if (body && !(body instanceof FormData)) {
      requestHeaders['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Request failed' }));
      throw new ApiError(response.status, error.message || error.error || 'Request failed');
    }

    return response.json();
  }

  get<T>(endpoint: string, params?: Record<string, any>) {
    return this.request<T>(endpoint, { method: 'GET', params });
  }

  post<T>(endpoint: string, body?: any) {
    return this.request<T>(endpoint, { method: 'POST', body });
  }

  patch<T>(endpoint: string, body?: any) {
    return this.request<T>(endpoint, { method: 'PATCH', body });
  }

  delete<T>(endpoint: string) {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  // Auth
  register(data: any) { return this.post<any>('/auth/register', data); }
  login(data: any) { return this.post<any>('/auth/login', data); }
  refreshToken(refreshToken: string) { return this.post<any>('/auth/refresh', { refreshToken }); }
  logout(refreshToken: string) { return this.post<any>('/auth/logout', { refreshToken }); }
  sendOtp(phone: string) { return this.post<any>('/auth/send-otp', { phone }); }
  verifyOtp(phone: string, otp: string) { return this.post<any>('/auth/verify-otp', { phone, otp }); }
  forgotPassword(email: string) { return this.post<any>('/auth/forgot-password', { email }); }
  resetPassword(token: string, password: string) { return this.post<any>('/auth/reset-password', { token, password }); }
  getProfile() { return this.get<any>('/auth/profile'); }

  // Users
  getUsers(params?: any) { return this.get<any>('/users', params); }
  getUser(id: string) { return this.get<any>(`/users/${id}`); }
  updateUser(id: string, data: any) { return this.patch<any>(`/users/${id}`, data); }
  deleteUser(id: string) { return this.delete<any>(`/users/${id}`); }

  // KYC
  getKycStatus() { return this.get<any>('/kyc/status'); }
  submitKyc(data: any) { return this.post<any>('/kyc/submit', data); }
  uploadKycDocument(documentType: string, file: File) {
    const form = new FormData();
    form.append('documentType', documentType);
    form.append('file', file);
    return this.post<any>('/kyc/documents', form);
  }

  // Properties
  getProperties(params?: any) { return this.get<any>('/properties', params); }
  getProperty(id: string) { return this.get<any>(`/properties/${id}`); }
  createProperty(data: any) { return this.post<any>('/properties', data); }
  updateProperty(id: string, data: any) { return this.patch<any>(`/properties/${id}`, data); }
  deleteProperty(id: string) { return this.delete<any>(`/properties/${id}`); }

  // Auctions
  getAuctions(params?: any) { return this.get<any>('/auctions', params); }
  getAuction(id: string) { return this.get<any>(`/auctions/${id}`); }
  createAuction(data: any) { return this.post<any>('/auctions', data); }
  cancelAuction(id: string, reason: string) { return this.post<any>(`/auctions/${id}/cancel`, { reason }); }
  endAuctionEarly(id: string, reason: string) { return this.post<any>(`/auctions/${id}/end-early`, { reason }); }

  // Bids
  placeBid(data: any) { return this.post<any>('/bids/place', data); }
  getBidHistory(auctionId: string) { return this.get<any>(`/bids/history/${auctionId}`); }
  getMyBids(params?: any) { return this.get<any>('/bids/mine', params); }
  getWinningBid(auctionId: string) { return this.get<any>(`/bids/winning/${auctionId}`); }

  // Payments
  createPaymentOrder(data: any) { return this.post<any>('/payments/create-order', data); }
  verifyPayment(data: any) { return this.post<any>('/payments/verify', data); }
  getPaymentHistory(params?: any) { return this.get<any>('/payments/history', params); }
  initiatePayout(data: any) { return this.post<any>('/payments/payout', data); }
  initiateRefund(data: any) { return this.post<any>('/payments/refund', data); }

  // Certificates
  getMyCertificates() { return this.get<any>('/auction-certificates/mine'); }
  getCertificate(id: string) { return this.get<any>(`/auction-certificates/${id}`); }

  // Watchlist
  getWatchlist(params?: any) { return this.get<any>('/watchlist', params); }
  addToWatchlist(propertyId: string) { return this.post<any>('/watchlist', { propertyId }); }
  removeFromWatchlist(propertyId: string) { return this.delete<any>(`/watchlist/${propertyId}`); }

  // Notifications
  getNotifications(params?: any) { return this.get<any>('/notifications', params); }
  markNotificationRead(id: string) { return this.patch<any>(`/notifications/${id}/read`); }
  markAllNotificationsRead() { return this.patch<any>('/notifications/read-all'); }

  // Disputes
  getDisputes(params?: any) { return this.get<any>('/disputes', params); }
  createDispute(data: any) { return this.post<any>('/disputes', data); }
  updateDispute(id: string, data: any) { return this.patch<any>(`/disputes/${id}`, data); }

  // Admin
  getDashboard() { return this.get<any>('/admin/dashboard'); }
  getAdminAuctions(params?: any) { return this.get<any>('/admin/auctions', params); }
  adminCancelAuction(id: string, reason: string) { return this.post<any>(`/admin/auctions/${id}/cancel`, { reason }); }
  adminEndAuctionEarly(id: string, reason: string) { return this.post<any>(`/admin/auctions/${id}/end-early`, { reason }); }
  getAuditLogs(params?: any) { return this.get<any>('/admin/audit-logs', params); }
  getConfig() { return this.get<any>('/admin/config'); }
  updateConfig(data: any) { return this.patch<any>('/admin/config', data); }

  // RERA
  verifyRera(reraNumber: string) { return this.get<any>(`/rera/verify/${reraNumber}`); }

  // Transparency
  getTransparencyAuctions(params?: any) { return this.get<any>('/transparency/auctions', params); }
  verifyCertificate(certificateId: string) { return this.get<any>(`/transparency/certificates/${certificateId}`); }
  getPropertyHistory(propertyId: string) { return this.get<any>(`/transparency/properties/${propertyId}/history`); }
  getPlatformStats() { return this.get<any>('/transparency/stats'); }

  // AI Agent
  aiChat(query: string) { return this.post<any>('/ai/chat', { query }); }
  getPropertyValuation(propertyId: string) { return this.get<any>(`/ai/valuation/${propertyId}`); }
  getListingSuggestions(propertyId: string) { return this.get<any>(`/ai/listing-suggestions/${propertyId}`); }
  getBidRecommendation(auctionId: string) { return this.get<any>(`/ai/bid-recommendation/${auctionId}`); }
  analyzeDocument(propertyId: string, file: File) {
    const form = new FormData();
    form.append('file', file);
    form.append('propertyId', propertyId);
    return this.post<any>('/ai/analyze-document', form);
  }
  getBuyerAgentRecommendations() { return this.get<any>('/ai/buyer-agent/recommendations'); }
  getSellerAgentInsights() { return this.get<any>('/ai/seller-agent/insights'); }
  getAdminAgentActions(params?: any) { return this.get<any>('/ai/admin-agent/actions', params); }
  approveAiAction(id: string) { return this.post<any>(`/ai/admin-agent/actions/${id}/approve`); }
  rejectAiAction(id: string, notes: string) { return this.post<any>(`/ai/admin-agent/actions/${id}/reject`, { notes }); }

  // Fraud
  getFraudScores(params?: any) { return this.get<any>('/fraud/scores', params); }
  getFraudScore(userId: string) { return this.get<any>(`/fraud/scores/${userId}`); }
  recalculateFraudScore(userId: string) { return this.post<any>(`/fraud/scores/${userId}/recalculate`); }
  getFraudEvents(params?: any) { return this.get<any>('/fraud/events', params); }
  getFraudEvent(id: string) { return this.get<any>(`/fraud/events/${id}`); }
  updateFraudEvent(id: string, data: any) { return this.patch<any>(`/fraud/events/${id}`, data); }
  getShillBiddingAlerts(params?: any) { return this.get<any>('/fraud/shill-bidding', params); }
  getShillBiddingDetail(auctionId: string) { return this.get<any>(`/fraud/shill-bidding/${auctionId}`); }
  flagUserAsFraud(userId: string, reason: string) { return this.post<any>('/fraud/flag-user', { userId, reason }); }
  submitForHumanApproval(data: any) { return this.post<any>('/fraud/approval-requests', data); }
  getPendingApprovals() { return this.get<any>('/fraud/approval-requests'); }
  approveRequest(id: string, notes: string) { return this.post<any>(`/fraud/approval-requests/${id}/approve`, { notes }); }
  rejectRequest(id: string, notes: string) { return this.post<any>(`/fraud/approval-requests/${id}/reject`, { notes }); }
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export const api = new ApiClient();
