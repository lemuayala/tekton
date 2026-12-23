// Pascal usa estas dos librerías para exportar el plano a PDF, pero no publican tipos y Pascal no los incluye
// en su paquete. Las declaramos como módulos opacos: no las usamos directo, solo hace falta que compile.
declare module 'pdfkit'
declare module 'blob-stream'
