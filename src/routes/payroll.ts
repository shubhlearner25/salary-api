import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { prisma } from '../prisma';
import { calculateForEmployeeMonth } from '../services/salaryService';

const router = Router();

// POST /payroll/distribute (HR/Admin)
router.post('/distribute', requireAuth(['HR','ADMIN']), async (req, res) => {
  try {
    const { month } = req.body;
    const employees = await prisma.employee.findMany();
    const results = [];

    for (const emp of employees) {
      const calc = await calculateForEmployeeMonth(emp.id, month);

      // create payroll record
      await prisma.payroll.upsert({
        where: { employeeId_month: { employeeId: emp.id, month } },
        update: {
          grossSalary: calc.grossSalary,
          tax: calc.tax,
          pf: calc.pf,
          totalSalary: calc.totalSalary,
          netSalary: calc.netSalary,
        },
        create: {
          employeeId: emp.id,
          month,
          grossSalary: calc.grossSalary,
          tax: calc.tax,
          pf: calc.pf,
          totalSalary: calc.totalSalary,
          netSalary: calc.netSalary,
        },
      });

      results.push(calc);
    }

    const totalPayout = results.reduce((s, r) => s + r.netSalary, 0);
    res.json({ month, totalPayout, count: results.length });

  } catch (err: any) {
    res.status(400).json({ error: 'Failed to distribute payroll', details: err.message });
  }
});

// GET /payroll/history?month=YYYY-MM
router.get('/history', requireAuth(['HR','ADMIN']), async (req, res) => {
  try {
    const month = req.query.month as string;
    const payrolls = await prisma.payroll.findMany({ where: { month } });
    res.json(payrolls);
  } catch (err: any) {
    res.status(400).json({ error: 'Failed to fetch history', details: err.message });
  }
});

export default router;
