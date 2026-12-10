import { Router } from 'express';
import { teacherController } from '../controllers/teacherController.js';
import { upload } from '../services/fileService.js';
import { validate } from '../middleware/validate.js';
import { gradeSchema, materialSchema, numParam, submitSchema, taskSchema } from '../utils/schemas.js';

/** /api/teacher/*: мугалим жана админ. /api/tasks, /api/materials: окуу (уруксаты барлар), түзүү/өчүрүү (мугалим, админ). */
export function teacherRoutes(ctx) {
  const c = teacherController(ctx);
  const r = Router();
  const { requireAccess, requireRole } = ctx.auth;
  const staff = requireRole('teacher', 'admin');
  const id = validate(numParam, 'params');
  r.get('/teacher/students', staff, c.students);

  r.get('/tasks', requireAccess, c.tasks);
  r.post('/tasks', staff, validate(taskSchema), c.createTask);
  r.get('/tasks/:id', requireAccess, id, c.task);
  r.delete('/tasks/:id', staff, id, c.deleteTask);
  r.post('/tasks/:id/submit', requireAccess, id, validate(submitSchema), c.submit);
  r.get('/tasks/:id/submissions', staff, id, c.submissions);
  r.patch('/submissions/:id', staff, id, validate(gradeSchema), c.grade);

  r.get('/materials', requireAccess, c.materials);
  r.post('/materials', staff, upload(20), validate(materialSchema), c.createMaterial);
  r.delete('/materials/:id', staff, id, c.deleteMaterial);
  r.get('/materials/:id/file', requireAccess, id, c.materialFile);
  return r;
}
