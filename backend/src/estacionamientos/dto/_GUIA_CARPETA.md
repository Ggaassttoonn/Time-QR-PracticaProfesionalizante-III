# Guía de la carpeta `backend/src/estacionamientos/dto/` (DTOs de Estacionamientos)

## ¿Qué hace esta carpeta?
Define las clases de validación (`class-validator` + `class-transformer`) para dar de alta y modificar playas o sectores de estacionamiento.

## Archivos dentro de esta carpeta
- **`create-estacionamiento.dto.ts`**: Valida `nombre`, `lugar`, `capacidad`, `ocupados`, `precio`, `estado` (`ESTACIONAMIENTO_ESTADOS`), `evento_id` y arreglo `zonas`.
- **`update-estacionamiento.dto.ts`**: Permite actualizar parcialmente cualquiera de los atributos de un estacionamiento existente.
