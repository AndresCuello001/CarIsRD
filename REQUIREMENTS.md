# Requisitos refinados — CarIs RD

## 1. Visión del producto
CarIs RD es una plataforma de historial vehicular orientada al mercado dominicano. Su propósito es reducir la asimetría de información en la compraventa de vehículos usados mediante expedientes cronológicos, registros verificables y una API preparada para futuras integraciones.

## 2. Propuesta de valor
- Permitir que un comprador detecte reclamaciones, incidentes, inconsistencias de kilometraje y mantenimientos antes de negociar.
- Dar al propietario un expediente organizado que aumente la confianza y el valor de reventa.
- Crear un canal de integración para talleres, aseguradoras, dealers y entidades públicas.
- Convertir registros dispersos en una línea de tiempo fácil de comprender y auditar.

## 3. Personas y necesidades
### Comprador
Necesita buscar por placa o VIN, identificar señales de riesgo y comprender la procedencia de cada registro.

### Propietario
Necesita registrar el vehículo, mantener su expediente actualizado y demostrar mantenimiento responsable.

### Proveedor verificado
Talleres, aseguradoras e inspectores necesitan registrar eventos con identidad, fecha, kilometraje, costo y evidencia.

### Administrador
Necesita revisar fuentes, resolver disputas, controlar duplicados y mantener trazabilidad de cambios.

## 4. Alcance funcional implementado
### EP-01 — Gestión de vehículos
- RF-01: registrar placa, VIN, marca, modelo, año, color, kilometraje y propietario.
- RF-02: normalizar placa y VIN a mayúsculas.
- RF-03: exigir VIN de 17 caracteres.
- RF-04: impedir placas y VIN duplicados.
- RF-05: crear un evento inicial de registro al crear el vehículo.

### EP-02 — Consulta y búsqueda
- RF-06: listar expedientes por fecha de actualización.
- RF-07: buscar parcialmente por placa, VIN, marca o modelo.
- RF-08: abrir un expediente individual con datos generales y línea de tiempo.
- RF-09: diferenciar visualmente vehículos y registros verificados o pendientes.

### EP-03 — Historial vehicular
- RF-10: registrar mantenimiento, inspección, seguro, reclamación, incidente, registro o cambio de propietario.
- RF-11: almacenar título, descripción, fecha, proveedor, kilometraje, costo y estado de verificación.
- RF-12: impedir eventos con fecha futura.
- RF-13: impedir retrocesos de kilometraje respecto al valor actual.
- RF-14: actualizar el kilometraje y la fecha de modificación del expediente.

### EP-04 — Operación y API
- RF-15: mostrar cantidad de vehículos, verificados, incidentes y registros.
- RF-16: mostrar actividad reciente.
- RF-17: exponer endpoints REST para health, dashboard, búsqueda, detalle, creación y eventos.
- RF-18: devolver errores de validación con Problem Details y conflictos con HTTP 409.

## 5. Reglas de negocio
- RN-01: placa y VIN son identificadores únicos dentro del sistema.
- RN-02: el año permitido está entre 1950 y el año próximo.
- RN-03: el kilometraje nunca puede ser negativo ni disminuir.
- RN-04: un registro puede existir como pendiente, pero solo una fuente confiable debe marcarlo como verificado en producción.
- RN-05: una operación inválida no modifica el archivo de datos.

## 6. Requisitos no funcionales
- RNF-01: primer arranque con datos de demostración y sin infraestructura externa.
- RNF-02: interfaz responsive desde 320 px y navegación funcional por teclado.
- RNF-03: API y SPA servidas desde un único proceso .NET.
- RNF-04: persistencia serializada mediante exclusión mutua y reemplazo atómico del archivo.
- RNF-05: enums enviados y recibidos como nombres legibles, no como números.
- RNF-06: health check disponible para contenedores y CI.
- RNF-07: estructura separada en dominio, infraestructura, API y presentación.
- RNF-08: Dockerfile multi-stage y workflow de compilación.

## 7. Endpoints implementados
| Método | Ruta | Resultado |
|---|---|---|
| GET | `/api/health` | Estado del servicio |
| GET | `/api/dashboard` | Métricas y actividad reciente |
| GET | `/api/vehicles?query=` | Búsqueda de expedientes |
| GET | `/api/vehicles/{id}` | Detalle completo |
| POST | `/api/vehicles` | Crear vehículo |
| POST | `/api/vehicles/{id}/events` | Agregar evento |

## 8. Criterios de aceptación prioritarios
- Dado un VIN válido no registrado, al guardar aparece inmediatamente en el listado y posee un evento inicial.
- Dada una placa existente, un segundo registro responde 409 y no crea duplicados.
- Dado un vehículo con 100,000 km, un evento de 99,999 km es rechazado.
- Dado un término parcial, la búsqueda devuelve únicamente coincidencias relevantes.
- Dado un evento válido, el dashboard y la línea de tiempo reflejan el cambio después de guardar.

## 9. Fuera del MVP
Autenticación, roles, carga documental, integraciones gubernamentales, pagos, firma digital, multiempresa, disputas, auditoría inmutable y base de datos relacional.

## 10. Roadmap de producto
1. Migrar persistencia a PostgreSQL con EF Core y migraciones.
2. Incorporar autenticación, organizaciones y proveedores verificados.
3. Añadir evidencias, hash de documentos y bitácora de auditoría.
4. Crear planes de pago por consulta, suscripción e integración B2B.
5. Integrar aseguradoras, talleres, dealers y fuentes autorizadas.
