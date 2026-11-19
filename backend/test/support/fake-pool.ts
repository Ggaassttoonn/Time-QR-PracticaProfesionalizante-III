import { randomUUID } from 'crypto';
import * as bcrypt from 'bcryptjs';
import { Evento, Usuario } from '../../src/common/domain.types';

type Row = Record<string, unknown>;

const HORA_MS = 60 * 60 * 1000;

function normalizar(sql: string): string {
  return sql.replace(/\s+/g, ' ').trim();
}

/**
 * Mapea los parametros posicionales de un INSERT a las columnas declaradas en
 * el SQL. Asi el FakePool sigue funcionando cuando se agregan columnas nuevas
 * (por ejemplo `evento_id` en estacionamientos) sin reescribir cada handler.
 */
function filaDeInsert(sql: string, params: unknown[]): Row {
  const declaracion = sql.match(/INSERT INTO [\w."]+ \(([^)]+)\)/i);
  const fila: Row = {};
  if (declaracion) {
    declaracion[1].split(',').forEach((columna, indice) => {
      fila[columna.trim()] = params[indice] ?? null;
    });
  }
  return fila;
}

/** Divide una clausula WHERE en condiciones unidas por AND de nivel superior. */
function separarPorAnd(condiciones: string): string[] {
  const partes: string[] = [];
  let actual = '';
  let profundidad = 0;

  for (const caracter of condiciones) {
    if (caracter === '(') profundidad++;
    if (caracter === ')') profundidad--;

    if (caracter === ' ' && profundidad === 0 && actual.endsWith(' AND')) {
      partes.push(actual.slice(0, -' AND'.length));
      actual = '';
      continue;
    }
    actual += caracter;
  }
  if (actual) partes.push(actual);

  return partes.map((p) => p.trim()).filter(Boolean);
}

/**
 * Evalua las condiciones que arman los repositorios: `col = $n` y el grupo
 * `(col = $n OR col = $m)` que usa el listado de eventos para el organizador.
 */
function cumple(fila: Row, condiciones: string, params: unknown[]): boolean {
  const literal = (texto: string) => {
    if (texto === 'true') return true;
    if (texto === 'false') return false;
    return texto.replace(/^'(.*)'$/, '$1');
  };

  const igualdad = (texto: string) => {
    const conParam = texto.match(/^(\w+) = \$(\d+)$/);
    if (conParam) {
      return fila[conParam[1]] === params[Number(conParam[2]) - 1];
    }
    const conLiteral = texto.match(/^(\w+) = (.+)$/);
    if (conLiteral) {
      return fila[conLiteral[1]] === literal(conLiteral[2]);
    }
    return true;
  };

  return separarPorAnd(condiciones).every((condicion) => {
    const grupo = condicion.match(/^\((.+)\)$/);
    if (grupo) {
      return grupo[1]
        .split(' OR ')
        .some((alternativa) => igualdad(alternativa.trim()));
    }
    return igualdad(condicion);
  });
}

/**
 * Pool de PostgreSQL falso, en memoria, que implementa las consultas que usan
 * los repositorios reales. Permite correr los tests e2e de la API sin levantar
 * la base de datos, manteniendo los repositorios y las reglas de negocio reales.
 *
 * Si alguna consulta no esta implementada se lanza un error, para que un cambio
 * en el SQL no pase inadvertido.
 */
export class FakePool {
  readonly usuarios: Row[] = [];
  readonly eventos: Row[] = [];
  readonly entradas: Row[] = [];
  readonly accesos: Row[] = [];
  readonly sesiones_qr: Row[] = [];
  readonly tokens_recuperacion: Row[] = [];
  readonly refresh_tokens: Row[] = [];
  readonly catering: Row[] = [];
  readonly estacionamientos: Row[] = [];
  readonly pagos: Row[] = [];

  async connect() {
    return {
      query: (text: string, params?: unknown[]) => this.query(text, params),
      release: () => undefined,
    };
  }

  async query(text: string, params: unknown[] = []): Promise<{ rows: Row[] }> {
    const sql = normalizar(text);
    const p = params;

    if (
      /^(BEGIN|COMMIT|ROLLBACK)$/.test(sql) ||
      sql.startsWith('ALTER TABLE ') ||
      sql.startsWith('CREATE TABLE ') ||
      sql.startsWith('CREATE INDEX ')
    ) {
      return { rows: [] };
    }

    if (sql.startsWith('INSERT INTO refresh_tokens')) {
      const rt: Row = {
        id: randomUUID(),
        usuario_id: p[0],
        token_hash: p[1],
        revocado: false,
        expires_at: p[2],
        created_at: new Date(),
      };
      this.refresh_tokens.push(rt);
      return { rows: [rt] };
    }
    if (sql.startsWith('UPDATE refresh_tokens SET revocado = true')) {
      if (sql.includes('WHERE token_hash = $1')) {
        const rt = this.refresh_tokens.find((r) => r.token_hash === p[0]);
        if (rt) rt.revocado = true;
        return { rows: rt ? [rt] : [] };
      }
      if (sql.includes('WHERE usuario_id = $1')) {
        for (const rt of this.refresh_tokens) {
          if (rt.usuario_id === p[0] && rt.revocado === false) {
            rt.revocado = true;
          }
        }
        return { rows: [] };
      }
    }
    if (sql.startsWith('SELECT') && sql.includes('FROM refresh_tokens')) {
      const rt = this.refresh_tokens.find((r) => r.token_hash === p[0]);
      return { rows: rt ? [rt] : [] };
    }

    if (sql.startsWith('INSERT INTO usuarios')) {
      return { rows: [this.insertUsuario(p)] };
    }
    if (sql.startsWith('UPDATE usuarios SET rol')) {
      const user = this.usuarios.find(
        (u) => u.id === p[1] && u.activo === true,
      );
      if (user) user.rol = p[0];
      return { rows: user ? [user] : [] };
    }
    if (sql.startsWith('UPDATE usuarios SET password_hash')) {
      const user = this.usuarios.find(
        (u) => u.id === p[1] && u.activo === true,
      );
      if (user) user.password_hash = p[0];
      return { rows: user ? [user] : [] };
    }
    if (sql.startsWith('SELECT') && sql.includes('FROM usuarios')) {
      return { rows: this.consultaUsuarios(sql, p) };
    }

    if (sql.startsWith('INSERT INTO tokens_recuperacion')) {
      const token: Row = {
        id: randomUUID(),
        usuario_id: p[0],
        token: p[1],
        usado: false,
        expires_at: p[2],
        created_at: new Date(),
      };
      this.tokens_recuperacion.push(token);
      return { rows: [token] };
    }
    if (sql.startsWith('UPDATE tokens_recuperacion SET usado = true')) {
      if (sql.includes('WHERE token = $1')) {
        const token = this.tokens_recuperacion.find((t) => t.token === p[0]);
        if (token) token.usado = true;
        return { rows: token ? [token] : [] };
      }
      if (sql.includes('WHERE usuario_id = $1')) {
        for (const token of this.tokens_recuperacion) {
          if (token.usuario_id === p[0] && token.usado === false) {
            token.usado = true;
          }
        }
        return { rows: [] };
      }
    }
    if (sql.startsWith('SELECT') && sql.includes('FROM tokens_recuperacion')) {
      const token = this.tokens_recuperacion.find((t) => t.token === p[0]);
      return { rows: token ? [token] : [] };
    }

    if (sql.startsWith('INSERT INTO catering')) {
      return { rows: [this.insertCatering(p)] };
    }
    if (sql.startsWith('UPDATE catering SET')) {
      const item = this.updateCatering(sql, p);
      return { rows: item ? [item] : [] };
    }
    if (sql.startsWith('DELETE FROM catering')) {
      const index = this.catering.findIndex((c) => c.id === p[0]);
      if (index === -1) return { rows: [] };
      const [eliminado] = this.catering.splice(index, 1);
      return { rows: [{ id: eliminado.id }] };
    }
    if (sql.startsWith('SELECT') && sql.includes('FROM catering')) {
      return { rows: this.consultaCatering(sql, p) };
    }

    if (sql.startsWith('INSERT INTO estacionamientos')) {
      return { rows: [this.insertEstacionamiento(sql, p)] };
    }
    if (sql.startsWith('UPDATE estacionamientos SET')) {
      const item = this.updateEstacionamiento(sql, p);
      return { rows: item ? [item] : [] };
    }
    if (sql.startsWith('DELETE FROM estacionamientos')) {
      const index = this.estacionamientos.findIndex((e) => e.id === p[0]);
      if (index === -1) return { rows: [] };
      const [eliminado] = this.estacionamientos.splice(index, 1);
      return { rows: [{ id: eliminado.id }] };
    }
    if (sql.startsWith('SELECT') && sql.includes('FROM estacionamientos')) {
      return { rows: this.consultaEstacionamientos(sql, p) };
    }

    if (sql.startsWith('INSERT INTO pagos')) {
      return { rows: [this.insertPago(p)] };
    }
    if (sql.startsWith('INSERT INTO webhook_notificaciones')) {
      return { rows: [{ id: 'wh-1' }] };
    }
    if (sql.startsWith('UPDATE webhook_notificaciones')) {
      return { rows: [] };
    }
    if (sql.startsWith('UPDATE pagos SET mp_preference_id')) {
      const pago = this.pagos.find((x) => x.id === p[1]);
      if (pago) pago.mp_preference_id = p[0];
      return { rows: pago ? [pago] : [] };
    }
    if (sql.startsWith('UPDATE pagos SET')) {
      const id = p[p.length - 1];
      const pago = this.pagos.find(
        (x) => x.id === id && x.estado === 'pendiente',
      );
      if (!pago) return { rows: [] };
      if (sql.includes("estado = 'aprobado'")) {
        pago.estado = 'aprobado';
        pago.entrada_id = p[0];
        pago.mp_payment_id = p[1];
        pago.detalle = null;
      } else if (sql.includes("estado = 'rechazado'")) {
        pago.estado = 'rechazado';
        pago.mp_payment_id = p[0];
        pago.detalle = p[1];
      }
      return { rows: [pago] };
    }
    if (sql.startsWith('SELECT') && sql.includes('FROM pagos')) {
      if (sql.includes('WHERE id = $1')) {
        const pago = this.pagos.find((x) => x.id === p[0]);
        return { rows: pago ? [pago] : [] };
      }
      if (sql.includes('WHERE mp_payment_id = $1')) {
        const pago = this.pagos.find((x) => x.mp_payment_id === p[0]);
        return { rows: pago ? [pago] : [] };
      }
      return { rows: [...this.pagos] };
    }

    if (sql.startsWith('INSERT INTO eventos')) {
      return { rows: [this.insertEvento(sql, p)] };
    }
    if (sql.startsWith('UPDATE eventos SET estado')) {
      const evento = this.eventos.find((e) => e.id === p[1]);
      if (evento) evento.estado = p[0];
      return { rows: evento ? [evento] : [] };
    }
    if (sql.includes('entradas_disponibles = entradas_disponibles - 1')) {
      const evento = this.eventos.find((e) => e.id === p[0]);
      if (evento)
        evento.entradas_disponibles = Number(evento.entradas_disponibles) - 1;
      return { rows: evento ? [evento] : [] };
    }
    if (sql.includes('entradas_disponibles = entradas_disponibles + 1')) {
      const evento = this.eventos.find((e) => e.id === p[0]);
      if (evento)
        evento.entradas_disponibles = Number(evento.entradas_disponibles) + 1;
      return { rows: evento ? [evento] : [] };
    }
    if (sql.startsWith('UPDATE eventos SET')) {
      const evento = this.updateEvento(sql, p);
      return { rows: evento ? [evento] : [] };
    }
    if (sql.startsWith('DELETE FROM eventos')) {
      const index = this.eventos.findIndex((e) => e.id === p[0]);
      if (index === -1) return { rows: [] };
      const [eliminado] = this.eventos.splice(index, 1);
      return { rows: [eliminado] };
    }
    // Antes que el chequeo de eventos: el listado de entradas trae un
    // subquery "FROM eventos" y debe despacharse a esta tabla.
    if (sql.startsWith('SELECT') && sql.includes('FROM entradas')) {
      return { rows: this.consultaEntradas(sql, p) };
    }
    if (sql.startsWith('SELECT') && sql.includes('FROM eventos')) {
      return { rows: this.consultaEventos(sql, p) };
    }

    if (sql.startsWith('INSERT INTO accesos')) {
      // resultado y detalle llegan como literales en el VALUES, no como params
      const literales =
        sql
          .slice(sql.indexOf('VALUES'))
          .match(/'([^']*)'/g)
          ?.map((valor) => valor.slice(1, -1)) ?? [];
      const acceso = {
        id: randomUUID(),
        entrada_id: p[0],
        evento_id: p[1],
        operador_id: p[2],
        resultado: literales[0],
        detalle: literales[1] ?? null,
        created_at: new Date(),
      };
      this.accesos.push(acceso);
      return { rows: [] };
    }
    if (sql.startsWith('INSERT INTO entradas')) {
      return { rows: [this.insertEntrada(p)] };
    }
    if (sql.startsWith('UPDATE entradas SET status')) {
      const entrada = this.updateEntrada(sql, p);
      return { rows: entrada ? [entrada] : [] };
    }

    if (sql.startsWith('INSERT INTO sesiones_qr')) {
      return { rows: [this.insertSesionQr(p)] };
    }
    if (sql.startsWith('UPDATE sesiones_qr SET status =')) {
      // Consumo (un solo uso): ... SET status = 'expired' WHERE id AND token AND status = 'approved'
      if (sql.includes('WHERE id = $1 AND token = $2')) {
        const sesion = this.sesiones_qr.find(
          (s) => s.id === p[0] && s.token === p[1] && s.status === 'approved',
        );
        if (sesion) sesion.status = 'expired';
        return { rows: sesion ? [sesion] : [] };
      }
      if (sql.includes("'approved'")) {
        const sesion = this.sesiones_qr.find(
          (s) =>
            s.id === p[1] &&
            s.token === p[2] &&
            s.status === 'pending' &&
            new Date(s.expires_at as string) > new Date(),
        );
        if (sesion) {
          sesion.status = 'approved';
          sesion.usuario_id = p[0];
        }
        return { rows: sesion ? [sesion] : [] };
      }
      const sesion = this.sesiones_qr.find((s) => s.id === p[0]);
      if (sesion) sesion.status = 'expired';
      return { rows: [] };
    }
    if (sql.startsWith('SELECT') && sql.includes('FROM sesiones_qr')) {
      const sesion = this.sesiones_qr.find((s) => s.id === p[0]) ?? null;
      if (
        sesion &&
        sesion.status === 'pending' &&
        new Date() > new Date(sesion.expires_at as string)
      ) {
        sesion.status = 'expired';
      }
      return { rows: sesion ? [sesion] : [] };
    }

    throw new Error(`FakePool: consulta no implementada -> ${sql}`);
  }

  private insertCatering(p: unknown[]): Row {
    const now = new Date();
    const item: Row = {
      id: randomUUID(),
      evento_id: p[0],
      categoria: p[1],
      nombre: p[2],
      descripcion: p[3] ?? null,
      precio: p[4],
      activo: p[5] === null || p[5] === undefined ? true : p[5],
      created_at: now,
      updated_at: now,
    };
    this.catering.push(item);
    return item;
  }

  private updateCatering(sql: string, p: unknown[]): Row | null {
    const id = p[p.length - 1];
    const item = this.catering.find((c) => c.id === id);
    if (!item) return null;

    for (const [, columna, indice] of sql.matchAll(/(\w+) = \$(\d+)/g)) {
      item[columna] = p[Number(indice) - 1];
    }
    item.updated_at = new Date();
    return item;
  }

  /** Junta un item de catering con los datos de su evento para evaluar el filtro del catalogo. */
  private filaConEvento(item: Row): Row {
    const evento = this.eventos.find((e) => e.id === item.evento_id);
    return {
      ...item,
      estado: evento?.estado,
      organizador_id: evento?.organizador_id,
    };
  }

  private consultaCatering(sql: string, p: unknown[]): Row[] {
    if (sql.includes('WHERE id = $1')) {
      const item = this.catering.find((c) => c.id === p[0]);
      return item ? [item] : [];
    }

    // Listado por evento: WHERE evento_id = $1 [AND activo = true]
    if (!sql.includes('JOIN')) {
      const incluirInactivos = !sql.includes('AND activo = true');
      const items = this.catering.filter(
        (c) => c.evento_id === p[0] && (incluirInactivos || c.activo === true),
      );
      return [...items].sort((a, b) =>
        `${String(a.categoria)} ${String(a.nombre)}`.localeCompare(
          `${String(b.categoria)} ${String(b.nombre)}`,
        ),
      );
    }

    // Catalogo: SELECT catering.* FROM catering JOIN eventos ... WHERE ...
    const condiciones = sql
      .slice(sql.indexOf('WHERE') + 5, sql.indexOf('ORDER BY'))
      .replace(/\b(catering|eventos)\./g, '');
    const items = this.catering.filter((c) =>
      cumple(this.filaConEvento(c), condiciones, p),
    );

    return [...items].sort(
      (a, b) =>
        (b.created_at as Date).getTime() - (a.created_at as Date).getTime(),
    );
  }

  private insertEstacionamiento(sql: string, p: unknown[]): Row {
    const now = new Date();
    const item = filaDeInsert(sql, p);
    item.id = randomUUID();
    item.ocupados = item.ocupados ?? 0;
    item.precio = item.precio ?? 0;
    item.estado = item.estado ?? 'disponible';
    item.created_at = now;
    item.updated_at = now;
    this.estacionamientos.push(item);
    return item;
  }

  private updateEstacionamiento(sql: string, p: unknown[]): Row | null {
    const id = p[p.length - 1];
    const item = this.estacionamientos.find((e) => e.id === id);
    if (!item) return null;

    for (const [, columna, indice] of sql.matchAll(/(\w+) = \$(\d+)/g)) {
      if (columna === 'id') continue;
      item[columna] = p[Number(indice) - 1];
    }
    item.updated_at = new Date();
    return item;
  }

  private consultaEstacionamientos(sql: string, p: unknown[]): Row[] {
    if (sql.includes('WHERE id = $1')) {
      const item = this.estacionamientos.find((e) => e.id === p[0]);
      return item ? [item] : [];
    }

    let items = [...this.estacionamientos];

    const filtroEstado = sql.match(/estado = \$(\d+)/);
    if (filtroEstado) {
      const estado = p[Number(filtroEstado[1]) - 1];
      items = items.filter((e) => e.estado === estado);
    }

    const filtroBusqueda = sql.match(/ILIKE \$(\d+)/);
    if (filtroBusqueda) {
      const valor: unknown = p[Number(filtroBusqueda[1]) - 1];
      const patron =
        typeof valor === 'string' ? valor.replace(/%/g, '').toLowerCase() : '';
      if (patron) {
        items = items.filter(
          (e) =>
            String(e.nombre).toLowerCase().includes(patron) ||
            String(e.lugar).toLowerCase().includes(patron),
        );
      }
    }

    return items.sort((a, b) =>
      String(a.nombre).localeCompare(String(b.nombre)),
    );
  }

  private consultaUsuarios(sql: string, p: unknown[]): Row[] {
    const activos = this.usuarios.filter((u) => u.activo === true);

    if (sql.includes('WHERE email = $1')) {
      const user = activos.find((u) => u.email === String(p[0]).toLowerCase());
      return user ? [user] : [];
    }
    if (sql.includes('WHERE id = $1')) {
      const user = activos.find((u) => u.id === p[0]);
      return user ? [user] : [];
    }
    const filtro = sql.match(/rol = \$(\d+)/);
    const filtrados = filtro
      ? activos.filter((u) => u.rol === p[Number(filtro[1]) - 1])
      : activos;
    return [...filtrados].sort(
      (a, b) =>
        (b.created_at as Date).getTime() - (a.created_at as Date).getTime(),
    );
  }

  private insertUsuario(p: unknown[]): Row {
    const user: Row = {
      id: randomUUID(),
      email: String(p[0]).toLowerCase(),
      password_hash: p[1],
      nombre: p[2],
      rol: p[3],
      activo: true,
      created_at: new Date(),
      updated_at: new Date(),
    };
    this.usuarios.push(user);
    return user;
  }

  private insertEvento(sql: string, p: unknown[]): Row {
    const evento = filaDeInsert(sql, p);
    evento.id = randomUUID();
    evento.descripcion = evento.descripcion ?? null;
    evento.direccion = evento.direccion ?? null;
    evento.fecha_hora = evento.fecha_hora ?? null;
    evento.imagen_url = evento.imagen_url ?? null;
    evento.ticket_imagen_url = evento.ticket_imagen_url ?? null;
    evento.precio = evento.precio ?? 0;
    evento.tiene_catering = evento.tiene_catering ?? false;
    evento.tiene_estacionamiento = evento.tiene_estacionamiento ?? false;
    evento.entradas_disponibles = evento.entradas_disponibles ?? 0;
    // La API devuelve el aforo como alias de entradas_disponibles.
    evento.aforo = evento.entradas_disponibles;
    evento.estado = evento.estado ?? 'borrador';
    evento.created_at = new Date();
    evento.updated_at = new Date();
    this.eventos.push(evento);
    return evento;
  }

  private updateEvento(sql: string, p: unknown[]): Row | null {
    const id = p[p.length - 1];
    const evento = this.eventos.find((e) => e.id === id);
    if (!evento) return null;

    for (const [, columna, indice] of sql.matchAll(/(\w+) = \$(\d+)/g)) {
      evento[columna] = p[Number(indice) - 1];
      if (columna === 'entradas_disponibles')
        evento.aforo = p[Number(indice) - 1];
    }
    evento.updated_at = new Date();
    return evento;
  }

  private insertPago(p: unknown[]): Row {
    const pago: Row = {
      id: randomUUID(),
      concepto: p[0],
      referencia_id: p[1],
      evento_id: p[2],
      usuario_id: p[3],
      monto: p[4],
      estado: 'pendiente',
      entrada_id: null,
      mp_preference_id: null,
      mp_payment_id: null,
      detalle: null,
      created_at: new Date(),
      updated_at: new Date(),
    };
    this.pagos.push(pago);
    return pago;
  }

  private insertEntrada(p: unknown[]): Row {
    const ttlHoras = Number(p[2] ?? 24);
    const entrada: Row = {
      id: randomUUID(),
      token: randomUUID(),
      evento_id: p[0],
      titular_id: p[1],
      status: 'valida',
      created_at: new Date(),
      expires_at: new Date(Date.now() + ttlHoras * HORA_MS),
      used_at: null,
    };
    this.entradas.push(entrada);
    return entrada;
  }

  private updateEntrada(sql: string, p: unknown[]): Row | null {
    const entrada = this.entradas.find((e) => e.id === p[0]);
    if (!entrada) return null;
    if (sql.includes('used_at')) {
      entrada.status = 'usada';
      entrada.used_at = new Date();
    } else {
      entrada.status = 'expirada';
    }
    return entrada;
  }

  private consultaEventos(sql: string, p: unknown[]): Row[] {
    if (sql.includes('FROM eventos WHERE id = $1')) {
      const evento = this.eventos.find((e) => e.id === p[0]);
      return evento ? [evento] : [];
    }
    if (sql.includes('COUNT(*)::text')) {
      const count = this.entradas.filter((e) => e.evento_id === p[0]).length;
      return [{ count: String(count) }];
    }

    const condiciones = sql.includes('WHERE')
      ? sql.slice(sql.indexOf('WHERE') + 5, sql.indexOf('ORDER BY'))
      : '';
    const eventos = this.eventos.filter((evento) =>
      cumple(evento, condiciones, p),
    );

    return eventos.sort(
      (a, b) =>
        new Date(a.fecha_hora as string).getTime() -
        new Date(b.fecha_hora as string).getTime(),
    );
  }

  private consultaEntradas(sql: string, p: unknown[]): Row[] {
    if (sql.includes('WHERE token = $1')) {
      const entrada = this.entradas.find((e) => e.token === p[0]);
      return entrada ? [entrada] : [];
    }
    if (sql.includes('WHERE id = $1')) {
      const entrada = this.entradas.find((e) => e.id === p[0]);
      return entrada ? [entrada] : [];
    }
    if (sql.includes('COUNT(*)::int AS emitidas')) {
      const delEvento = this.entradas.filter((e) => e.evento_id === p[0]);
      return [
        {
          emitidas: delEvento.length,
          validas: delEvento.filter((e) => e.status === 'valida').length,
          usadas: delEvento.filter((e) => e.status === 'usada').length,
          expiradas: delEvento.filter((e) => e.status === 'expirada').length,
        },
      ];
    }
    if (sql.includes('COUNT(*)::text')) {
      const count = this.entradas.filter((e) => e.evento_id === p[0]).length;
      return [{ count: String(count) }];
    }

    let condiciones = sql.includes('WHERE')
      ? sql.slice(sql.indexOf('WHERE') + 5, sql.indexOf('ORDER BY'))
      : '';

    // Filtro del listado por organizador: evento_id IN (SELECT id FROM eventos WHERE organizador_id = $n)
    const filtroOrganizador = condiciones.match(
      /evento_id IN \(SELECT id FROM eventos WHERE organizador_id = \$(\d+)\)/,
    );
    let organizadorIds: string[] | null = null;
    if (filtroOrganizador) {
      condiciones = condiciones.replace(filtroOrganizador[0], 'TRUE');
      const organizador = p[Number(filtroOrganizador[1]) - 1];
      organizadorIds = this.eventos
        .filter((e) => e.organizador_id === organizador)
        .map((e) => String(e.id));
    }

    let entradas = this.entradas.filter((entrada) =>
      cumple(entrada, condiciones, p),
    );
    if (organizadorIds) {
      const ids = organizadorIds;
      entradas = entradas.filter((e) => ids.includes(String(e.evento_id)));
    }

    return entradas.sort(
      (a, b) =>
        (b.created_at as Date).getTime() - (a.created_at as Date).getTime(),
    );
  }

  private insertSesionQr(p: unknown[]): Row {
    const ttlMinutos = Number(p[0] ?? 2);
    const sesion: Row = {
      id: randomUUID(),
      token: randomUUID(),
      usuario_id: null,
      status: 'pending',
      created_at: new Date(),
      expires_at: new Date(Date.now() + ttlMinutos * 60 * 1000),
    };
    this.sesiones_qr.push(sesion);
    return sesion;
  }

  async crearUsuario(params: {
    email: string;
    password: string;
    nombre?: string;
    rol?: string;
  }): Promise<Usuario> {
    const { rows } = await this.query(
      'INSERT INTO usuarios (email, password_hash, nombre, rol) VALUES ($1, $2, $3, $4) RETURNING *',
      [
        params.email.toLowerCase(),
        bcrypt.hashSync(params.password, 10),
        params.nombre ?? params.email.split('@')[0],
        params.rol ?? 'participant',
      ],
    );
    return rows[0] as unknown as Usuario;
  }

  async crearEvento(params: {
    organizador_id: string;
    nombre?: string;
    lugar?: string;
    direccion?: string | null;
    fecha_hora?: string;
    aforo?: number;
    estado?: string;
    tiene_catering?: boolean;
    tiene_estacionamiento?: boolean;
  }): Promise<Evento> {
    const { rows } = await this.query(
      `INSERT INTO eventos (organizador_id, nombre, descripcion, lugar, direccion, fecha_hora, entradas_disponibles, imagen_url, ticket_imagen_url, precio, tiene_catering, tiene_estacionamiento)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, COALESCE($11, false), COALESCE($12, false))
       RETURNING *`,
      [
        params.organizador_id,
        params.nombre ?? 'Evento de prueba',
        null,
        params.lugar ?? 'Aula 1',
        params.direccion ?? null,
        new Date(params.fecha_hora ?? '2030-06-01T18:00:00Z'),
        params.aforo ?? 10,
        null,
        null,
        0,
        params.tiene_catering ?? null,
        params.tiene_estacionamiento ?? null,
      ],
    );
    const evento = rows[0];
    evento.estado = params.estado ?? 'borrador';
    return evento as unknown as Evento;
  }

  async crearCatering(params: {
    evento_id: string;
    categoria?: string;
    nombre?: string;
    descripcion?: string | null;
    precio?: number;
    activo?: boolean;
  }): Promise<Row> {
    const { rows } = await this.query(
      'INSERT INTO catering (evento_id, categoria, nombre, descripcion, precio, activo) VALUES ($1, $2, $3, $4, $5, COALESCE($6, true)) RETURNING *',
      [
        params.evento_id,
        params.categoria ?? 'Platos',
        params.nombre ?? 'Item de prueba',
        params.descripcion ?? null,
        params.precio ?? 1000,
        params.activo ?? null,
      ],
    );
    return rows[0];
  }

  async crearEstacionamiento(params: {
    evento_id?: string;
    nombre?: string;
    lugar?: string;
    capacidad?: number;
    ocupados?: number;
    precio?: number;
    estado?: string;
  }): Promise<Row> {
    const { rows } = await this.query(
      "INSERT INTO estacionamientos (evento_id, nombre, lugar, capacidad, ocupados, precio, estado) VALUES ($1, $2, $3, $4, COALESCE($5, 0), COALESCE($6, 0), COALESCE($7, 'disponible')) RETURNING *",
      [
        params.evento_id ?? null,
        params.nombre ?? 'Playa de prueba',
        params.lugar ?? 'Av. Principal 123',
        params.capacidad ?? 100,
        params.ocupados ?? null,
        params.precio ?? 2500,
        params.estado ?? null,
      ],
    );
    return rows[0];
  }
}
