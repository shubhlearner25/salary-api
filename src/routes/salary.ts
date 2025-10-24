import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { calculateForEmployeeMonth } from '../services/salaryService';
import { prisma } from '../prisma';

const router = Router();

// POST /salary/calculate  (HR/Admin)
router.post('/calculate', requireAuth(['HR','ADMIN']), async (req: AuthRequest, res) => {
  try {
    const { employeeId, month } = req.body;
    const result = await calculateForEmployeeMonth(Number(employeeId), month);
    // store payroll record (upsert)
    await prisma.payroll.upsert({
      where: { employeeId_month: { employeeId: Number(employeeId), month } },
      update: {
        grossSalary: result.grossSalary,
        tax: result.tax,
        pf: result.pf,
        totalSalary: result.totalSalary,
        netSalary: result.netSalary
      },
      create: {
        employeeId: Number(employeeId),
        month,
        grossSalary: result.grossSalary,
        tax: result.tax,
        pf: result.pf,
        totalSalary: result.totalSalary,
        netSalary: result.netSalary
      }
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: 'Failed to calculate salary', details: err.message });
  }
});

// GET /salary/:employeeId?month=YYYY-MM
router.get('/:employeeId', requireAuth(['HR','ADMIN','EMPLOYEE']), async (req: AuthRequest, res) => {
  try {
    const employeeId = Number(req.params.employeeId);
    const month = req.query.month as string;
    const result = await calculateForEmployeeMonth(employeeId, month);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: 'Failed to fetch salary', details: err.message });
  }
});

export default router;