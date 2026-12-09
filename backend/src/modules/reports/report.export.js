// Utilidades de exportacion: CSV con json2csv y PDF con pdfkit.
import PDFDocument from 'pdfkit';
import { Parser } from 'json2csv';

export function generarCSV(filas, columnas) {
  return new Parser({ fields: columnas }).parse(filas);
}

const AVISO = 'Documento confidencial. Contiene datos personales de UniEvents.';
const MARGEN = 40;

function pesoColumna(columna) {
  if (['titulo', 'nombre', 'evento'].includes(columna)) return 3;
  if (['correo', 'fecha'].includes(columna)) return 2;
  return 1;
}

export function generarPDF({ titulo, resumen = [], columnas, filas }) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        layout: columnas.length > 5 ? 'landscape' : 'portrait',
        margin: MARGEN,
      });
      const partes = [];

      doc.on('data', (parte) => partes.push(parte));
      doc.on('end', () => resolve(Buffer.concat(partes)));
      doc.on('error', reject);

      const ancho = doc.page.width - MARGEN * 2;
      const pesoTotal = columnas.reduce((suma, columna) => suma + pesoColumna(columna), 0);
      const anchos = columnas.map((columna) => (pesoColumna(columna) / pesoTotal) * ancho);

      const limiteInferior = doc.page.height - MARGEN - 30;

      doc.font('Helvetica-Bold').fontSize(16).text(titulo, { align: 'center' });
      doc.moveDown(0.3);
      doc.font('Helvetica').fontSize(9).fillColor('#555555').text(`Generado: ${new Date().toISOString()}`, {
        align: 'center',
      });
      doc.moveDown(0.8);

      doc.fillColor('#000000').fontSize(10);
      for (const linea of resumen) {
        doc.text(linea);
      }
      doc.moveDown(0.8);

      const escribrirFila = (valores, negrita) => {
        doc.font(negrita ? 'Helvetica-Bold' : 'Helvetica').fontSize(7.5);
        const alto = Math.max(
          ...valores.map((valor, indice) =>
            doc.heightOfString(String(valor), { width: anchos[indice] - 6 })
          )
        );
        const altoFila = alto + 6;

        if (doc.y + altoFila > limiteInferior) {
          doc.addPage();
        }

        const y = doc.y;
        let x = MARGEN;
        valores.forEach((valor, indice) => {
          doc.text(String(valor), x + 3, y + 3, { width: anchos[indice] - 6 });
          x += anchos[indice];
        });
        doc.y = y + altoFila;
        doc.x = MARGEN;
      };

      escribrirFila(columnas, true);
      doc
        .moveTo(MARGEN, doc.y)
        .lineTo(MARGEN + ancho, doc.y)
        .strokeColor('#999999')
        .stroke();
      doc.moveDown(0.2);

      for (const fila of filas) {
        escribrirFila(
          columnas.map((columna) => fila[columna] ?? ''),
          false
        );
      }

      if (filas.length === 0) {
        doc.font('Helvetica').fontSize(10).text('Sin datos para mostrar.');
      }

      doc.font('Helvetica').fontSize(7).fillColor('#555555').text(AVISO, MARGEN, limiteInferior + 10, {
        width: ancho,
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
