export type RoleType = '菠萝头' | '情感位' | '反串位' | '硬核位' | '恐怖位' | '机制位';

export type SessionStatus = '招募中' | '已满' | '差几人' | '待补位' | '已取消' | '已结束';

export type RegistrationStatus = '待确认' | '已付定金' | '已确认' | '已取消' | '候补';

export type PaymentMethod = '微信' | '支付宝' | '现金' | '其他';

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
  invitedSessions: string[];
}

export interface StoreInfo {
  id: string;
  name: string;
  city: string;
  address?: string;
  contact?: string;
}
