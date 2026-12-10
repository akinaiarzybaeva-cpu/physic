/* Колдонуучуга жазылуу: fn азыр бир жолу жана ар бир кирүү/чыгууда чакырылат. Кайтарат: жазылууну токтотуучу функция. */
import { getUser, onUser } from '../core/account.js';

export function useUser(fn, { now = true } = {}) {
  if (now) fn(getUser());
  return onUser(fn);
}
