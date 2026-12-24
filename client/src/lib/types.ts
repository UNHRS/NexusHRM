/** Shapes returned by the API. Decimal columns arrive as strings, dates as ISO strings. */

export type Role = 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
export type AttendanceStatus = 'PRESENT' | 'LATE' | 'HALF_DAY' | 'ABSENT';
export type LeaveType = 'ANNUAL' | 'SICK' | 'CASUAL' | 'UNPAID';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type PayrollStatus = 'DRAFT' | 'FINALIZED';
export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';
export type JobStatus = 'OPEN' | 'ON_HOLD' | 'CLOSED';
export type CandidateStage = 'APPLIED' | 'SCREENING' | 'INTERVIEW' | 'OFFER' | 'HIRED' | 'REJECTED';
export type DocumentType = 'CITIZENSHIP' | 'PASSPORT' | 'CONTRACT' | 'OFFER_LETTER' | 'WORK_PERMIT' | 'OTHER';

type Money = string | number;

export interface NamedRef {
  id: number;
  name: string;
}

export interface PersonRef {
  id: number;
  fullName: string;
}

export interface Department extends NamedRef {
  createdAt: string;
  _count: { employees: number; jobOpenings: number };
}

export interface Employee extends PersonRef {
  email: string;
  phone: string | null;
  designation: string;
  joiningDate: string;
  departmentId: number;
  managerId: number | null;
  department: NamedRef;
  manager: PersonRef | null;
  user?: { username: string; role: Role } | null;
  /** Absent when the viewer may not see salaries. */
  salaryStructure?: { basicSalary: Money; allowances: Money } | null;
}

export interface SessionUser {
  id: number;
  username: string;
  role: Role;
  employeeId: number;
  employee: Employee;
}

export interface EmployeeSummary extends PersonRef {
  designation: string;
  department: NamedRef;
}

export interface Attendance {
  id: number;
  employeeId: number;
  employee: EmployeeSummary;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: AttendanceStatus;
}

export interface LeaveRequest {
  id: number;
  employee: EmployeeSummary;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  reason: string | null;
  status: LeaveStatus;
  approver: PersonRef | null;
  decisionNote: string | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface Payslip {
  id: number;
  payrollRunId: number;
  employeeId: number;
  basicSalary: Money;
  allowances: Money;
  workingDays: number;
  presentDays: Money;
  unpaidLeaveDays: Money;
  lateDeduction: Money;
  grossPay: Money;
  totalDeductions: Money;
  netPay: Money;
}

export interface PayrollRun {
  id: number;
  month: number;
  year: number;
  status: PayrollStatus;
  generatedAt: string;
}

export interface PayrollRunSummary extends PayrollRun {
  _count: { payslips: number };
  totalPayout: Money;
}

export interface PayrollRunDetail extends PayrollRun {
  payslips: (Payslip & { employee: EmployeeSummary })[];
}

export type OwnPayslip = Payslip & { payrollRun: PayrollRun };

export interface JobOpening {
  id: number;
  title: string;
  departmentId: number;
  department: NamedRef;
  location: string;
  employmentType: EmploymentType;
  status: JobStatus;
  description: string | null;
  _count: { candidates: number };
}

export interface Candidate {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  source: string | null;
  stage: CandidateStage;
  jobOpeningId: number;
  jobOpening: { id: number; title: string; department: NamedRef };
  notes: string | null;
  createdAt: string;
}

export interface Holiday {
  id: number;
  name: string;
  date: string;
}

export interface EmployeeDocument {
  id: number;
  employeeId: number;
  docType: DocumentType;
  fileName: string;
  uploadedAt: string;
  expiryDate: string | null;
}

export type ExpiringDocument = EmployeeDocument & { employee: PersonRef & { department: { name: string } } };

export interface Announcement {
  id: number;
  title: string;
  body: string;
  postedBy: { fullName: string } | null;
  department: { name: string } | null;
  createdAt: string;
  expiresAt: string | null;
}

export interface AuditEntry {
  id: number;
  actor: { fullName: string } | null;
  action: string;
  targetType: string;
  targetId: number;
  metadata: Record<string, string | number> | null;
  createdAt: string;
}

export interface AuditPage {
  items: AuditEntry[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export interface ReportOverview {
  scope: 'TEAM' | 'COMPANY';
  headcount: number;
  departments: Record<string, number>;
  attendance: {
    todayPresent: number;
    todayTotal: number;
    todayStatus: Partial<Record<AttendanceStatus, number>>;
    status: Partial<Record<AttendanceStatus, number>>;
  };
  leave: { pending: number; approved: number; rejected: number; byType: Partial<Record<LeaveType, number>> };
  recruitment: {
    openJobs: number;
    totalCandidates: number;
    byStage: Partial<Record<CandidateStage, number>>;
    byDepartment: Record<string, number>;
  };
}

interface Period {
  month: number;
  year: number;
}

export type PayrollTrendPoint = Period & { totalGross: Money; totalDeductions: Money; totalNetPay: Money; employeeCount: number };
export type LeaveTrendPoint = Period & { leaveType: LeaveType; totalDays: number };
export type AttendanceTrendPoint = Period & { records: number; presentPct: number; latePct: number; absentPct: number };
