// ==================== TYPES ====================
export type PageState = 'login' | 'signup' | 'cli-dashboard' | 'admin-dashboard';
export type CLITab = 'overview' | 'foot-plate' | 'ambush' | 'timeline' | 'counseling' | 'announcements' | 'my-reports' | 'profile' | 'reminders';
export type AdminTab = 'overview' | 'cli-performance' | 'reports' | 'counseling' | 'announcements' | 'users' | 'export' | 'reminder-history';

export interface FootPlateReport {
  id: string;
  userId: string;
  reportingTime: string;
  crewName: string;
  nominatedType: string;
  gradation: string;
  trainType: string;
  trainNo: string;
  locoNo: string;
  section: string;
  fromStation: string;
  toStation: string;
  fromTime: string;
  toTime: string | null;
  signalCheck: string;
  availableTime: string | null;
  dayNight: string;
  status: string;
  notes?: string | null;
  createdAt: string;
  updatedAt?: string;
  user?: { name: string; employeeId: string; hq: string | null };
}

export interface AmbushReport {
  id: string;
  userId: string;
  date: string;
  cug: boolean;
  ba: boolean;
  callOut: boolean;
  whistlingCheck: boolean;
  speedCheck: boolean;
  securingLoad: boolean;
  shunting: boolean;
  automaticSignal: boolean;
  unauthorizedPerson: boolean;
  rsValveHandling: boolean;
  bagPacking: boolean;
  runningRoomInspection: boolean;
  cvvrs: boolean;
  overspeed: boolean;
  remarks: string | null;
  status: string;
  notes?: string | null;
  crewId?: string;
  crewName?: string;
  createdAt: string;
  updatedAt?: string;
  user?: { name: string; employeeId: string; hq: string | null };
}

export interface DashboardData {
  summary: {
    totalCLIs: number;
    totalFootPlate: number;
    totalAmbush: number;
    totalReports: number;
    dayCount: number;
    nightCount: number;
    weeHoursCount: number;
  };
  cliPerformance: Array<{
    id: string;
    name: string;
    employeeId: string;
    hq: string | null;
    phone: string;
    footPlateCount: number;
    ambushCount: number;
    totalReports: number;
  }>;
  dailyStats: Array<{ date: string; footPlate: number; ambush: number }>;
  sectionStats: Array<{ section: string; count: number }>;
  ambushCheckStats: Record<string, number>;
  abnormalities: Array<{ type: string; date: string }>;
}

export interface RecentActivity {
  id: string;
  type: 'footplate' | 'ambush';
  title: string;
  subtitle: string;
  timestamp: string;
  meta?: Record<string, unknown>;
  userName?: string;
  severity?: 'normal' | 'abnormal' | 'urgent';
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  type?: string;
  priority: 'high' | 'medium' | 'low';
  createdAt: string;
  createdBy?: string;
}

export interface DirectMessage {
  id: string;
  senderId: string;
  receiverId: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  sender?: { name: string };
}

export interface InspectionGap {
  userId: string;
  name: string;
  employeeId: string;
  hq: string | null;
  phone: string;
  email: string | null;
  lastActivity: string | null;
  daysSinceActivity: number;
}

export interface CounselingReport {
  id: string;
  userId: string;
  title: string;
  isDone: boolean;
  counselingDate: string;
  place: string;
  note: string | null;
  photoPath: string | null;
  status: string;
  createdAt: string;
  user?: { name: string; employeeId: string; hq: string | null };
}
