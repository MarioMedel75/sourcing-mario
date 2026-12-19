import { site } from '../data/site';

const DAY = 86_400_000;
const { start, days, flight } = site.challenge;

const ymd = (s: string) => s.slice(0, 10).split('-').map(Number) as [number, number, number];
const utcDay = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);

const [sy, sm, sd] = ymd(start);
const [fy, fm, fd] = ymd(flight);
export const startDay = utcDay(sy, sm, sd);
export const flightDay = utcDay(fy, fm, fd);
export const flightTime = new Date(flight).getTime();
export const totalDays = days;

/** Día del calendario de hoy (según el reloj del visitante) como "día UTC". */
export const todayDay = (now = new Date()) => utcDay(now.getFullYear(), now.getMonth() + 1, now.getDate());

/** Día del reto (1..80). 0 si aún no ha empezado; > 80 si ya terminó. */
export const challengeDay = (now = new Date()) => Math.floor((todayDay(now) - startDay) / DAY) + 1;

/** Días naturales que faltan para el día del vuelo. */
export const daysToFlight = (now = new Date()) => Math.max(0, Math.round((flightDay - todayDay(now)) / DAY));

export const dateOfDay = (n: number) => new Date(startDay + (n - 1) * DAY);

const fmt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmtLong = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const shortDate = (d: Date) => fmt.format(d).replace('.', '');
export const longDate = (d: Date) => fmtLong.format(d);

/** past | today | future para el día n. */
export const dayState = (n: number, today: number) => (n < today ? 'past' : n === today ? 'today' : 'future');
