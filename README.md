# Potential Gift

Cuaderno para anotar ideas de regalos y calcular qué combinaciones encajan en el presupuesto. Las fotos y los registros se quedan en el navegador. No compra ni consulta tiendas.

## Ejecutar en local

```sh
npm install
npm run typecheck
npm run build
python -m http.server 8080 --directory dist
```

Abre http://localhost:8080. Si usas Windows con el lanzador de Python, puedes cambiar `python` por `py`.

- `src/`: lógica e interacciones en TypeScript.
- `public/`: HTML, estilos y recursos de esta demo.

No requiere servidor de datos ni cuentas para probar la interfaz.
