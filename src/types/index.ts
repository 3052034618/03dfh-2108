export type RoleType = '菠萝头' | '情感位' | '反串位' | '硬核位' | '恐怖位' | '机制位';

export type SessionStatus = '招募中' | '已满' | '差几人' | '待补位' | '已取消' | '已结束';

export type RegistrationStatus = '待确认' | '已付定金' | '已确认' | '已取消' | '候补';

export type PaymentMethod = '微信' | '支付宝' | '现金' | '其他';

export type WaitlistInviteStatus = '已邀请' | '已读' | '已确认' | '已拒绝';

export type NotifyType = '成局通知' | '补位邀请' | '定金提醒';

export interface DepositRule {
  amount: number;
  refundDeadlineHours: number;
  description?: string;
}

export interface RoleSlot {
  roleType: RoleType;
  count: number;
  description?: string;
}

export interface Session {
  id: string;
  scriptName: string;
  city: string;
  store: string;
  host: string;
  date: string;
  startTime: string;
  endTime?: string;
  totalPlayers: number;
  roleSlots: RoleSlot[];
  depositRule: DepositRule;
  status: SessionStatus;
  notes?: string;
  createdAt: string;
  shareToken: string;
}

export interface PlayerRegistration {
  id: string;
  sessionId: string;
  playerName: string;
  phone: string;
  wechatId?: string;
  preferredRoles: RoleType[];
  assignedRole?: RoleType;
  depositPaid: boolean;
  depositAmount?: number;
  paymentMethod?: PaymentMethod;
  idVerified: boolean;
  idNotes?: string;
  arrivalTime?: string;
  status: RegistrationStatus;
  notes?: string;
  createdAt: string;
  fromWaitlistId?: string;
}

export interface WaitlistInviteRecord {
  sessionId: string;
  status: WaitlistInviteStatus;
  invitedAt: string;
  readAt?: string;
  respondedAt?: string;
  assignedRole?: RoleType;
}

export interface WaitlistPlayer {
  id: string;
  playerName: string;
  phone: string;
  wechatId?: string;
  city: string;
  availableDates: string[];
  preferredRoles: RoleType[];
  willingCrossCity: boolean;
  targetScripts?: string[];
  notes?: string;
  createdAt: string;
  invitedSessions: WaitlistInviteRecord[];
}

export interface NotifyRecord {
  id: string;
  sessionId: string;
  type: NotifyType;
  title: string;
  body: string;
  targetPlayerIds: string[];
  targetPlayerNames: string[];
  respondedIds: string[];
  rejectedIds: string[];
  sentAt: string;
}

export interface StoreInfo {
  id: string;
  name: string;
  city: string;
  address?: string;
  contact?: string;
}

export interface PaymentFollowup {
  sessionId: string;
  paid: number;
  unpaid: number;
  totalAmount: number;
  refundDeadline: string;
  urgent: boolean;
}

export interface PaymentFollowupItem {
  session: Session;
  paid: number;
  paidAmount: number;
  unpaid: number;
  unpaidAmount: number;
  refundDeadline: string;
  urgent: boolean;
  unpaidPlayers: string[];
}

export type TimelineEventType =
  | 'invite_sent'
  | 'player_responded'
  | 'converted_to_reg'
  | 'deposit_reminder'
  | 'deposit_paid'
  | 'session_confirmed'
  | 'session_full';

export interface TimelineEvent {
  id: string;
  type: TimelineEventType;
  time: string;
  title: string;
  description: string;
  playerName?: string;
  playerId?: string;
  notifyId?: string;
}

export interface RoleFillingDetail {
  role: RoleType;
  need: number;
  has: number;
  assignedPlayers: { name: string; role: RoleType; assigned: true }[];
  unassignedRegs: { name: string; status: RegistrationStatus }[];
  rejectedWaitlist: { name: string }[];
  missing: number;
}
