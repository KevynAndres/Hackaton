# Base de datos SIGIRT

El repositorio contiene el prototipo de interfaz, pero aun no incluye backend Flask ni modelos/migraciones SQLAlchemy. `schema.sql` establece el esquema inicial de PostgreSQL a partir de los documentos de analisis y arquitectura.

## Crear el esquema

Crea primero una base PostgreSQL vacia y ejecuta desde la raiz del repositorio:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f inventario_app/database/schema.sql
```

El archivo crea tablas, indices, vistas, reglas de integridad, roles/permisos iniciales y las ubicaciones Centro de Acopio, ambientes 608/609 y Taller de Redes. No crea una cuenta de administrador ni guarda contrasenas en texto plano; la aplicacion debe generar `password_hash` con Werkzeug.

## Modelo y reglas aplicadas

- El codigo, serial y codigo de dispositivo no se duplican (comparacion sin distinguir mayusculas/minusculas); nombre y categoria son obligatorios.
- Las existencias se guardan por elemento y ubicacion. `inventory_availability` presenta el saldo disponible.
- Los ingresos y salidas se registran en `inventory_movements`; una salida, prestamo o traslado que exceda el saldo falla y revierte la transaccion.
- Al crear un detalle de prestamo, el trigger genera el movimiento de salida y descuenta existencias. Las devoluciones parciales se guardan como eventos independientes, aumentan el saldo y no pueden superar lo pendiente.
- `loan_status` calcula los estados `PENDING`, `PARTIAL` y `RETURNED`; no se mantiene un estado duplicado que pueda quedar desactualizado.
- El libro de movimientos y las devoluciones son inmutables. Para corregir una operacion se registra un movimiento compensatorio y se conserva la auditoria.
- `inventory_incidents` conserva danos, perdidas y novedades. Para descontar unidades perdidas, registrar ademas una salida de inventario con el motivo correspondiente, dentro de la misma transaccion.
- Las modificaciones de movimientos/saldos relacionados deben ejecutarse en una transaccion. Los triggers garantizan que un fallo al actualizar el saldo no deje el movimiento registrado a medias.

## Uso desde Flask

Configura `DATABASE_URL` fuera del repositorio y conecta SQLAlchemy con PostgreSQL (Psycopg). Las operaciones de ingreso/salida se realizan insertando el movimiento correspondiente. Para un prestamo, crea `loans` y sus `loan_items` en la misma transaccion; el trigger de cada detalle crea automaticamente el movimiento `LOAN`. Para una devolucion, inserta `loan_returns`; el trigger valida cantidades pendientes, crea el movimiento `RETURN` y actualiza el saldo. No actualices directamente `inventory_balances` ni `inventory_movements`.

Los roles iniciales reflejan los cuatro perfiles del prototipo web. El documento de arquitectura menciona tres roles y deja pendiente la matriz exacta de permisos; por eso la asignacion insertada es una propuesta inicial que debe confirmarse antes de habilitar autorizacion en produccion. La aplicacion debe verificar permisos en el backend.
