# Despliegue — CarIsRD

## Opción recomendada para demo
Publica la aplicación como un contenedor Docker en un proveedor que permita:
- desplegar desde un repositorio de GitHub;
- exponer el puerto `8080`;
- configurar HTTPS y un dominio personalizado;
- montar almacenamiento persistente para `App_Data`.

## Validación local con Docker
```bash
docker build -t carisrd .
docker run --rm -p 8080:8080 -v "$(pwd)/App_Data:/app/App_Data" carisrd
```
Abre `http://localhost:8080` y valida `http://localhost:8080/api/health`.

## Variables y persistencia
La imagen ya define `ASPNETCORE_URLS=http://+:8080`. Para conservar los datos entre despliegues, monta un volumen persistente en `/app/App_Data`; el archivo principal será `App_Data/caris.json` dentro del repositorio local.

## Dominio
1. Despliega y confirma el health check.
2. Agrega el dominio en el panel del proveedor.
3. Crea el registro DNS que indique el proveedor.
4. Habilita el certificado TLS administrado.
5. Comprueba navegación, API y persistencia después de una nueva publicación.

## Antes de producción real
El almacenamiento JSON es apropiado para una demostración y un portafolio. Una versión comercial debe incorporar autenticación, autorización, base de datos transaccional, secretos administrados, observabilidad, copias de seguridad, migraciones y políticas de privacidad.
