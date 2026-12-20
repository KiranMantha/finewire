import type { GuardLocation, GuardResult } from 'finewirejs';
import { auth } from '../../services/auth';

// Runs for every page in (auth)/, and again when the user changes.
export default (to: GuardLocation): GuardResult =>
  auth.user() ? true : { redirect: `/login?next=${encodeURIComponent(to.path)}` };
