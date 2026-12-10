/* Уруксаттын эрежелери — бир жерде. Frontend'деги src/core/access.js ушуларды кайталайт (баскычтарды жашыруу үчүн гана),
   чыныгы текшерүү ушул жерде жана middleware/auth.js'те.
   Конок жана уруксат күткөн (pending), четке кагылган (rejected), токтотулган (suspended) окуучу: ачык сабактар гана.
   Уруксат алган окуучу, мугалим жана админ: бардык 68 сабак, оюндар, лабораториялар, AI. */
export const ROLES = ['student', 'teacher', 'admin'];
export const STATUSES = ['pending', 'approved', 'rejected', 'suspended'];

export const isStaff = (u) => u?.role === 'teacher' || u?.role === 'admin';
export const hasAccess = (u) => !!u && (isStaff(u) || u.access_status === 'approved');
export const canOpenLesson = (u, lesson) => !!lesson && (lesson.is_public || hasAccess(u));
