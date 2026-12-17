export const STANDARD_MONTHLY_SALARY = 10000;
export const PAYABLE_DAYS = 26;
export const FULL_SHIFT_MINUTES = 540;
export const HALF_SHIFT_MINUTES = 420;

export type ShiftType = 'full' | 'half' | 'absent';

export interface SalarySummary {
  fullDays: number;
  halfDays: number;
  absentDays: number;
}

export interface SalaryRecord extends SalarySummary {
  _id: string;
  employeeId: string;
  fullName: string;
  month: string;
  monthlySalary: number;
  payableUnits: number;
  dailySalary: number;
  deduction: number;
  netSalary: number;
  status: 'generated';
}

export function classifyShift(totalMinutes?: number): ShiftType {
  if ((totalMinutes || 0) >= FULL_SHIFT_MINUTES) return 'full';
  if ((totalMinutes || 0) >= HALF_SHIFT_MINUTES) return 'half';
  return 'absent';
}

export function calculateSalary(summary: SalarySummary, monthlySalary = STANDARD_MONTHLY_SALARY) {
  const payableUnits = summary.fullDays + summary.halfDays * 0.5;
  const dailySalary = monthlySalary / PAYABLE_DAYS;
  const earnedSalary = dailySalary * Math.min(PAYABLE_DAYS, payableUnits);
  const netSalary = Math.round(earnedSalary);

  return {
    payableUnits,
    dailySalary,
    deduction: Math.max(0, Math.round(monthlySalary - netSalary)),
    netSalary,
  };
}

export function createSalaryRecord(
  employeeId: string,
  fullName: string,
  month: string,
  summary: SalarySummary,
  monthlySalary = STANDARD_MONTHLY_SALARY
): SalaryRecord {
  const calculation = calculateSalary(summary, monthlySalary);
  return {
    _id: `salary-${employeeId}-${month}`,
    employeeId,
    fullName,
    month,
    monthlySalary,
    ...summary,
    ...calculation,
    status: 'generated',
  };
}
