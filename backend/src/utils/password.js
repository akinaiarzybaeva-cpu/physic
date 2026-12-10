/* Паролдор bcrypt менен хештелет (bcryptjs — ошол эле алгоритм, бирок Windows'то да компиляциясыз орнотулат). */
import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';

export const hashPassword = (plain, rounds = 12) => bcrypt.hash(plain, rounds);
export const checkPassword = (plain, hash) => bcrypt.compare(plain, hash);
// Убакыт боюнча email бар-жогун билип албасын: колдонуучу жок болсо да ушул хеш менен салыштырабыз
export const DUMMY_HASH = bcrypt.hashSync('fizoyun-dummy-password', 10);

/** Админ пароль калыбына келтиргенде берилүүчү убактылуу пароль: окууга оңой, бирок кокус (12 белги). */
export function tempPassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 12 }, () => abc[randomInt(abc.length)]).join('');
}
