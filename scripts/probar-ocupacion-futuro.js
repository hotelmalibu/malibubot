// probar-ocupacion-futuro.js — los meses del AÑO SIGUIENTE (p. ej. enero de 2027) se refrescan solos y no se quedan con el primer dato. node scripts/probar-ocupacion-futuro.js
import http from 'http';
let noches = 29;              // lo que «dice» el Libro de enero de 2027 (cambia durante la prueba)
const pedidos = [];
const libro = await new Promise((r) => { const s = http.createServer((req, res) => { const u = new URL(req.url, 'http://x'); pedidos.push(u.searchParams.get('desde') || u.searchParams.get('fecha')); res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ ok: true, fecha: u.searchParams.get('fecha'), nochesReservadasMes: noches, nochesReservadasRango: noches, ocupadas: 1, disponibles: 84, reservadas: 1, mantenimiento: 0, salidas: 0 })); }); s.listen(0, () => r(s)); });
process.env.GOOGLE_OCUPACION_URL = `http://127.0.0.1:${libro.address().port}/exec`; process.env.GOOGLE_OCUPACION_TOKEN = 't'; delete process.env.DATABASE_URL;
const { ocupacionEnCache, refrescarVistas } = await import('../src/datos/ocupacion.js');
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
let fallos = 0; const ok = (n, c, x = '') => { console.log((c ? '✅ ' : '❌ ') + n + (c ? '' : '  → ' + x)); if (!c) fallos++; };

const anioSig = new Date().getUTCFullYear() + 1;
const desde = `${anioSig}-01-01`, hasta = `${anioSig}-01-31`;

console.log('Lectura de un mes futuro solo desde la caché');
ok('la primera vez no hay dato y se pide en segundo plano', ocupacionEnCache(desde, desde, hasta) === null);
await pausa(300);
ok('luego queda en caché con lo que dijo el Libro (29)', ocupacionEnCache(desde, desde, hasta)?.nochesReservadasRango === 29);

console.log('El Libro cambia: el mes futuro debe ponerse al día');
noches = 319;
const real = Date.now; Date.now = () => real() + 10 * 60 * 1000; // pasaron 10 min: el dato guardado ya está viejo
const viejo = ocupacionEnCache(desde, desde, hasta);
ok('el dato viejo se entrega al instante (no espera a la hoja)', viejo?.nochesReservadasRango === 29);
await pausa(300);
Date.now = real;
ok('y por detrás se refresca: la siguiente lectura ya trae 319', ocupacionEnCache(desde, desde, hasta)?.nochesReservadasRango === 319, JSON.stringify(ocupacionEnCache(desde, desde, hasta)));

console.log('Las vistas fijas incluyen el año siguiente');
pedidos.length = 0;
await refrescarVistas();
const meses = new Set(pedidos.filter((p) => String(p).startsWith(`${anioSig}-`)));
// Enero ya estaba al día (acabamos de refrescarlo) y no se vuelve a pedir: los otros 11 meses sí.
ok('refrescarVistas pide los demás meses del año siguiente (11 + enero ya fresco)', meses.size >= 11, `${meses.size} meses: ${[...meses].slice(0, 3).join(', ')}`);

libro.close(); console.log(fallos ? `\n❌ ${fallos}` : '\n✅ Todo bien'); process.exit(fallos ? 1 : 0);
