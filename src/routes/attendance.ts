import { Router } from 'express';
import { prisma } from '../prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';
const router = Router();

// POST /attendance/mark
router.post('/mark', requireAuth(['EMPLOYEE','HR','ADMIN']), async (req: AuthRequest, res) => {
  try {
    const { employeeId, date, hoursWorked } = req.body;
    const d = new Date(date);
    const isHalf = Number(hoursWorked) < 8;
    const attendance = await prisma.attendance.upsert({
      where: { employeeId_date: { employeeId: Number(employeeId), date: d } },
      update: { hoursWorked: Number(hoursWorked), isHalfDay: isHalf },
      create: { employeeId: Number(employeeId), date: d, hoursWorked: Number(hoursWorked), isHalfDay: isHalf }
    });
    res.json(attendance);
  } catch (err) {
    res.status(400).json({ error: 'Failed to mark attendance', details: err.message });
  }
});

export default router;