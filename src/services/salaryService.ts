import { prisma } from '../prisma';

/**
 * Tax slabs example:
 * 0 - 250000: 0%
 * 250001 - 500000: 5%
 * 500001 - 1000000: 20%
 * 1000001+: 30%
 */
export function calculateTax(annualGross: number) {
  let tax = 0;
  const slabs = [
    { upTo: 250000, rate: 0 },
    { upTo: 500000, rate: 0.05 },
    { upTo: 1000000, rate: 0.20 },
    { upTo: Number.POSITIVE_INFINITY, rate: 0.30 }
  ];
  let remaining = annualGross;
  let lower = 0;
  for (const slab of slabs) {
    const taxable = Math.max(0, Math.min(remaining, slab.upTo - lower));
    tax += taxable * slab.rate;
    remaining -= taxable;
    lower = slab.upTo;
    if (remaining <= 0) break;
  }
  return tax;
}

export async function calculateForEmployeeMonth(employeeId: number, month: string) {
  // month format YYYY-MM
  const [year, mon] = month.split('-').map(Number);
  const start = new Date(year, mon-1, 1);
  const end = new Date(year, mon, 1);

  const employee = await prisma.employee.findUnique({ where: { id: employeeId } });
  if (!employee) throw new Error('Employee not found');

  const attendances = await prisma.attendance.findMany({
    where: {
      employeeId,
      date: { gte: start, lt: end }
    }
  });

  // Count working days as number of weekdays in month (Mon-Fri)
  let workingDays = 0;
  for (let d = new Date(start); d < end; d.setDate(d.getDate()+1)) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) workingDays++;
  }

  const grossSalary = employee.basicSalary + employee.hra + employee.allowances;
  const dailyWage = grossSalary / workingDays;

  let fullDays = 0;
  let halfDays = 0;
  for (const a of attendances) {
    if (a.isHalfDay) halfDays++;
    else fullDays++;
  }

  const fullDaySalary = dailyWage;
  const halfDaySalary = dailyWage / 2;
  const totalSalary = (fullDays * fullDaySalary) + (halfDays * halfDaySalary);

  const annualGross = grossSalary * 12;
  const taxAnnual = calculateTax(annualGross);
  const taxMonthly = taxAnnual / 12;

  const pf = employee.basicSalary * 0.12;
  const netSalary = totalSalary - taxMonthly - pf - employee.otherDeductions;

  return {
    employeeId,
    month,
    grossSalary,
    totalSalary,
    tax: Number(taxMonthly.toFixed(2)),
    pf: Number(pf.toFixed(2)),
    netSalary: Number(netSalary.toFixed(2)),
    fullDays,
    halfDays,
    workingDays
  };
}