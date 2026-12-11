/* Уруксаттын эрежелери — бир жерде. Frontend'деги src/core/access.js ушуларды кайталайт (баскычтарды жашыруу үчүн гана),
   чыныгы текшерүү ушул жерде жана middleware/auth.js'те.
   Конок жана уруксат күткөн (pending), четке кагылган (rejected), бөгөттөлгөн (blocked) колдонуучу: ачык сабактар гана.
   Уруксат алган окуучу, мугалим жана админ: бардык 68 сабак, оюндар, лабораториялар, AI. */
export const ROLES = ['user', 'teacher', 'admin'];
export const STATUSES = ['pending', 'approved', 'rejected', 'blocked'];

export const isStaff = (u) => u?.role === 'teacher' || u?.role === 'admin';
export const hasAccess = (u) => !!u && (isStaff(u) || u.access_status === 'approved');
export const canOpenLesson = (u, lesson) => !!lesson && (lesson.is_public || hasAccess(u));

/** Сайтка кире алабы: мугалим, админ же уруксат алган колдонуучу. Калгандары кирүүдө жана ар бир API суроосунда токтотулат. */
export const canSignIn = (u) => !!u && (isStaff(u) || u.access_status === 'approved');
/** Кире албаса — себебинин коду (frontend түшүнүктүү текст көрсөтөт). */
export const statusError = (u) => ({ pending: 'account_pending', rejected: 'account_rejected', blocked: 'account_blocked' })[u?.access_status] ?? 'forbidden';
