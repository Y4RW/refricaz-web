# Datos importantes de REFRICAZ

## Firebase

- Proyecto: `refricaz-250ea`
- Hosting: se publica con Firebase Hosting.
- Productos: Firestore, coleccion `productos`
- Clientes y roles: Firebase Authentication y Firestore, coleccion `clientes`
- Pedidos: Firestore, coleccion `pedidos`
- Imagenes: Firebase Storage, carpeta `productos/`
- Metricas: Firestore, coleccion `metricas`
- Logs de correo: Firestore, coleccion `mailLogs`

## Cuenta de envio de tickets

- Correo remitente: `rafa36gon@gmail.com`
- La funcion usa el secreto `GMAIL_APP_PASSWORD`.
- No uses tu contrasena normal de Gmail. Debes crear una contrasena de aplicacion en Google.

## Comandos de despliegue

```powershell
npm install -g firebase-tools
firebase login
firebase use refricaz-250ea
firebase functions:secrets:set GMAIL_APP_PASSWORD
firebase deploy --only hosting,functions,firestore:rules,storage
```

## Requisitos en Firebase Console

- Activar Authentication con proveedor `Email/Password`.
- El administrador entra desde el login normal. Para dar acceso, asigna `rol: "admin"` en el documento `clientes/{uid}` o desde el panel de Usuarios cuando ya exista un admin.
- La cuenta `admin@refricaz.com` queda como acceso inicial de respaldo; despues puedes otorgar o quitar roles desde la pagina.
- Activar Firestore Database.
- Activar Storage.
- Si usas Cloud Functions para enviar correo, el proyecto debe estar en plan Blaze.
