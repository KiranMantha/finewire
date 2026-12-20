import { signal } from 'finewirejs';

// Stand-in: any name signs in, and a reload signs out. Replace with your real login.
const user = signal<string | null>(null);

export const auth = {
  user: user.asReadonly(),
  login: (name: string) => user.set(name),
  logout: () => user.set(null),
};
