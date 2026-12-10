import { Router } from 'express';
import { userController } from '../controllers/userController.js';
import { upload } from '../services/fileService.js';
import { validate } from '../middleware/validate.js';
import { idParam, profileSchema } from '../utils/schemas.js';

/** /api/users, /api/leaderboard, /api/files */
export function userRoutes(ctx) {
  const c = userController(ctx);
  const r = Router();
  const { requireUser } = ctx.auth;
  r.get('/users/profile', requireUser, c.profile);
  r.patch('/users/profile', requireUser, validate(profileSchema), c.update);
  r.post('/users/avatar', requireUser, upload(2), c.avatar);
  r.get('/users/:id/results', requireUser, validate(idParam, 'params'), c.results);
  r.get('/leaderboard', requireUser, c.leaderboard);
  r.get('/files/:id', validate(idParam, 'params'), c.file);
  return r;
}
