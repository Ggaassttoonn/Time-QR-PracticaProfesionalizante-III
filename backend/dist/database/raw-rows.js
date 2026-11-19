"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.primeraFila = primeraFila;
exports.filaDevuelta = filaDevuelta;
function primeraFila(resultado) {
    const filas = resultado.raw;
    return filas[0] ?? null;
}
function filaDevuelta(resultado) {
    return resultado.raw[0];
}
//# sourceMappingURL=raw-rows.js.map