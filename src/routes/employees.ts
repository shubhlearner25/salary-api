import { Router } from 'express';
import { prisma } from '../prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';
import bcrypt from 'bcrypt';

const router = Router();

// Create employee (HR/Admin)
router.post('/', requireAuth(['HR','ADMIN']), async (req: AuthRequest, res) => {
  try {
    const { firstName, lastName, email, basicSalary, hra, allowances, otherDeductions, role } = req.body;
    const password = await bcrypt.hash('password123', 10);
    const user = await prisma.user.create({ data: { email, password, role: role || 'EMPLOYEE' } });
    const employee = await prisma.employee.create({
      data: {
        firstName, lastName, email, basicSalary: Number(basicSalary), hra: Number(hra || 0), allowances: Number(allowances || 0), otherDeductions: Number(otherDeductions || 0),
        userId: user.id
      }
    });
    res.json(employee);
  } catch (err) {
    res.status(400).json({ error: 'Failed to create employee', details: err.message });
  }
});

// Get employee by id (HR/Admin or self)
router.get('/:id', requireAuth(['HR','ADMIN','EMPLOYEE']), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (req.user.role === 'EMPLOYEE' && req.user.id !== id) {
    // allow self-view by matching employee.userId to req.user.id
    const emp = await prisma.employee.findUnique({ where: { id } });
    if (emp?.userId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
  }
  const employee = await prisma.employee.findUnique({ where: { id } });
  if (!employee) return res.status(404).json({ error: 'Not found' });
  res.json(employee);
});

export default router;