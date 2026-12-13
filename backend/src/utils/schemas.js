/* Келген маалыматтын схемалары (zod). Билдирүүлөр — frontend түшүнгөн ката коддору (src/core/api.js). */
import { z } from 'zod';

const name = z.string({ error: 'required' }).trim().min(1, 'required').max(60, 'bad_input');
export const email = z.string({ error: 'required' }).trim().toLowerCase().min(1, 'required').max(254, 'bad_email').pipe(z.email('bad_email'));
// bcrypt 72 байттан кийинкисин эске албайт, ошондуктан чек ушул
const password = z.string({ error: 'required' }).min(8, 'short_password').max(72, 'long_password');

// Телефон: боштук, сызыкча, кашаа алынып салынат → +996555123456 (9–15 сан)
export const phone = z.string({ error: 'required' }).trim().min(1, 'required').max(30, 'bad_phone')
  .transform((v) => v.replace(/[\s()-]/g, '')).pipe(z.string().regex(/^\+?[0-9]{9,15}$/, 'bad_phone'));
export const tariffSchema = z.object({ tariff: z.enum(['standard', 'pro'], { error: 'bad_input' }) });
export const registerSchema = z.object({ first_name: name, last_name: name, email, phone, password, tariff: z.enum(['standard', 'pro']).optional() });
export const paymentStatusSchema = z.object({ status: z.enum(['reviewing', 'confirmed', 'rejected']), reason: z.string().trim().max(300).default('') });
const price = z.number().int().min(0).max(10_000_000);
export const paymentSettingsSchema = z.object({
  // WhatsApp: өлкөнүн коду менен сандар гана (мис. 996700123456); бош болсо баскыч өчүк
  whatsapp: z.string().trim().transform((s) => s.replace(/[^\d]/g, '')).refine((s) => s === '' || /^\d{10,15}$/.test(s), 'bad_phone').optional(),
  message: z.string().trim().max(1000).optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  tariffs: z.object({
    standard: z.object({ price, enabled: z.boolean() }).partial().strict().optional(),
    pro: z.object({ price, enabled: z.boolean() }).partial().strict().optional(),
  }).strict().optional(),
}).strict();
export const loginSchema = z.object({ email, password: z.string({ error: 'required' }).min(1, 'required').max(200, 'bad_login'), remember: z.boolean().optional() });
export const passwordSchema = z.object({ current_password: z.string({ error: 'required' }).min(1, 'required').max(200, 'bad_login'), password });
export const profileSchema = z.object({ first_name: name, last_name: name });

const lessonId = z.coerce.number().int().min(1).max(68);
export const lessonParam = z.object({ id: lessonId });
export const lessonsQuery = z.object({ topic: z.coerce.number().int().min(1).max(50).optional() });
export const quizSchema = z.object({ lesson: lessonId, correct: z.number().int().min(0).max(100), total: z.number().int().min(1).max(100) })
  .refine((q) => q.correct <= q.total, 'bad_input');
export const gameSchema = z.object({ game: z.string().regex(/^[a-z0-9-]{1,40}$/), score: z.number().int().min(0).max(100000) });
// Браузердеги прогресстин сүрөтү (frontend/src/core/progress.js). Ичиндеги майда талаалар services/progressService.js'те текшерилет.
export const progressSchema = z.object({ xp: z.number().int().min(0).max(10_000_000) }).passthrough();

export const idParam = z.object({ id: z.uuid() });
export const numParam = z.object({ id: z.coerce.number().int().positive() });
export const accessSchema = z.object({ status: z.enum(['pending', 'approved', 'rejected', 'blocked']) });
export const roleSchema = z.object({ role: z.enum(['user', 'teacher']) });

const question = z.discriminatedUnion('type', [
  z.object({ type: z.literal('open'), q: z.string().trim().min(1).max(500) }),
  z.object({ type: z.literal('choice'), q: z.string().trim().min(1).max(500), options: z.array(z.string().trim().min(1).max(200)).min(2).max(6), answer: z.number().int().min(0) })
    .refine((x) => x.answer < x.options.length, 'bad_test'),
]);
export const taskSchema = z.object({
  title: z.string().trim().min(1, 'bad_test').max(120),
  description: z.string().trim().max(2000).default(''),
  lesson: lessonId.nullable().default(null),
  due: z.iso.date().nullable().default(null),
  questions: z.array(question).min(1).max(40).nullable().default(null),
});
export const submitSchema = z.object({ answers: z.array(z.union([z.number().int(), z.string().max(2000)])).max(40) });
export const gradeSchema = z.object({ points: z.array(z.union([z.literal(0), z.literal(1), z.null()])).max(40), comment: z.string().max(1000).default('') });
export const materialSchema = z.object({ title: z.string().trim().min(1, 'required').max(120), description: z.string().trim().max(1000).default(''),
  lesson: z.union([z.literal('').transform(() => null), lessonId]).nullable().default(null) });
export const aiSchema = z.object({
  messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(4000) })).min(1).max(40),
  lang: z.enum(['ky', 'ru', 'en']).default('ky'),
  lesson: z.string().max(200).default(''),
  mode: z.enum(['chat', 'solver', 'experiment']).default('chat'),
  grade: z.coerce.number().int().min(7).max(11).default(7),
  level: z.enum(['basic', 'normal', 'advanced']).default('normal'),
});
export const aiQuizSchema = z.object({
  topic: z.string({ error: 'required' }).trim().min(2, 'required').max(200, 'bad_input'),
  grade: z.coerce.number().int().min(7).max(11).default(7),
  count: z.union([z.literal(5), z.literal(10), z.literal(15)]).default(5),
  lang: z.enum(['ky', 'ru', 'en']).default('ky'),
  level: z.enum(['basic', 'normal', 'advanced']).default('normal'),
});
export const aiSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  freeModes: z.array(z.enum(['chat', 'solver', 'experiment', 'quiz'])).max(4).optional(),
  freeLimit: z.number().int().min(0).max(1000).optional(),
  proLimit: z.number().int().min(0).max(5000).optional(),
}).strict();
export const aiPlanSchema = z.object({ plan: z.enum(['free', 'pro']) });
