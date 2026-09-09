# Modelo de datos

> En elaboración (Sprint 2). Definir a partir de los RF.

## Diagrama entidad-relación

_(Insertar el DER normalizado. Herramienta sugerida: draw.io / dbdiagram / Mermaid.)_

```mermaid
erDiagram
    ENTIDAD_A ||--o{ ENTIDAD_B : tiene
```

## Diccionario de datos

Por entidad: campo, tipo, obligatoriedad y descripción.

### Entidad: `usuarios`

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| id | ... | Sí | Identificador único |
| ... | ... | ... | ... |

### Entidad: `eventos`

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| ... | ... | ... | ... |

### Entidad: `entradas`

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| ... | ... | ... | ... |

> Nota: el código actual del backend usa almacenamiento en memoria (`backend/app/api/**/_store.ts`). La persistencia definitiva se define junto con este modelo en el Sprint 3.