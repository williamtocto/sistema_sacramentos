import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  DatePicker,
  Modal,
  Segmented,
  Select,
  Space,
  Switch,
  Typography,
  message,
} from 'antd';
import { FilePdfOutlined, PrinterOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import type {
  AvisoMatrimonio,
  Bautizo,
  CertificadoMatrimonioEmitido,
  CertificadoSolteria,
  Comunion,
  ConfiguracionParroquia,
  Confirmacion,
  Defuncion,
  Matrimonio,
  Parroco,
  ParticipanteSacramento,
  PersonaResumen,
} from '../types/sacramentos';
import { buildParrocoOptions, formatParrocoNombre } from './MinistroCelebranteField';

const { Text } = Typography;

export type CertificadoTarget =
  | { tipo: 'BAUTIZO'; record: Bautizo }
  | { tipo: 'COMUNION'; record: Comunion }
  | { tipo: 'CONFIRMACION'; record: Confirmacion }
  | { tipo: 'MATRIMONIO'; record: Matrimonio; formato?: 'ACTA' | 'CERTIFICADO' }
  | { tipo: 'DEFUNCION'; record: Defuncion }
  | { tipo: 'AVISO_MATRIMONIO'; record: AvisoMatrimonio }
  | { tipo: 'CERTIFICADO_SOLTERIA'; record: CertificadoSolteria }
  | { tipo: 'CERTIFICADO_MATRIMONIO'; record: CertificadoMatrimonioEmitido };

interface CertificadoPreviewModalProps {
  target: CertificadoTarget | null;
  onClose: () => void;
  parrocos: Parroco[];
  configParroquia?: ConfiguracionParroquia | null;
}

const MESES_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/**
 * Extrae día, mes (texto) y año directamente de la porción YYYY-MM-DD
 * para evitar desfases de zona horaria (UTC-5) en certificados oficiales.
 */
function parseFechaPartes(fechaIso?: string | null): {
  dia: string;
  mes: string;
  anio: string;
  valida: boolean;
} {
  if (!fechaIso) {
    return { dia: '', mes: '', anio: '', valida: false };
  }
  const match = String(fechaIso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) {
    const d = dayjs(fechaIso);
    if (!d.isValid()) return { dia: '', mes: '', anio: '', valida: false };
    return {
      dia: String(d.date()).padStart(2, '0'),
      mes: MESES_ES[d.month()].toUpperCase(),
      anio: String(d.year()),
      valida: true,
    };
  }
  const anio = match[1];
  const mesIdx = parseInt(match[2], 10) - 1;
  const dia = match[3];
  return {
    dia,
    mes: (MESES_ES[mesIdx] || match[2]).toUpperCase(),
    anio,
    valida: true,
  };
}

function nombrePersona(p?: PersonaResumen | null): string {
  if (!p) return '';
  return `${p.apellidos} ${p.nombres}`.replace(/\s+/g, ' ').trim().toUpperCase();
}

function nombreCelebrante(ministro?: Parroco | null, textoExterno?: string | null): string {
  if (ministro) {
    return `${ministro.nombres} ${ministro.apellidos}`.replace(/\s+/g, ' ').trim().toUpperCase();
  }
  if (textoExterno?.trim()) {
    return textoExterno.trim().toUpperCase();
  }
  return '';
}

function formatListaParticipantes(lista: ParticipanteSacramento[]): string[] {
  if (!lista || lista.length === 0) return [''];
  return lista.map((p) => nombrePersona(p.persona));
}

function getTituloModal(tipo: CertificadoTarget['tipo']): string {
  switch (tipo) {
    case 'BAUTIZO':
      return 'Vista Previa — Fe de Bautismo';
    case 'COMUNION':
      return 'Vista Previa — Certificado de Comunión';
    case 'CONFIRMACION':
      return 'Vista Previa — Certificado de Confirmación';
    case 'MATRIMONIO':
      return 'Vista Previa — Matrimonio Eclesiástico';
    case 'DEFUNCION':
      return 'Vista Previa — Acta de Defunción';
    case 'AVISO_MATRIMONIO':
      return 'Vista Previa — Aviso de Matrimonio';
    case 'CERTIFICADO_SOLTERIA':
      return 'Vista Previa — Certificado de Soltería';
    case 'CERTIFICADO_MATRIMONIO':
      return 'Vista Previa — Certificado de Matrimonio';
  }
}

function getNombreArchivo(target: CertificadoTarget): string {
  switch (target.tipo) {
    case 'BAUTIZO':
      return `Fe_de_Bautismo_${target.record.persona.apellidos}_${target.record.persona.nombres}`;
    case 'COMUNION':
      return `Certificado_Comunion_${target.record.persona.apellidos}_${target.record.persona.nombres}`;
    case 'CONFIRMACION':
      return `Certificado_Confirmacion_${target.record.persona.apellidos}_${target.record.persona.nombres}`;
    case 'MATRIMONIO':
      return `Matrimonio_${target.record.esposo.apellidos}_${target.record.esposa.apellidos}`;
    case 'DEFUNCION':
      return `Acta_Defuncion_${target.record.persona.apellidos}_${target.record.persona.nombres}`;
    case 'AVISO_MATRIMONIO':
      return `Aviso_Matrimonio_${target.record.contrayente}`;
    case 'CERTIFICADO_SOLTERIA':
      return `Certificado_Solteria_${target.record.solicitante}`;
    case 'CERTIFICADO_MATRIMONIO':
      return `Certificado_Matrimonio_${target.record.esposoNombre}_${target.record.esposaNombre}`;
  }
}

/**
 * CSS autocontenido fiel al formato físico impreso oficial de la Parroquia San Pedro de Sayausí:
 * - Sin bordes externos alrededor de la hoja.
 * - Encabezado limpio en una sola línea con el emblema de San Pedro a la derecha.
 * - Recuadro izquierdo redondeado para Libro/Página/Acta y Registro Civil.
 * - Líneas guía finas horizontales estilo acta oficial con datos en Courier New.
 * - Pie de página limpio con SELLO (sin círculo punteado) y firma del PÁRROCO.
 */
const CERTIFICADO_STYLES = `
  .cert-sheet {
    width: 210mm;
    min-height: 280mm;
    margin: 0 auto;
    padding: 16mm 18mm 16mm 18mm;
    background: #ffffff;
    color: #111111;
    font-family: "Times New Roman", Georgia, serif;
    box-sizing: border-box;
    position: relative;
    line-height: 1.4;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  .cert-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 6px;
  }

  .cert-header-placeholder {
    height: 28mm;
    margin-bottom: 6px;
  }

  .cert-header-text {
    flex: 1;
    text-align: center;
  }

  .cert-parish-name {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 16.5pt;
    font-weight: 700;
    color: #111111;
    letter-spacing: 0.2px;
    line-height: 1.15;
    margin: 0;
    white-space: nowrap;
  }

  .cert-diocese {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 12pt;
    font-weight: 700;
    color: #111111;
    letter-spacing: 0.3px;
    margin: 4px 0 3px;
    white-space: nowrap;
  }

  .cert-contact {
    font-family: "Times New Roman", serif;
    font-size: 11pt;
    font-weight: 700;
    color: #111111;
    margin: 0;
    white-space: nowrap;
  }

  .cert-logo {
    width: 82px;
    height: 92px;
    object-fit: contain;
    flex-shrink: 0;
  }

  .cert-top-grid {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    margin-bottom: 14px;
  }

  .cert-margin-box {
    width: 45mm;
    flex-shrink: 0;
    border: 1px solid #333333;
    border-radius: 7px;
    padding: 6px 9px 8px;
    font-size: 9.5pt;
    line-height: 1.45;
  }

  .cert-margin-divider {
    border-top: 1px solid #333333;
    margin: 5px -9px 5px;
  }

  .cert-margin-group-title {
    font-weight: 700;
    font-size: 9pt;
    text-align: center;
    letter-spacing: 0.3px;
    color: #111111;
    margin: 0 0 4px;
  }

  .cert-margin-parroquia {
    font-family: "Courier New", Courier, monospace;
    font-size: 8.8pt;
    text-align: center;
    color: #111111;
    border-bottom: 1px solid #bdbdbd;
    min-height: 14px;
    margin-bottom: 4px;
  }

  .cert-margin-row {
    display: flex;
    align-items: baseline;
    gap: 5px;
    margin-bottom: 3px;
  }

  .cert-margin-label {
    font-weight: 700;
    color: #111111;
    white-space: nowrap;
    min-width: 44px;
  }

  .cert-margin-value {
    flex: 1;
    font-family: "Courier New", Courier, monospace;
    font-weight: 400;
    font-size: 9.5pt;
    color: #111111;
    text-align: center;
    border-bottom: 1px solid #bdbdbd;
    min-height: 14px;
    word-break: break-word;
  }

  .cert-intro-col {
    flex: 1;
    padding-top: 4px;
  }

  .cert-doc-title {
    font-family: "Calisto MT", Georgia, "Times New Roman", serif;
    font-size: 19pt;
    font-weight: 700;
    text-align: center;
    color: #111111;
    letter-spacing: 0.6px;
    margin: 2px 0 12px;
    text-transform: uppercase;
  }

  .cert-suscrito {
    font-size: 11pt;
    font-weight: 700;
    margin: 0 0 10px;
    display: flex;
    align-items: baseline;
    gap: 6px;
    flex-wrap: wrap;
  }

  .cert-suscrito-center {
    font-size: 11.5pt;
    font-weight: 700;
    margin: 0 0 8px;
    text-align: center;
    line-height: 1.5;
  }

  .cert-certifica {
    font-family: "Copperplate Gothic Bold", Georgia, "Times New Roman", serif;
    font-size: 14.5pt;
    font-weight: 700;
    text-align: center;
    letter-spacing: 3px;
    color: #111111;
    margin: 8px 0 10px;
  }

  .cert-intro-sentence {
    font-size: 10.8pt;
    font-weight: 700;
    text-align: left;
    margin: 0;
    padding-left: 10px;
    line-height: 1.45;
  }

  .cert-body {
    flex: 1;
    padding-top: 4px;
    font-size: 11pt;
  }

  .cert-person-line {
    font-family: "Courier New", Courier, monospace;
    font-size: 12pt;
    font-weight: 400;
    text-align: center;
    letter-spacing: 0.3px;
    color: #111111;
    padding: 2px 6px 3px;
    margin: 2px 0 12px;
    border-bottom: 1px solid #b5b5b5;
  }

  .cert-line {
    display: flex;
    flex-wrap: nowrap;
    align-items: baseline;
    gap: 6px;
    margin-bottom: 10px;
    line-height: 1.45;
  }

  .cert-label {
    font-weight: 700;
    color: #111111;
    white-space: nowrap;
  }

  .cert-label-fixed {
    font-weight: 700;
    color: #111111;
    white-space: nowrap;
    min-width: 138px;
  }

  .cert-val {
    font-family: "Courier New", Courier, monospace;
    font-weight: 400;
    font-size: 11pt;
    color: #111111;
    border-bottom: 1px solid #b5b5b5;
    padding: 0 6px 1px;
    min-height: 18px;
  }

  .cert-val-grow {
    flex: 1;
    min-width: 80px;
  }

  .cert-val-center {
    text-align: center;
  }

  .cert-val-day {
    min-width: 30px;
    text-align: center;
  }

  .cert-val-month {
    min-width: 96px;
    text-align: center;
  }

  .cert-val-year {
    min-width: 48px;
    text-align: center;
  }

  .cert-padrinos-block {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    margin-bottom: 10px;
  }

  .cert-padrinos-list {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .cert-obs-block {
    margin-top: 12px;
  }

  .cert-obs-row {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 8px;
  }

  .cert-obs-value {
    flex: 1;
    font-family: "Courier New", Courier, monospace;
    font-size: 10.5pt;
    color: #111111;
    border-bottom: 1px solid #b5b5b5;
    min-height: 18px;
    padding: 0 4px 1px;
    white-space: pre-wrap;
  }

  .cert-blank-rule {
    border-bottom: 1px solid #b5b5b5;
    height: 18px;
    margin-bottom: 8px;
  }

  .cert-footer {
    margin-top: 22px;
  }

  .cert-date-row {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 26px;
  }

  .cert-date-inner {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    font-size: 11pt;
    border-bottom: 1px solid #b5b5b5;
    padding: 0 8px 2px;
  }

  .cert-date-val {
    font-family: "Courier New", Courier, monospace;
    font-size: 11pt;
    padding: 0 4px;
  }

  .cert-signatures {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 24px;
    margin-top: 14px;
    padding-bottom: 8mm;
  }

  .cert-seal-label {
    font-size: 9.5pt;
    font-weight: 700;
    letter-spacing: 0.6px;
    color: #111111;
    margin-left: 14mm;
    margin-bottom: 16mm;
  }

  .cert-parroco-sign {
    flex: 1;
    max-width: 96mm;
    text-align: center;
    margin-right: 14mm;
    margin-top: 16mm;
  }

  .cert-sign-line {
    border-top: 1px solid #8c8c8c;
    padding-top: 5px;
    font-family: "Courier New", Courier, monospace;
    font-weight: 400;
    font-size: 11pt;
    color: #111111;
  }

  .cert-sign-role {
    font-family: "Times New Roman", serif;
    font-size: 11pt;
    font-weight: 700;
    letter-spacing: 0.8px;
    color: #111111;
    margin-top: 2px;
  }

  /* =========================================================================
   * ESTILOS PARA NUEVOS DOCUMENTOS PARROQUIALES (AVISO, SOLTERÍA, CERT. MAT.)
   * ========================================================================= */
  .doc-header-left-logo {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 10px;
  }

  .doc-header-left-logo .cert-logo {
    width: 74px;
    height: 88px;
  }

  .doc-header-left-text {
    flex: 1;
    text-align: center;
    padding-right: 16px;
  }

  .doc-header-parish {
    font-family: "Arial", "Segoe UI", sans-serif;
    font-size: 13.5pt;
    font-weight: 700;
    color: #111111;
    letter-spacing: 0.3px;
    margin: 0 0 2px;
  }

  .doc-header-sub {
    font-family: "Arial", "Segoe UI", sans-serif;
    font-size: 10.5pt;
    font-weight: 600;
    color: #111111;
    margin: 1px 0;
  }

  .doc-main-title {
    font-family: "Times New Roman", Georgia, serif;
    font-size: 16.5pt;
    font-weight: 700;
    text-align: center;
    letter-spacing: 0.8px;
    color: #111111;
    margin: 6px 0 12px;
    text-transform: uppercase;
  }

  .doc-fill {
    display: inline-block;
    font-family: "Courier New", Courier, monospace;
    font-weight: 700;
    font-size: 10.8pt;
    color: #111111;
    border-bottom: 1px solid #666666;
    padding: 0 6px 1px;
    min-height: 17px;
    line-height: 1.3;
    vertical-align: baseline;
  }

  .doc-line {
    display: flex;
    align-items: baseline;
    flex-wrap: nowrap;
    gap: 6px;
    margin-bottom: 9px;
    font-size: 11.2pt;
    line-height: 1.5;
  }

  .doc-line-text {
    white-space: nowrap;
    color: #111111;
  }

  .doc-fill-grow {
    flex: 1;
    min-width: 60px;
  }

  .doc-fill-center {
    text-align: center;
  }

  .doc-paragraph {
    font-size: 11.3pt;
    line-height: 1.7;
    margin: 0 0 9px;
    text-align: justify;
    color: #111111;
  }

  .doc-num-item {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin-bottom: 10px;
    font-size: 11.2pt;
    line-height: 1.65;
  }

  .doc-num-prefix {
    font-weight: 700;
    min-width: 22px;
  }

  .doc-num-content {
    flex: 1;
  }

  .doc-civil-inline {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    vertical-align: top;
    margin: 0 4px;
    min-width: 175px;
  }

  .doc-civil-inline .doc-fill {
    width: 100%;
    text-align: center;
  }

  .doc-civil-caption {
    font-size: 7.2pt;
    font-weight: 700;
    letter-spacing: 0.6px;
    color: #333333;
    margin-top: 2px;
  }

  .doc-cut-line {
    border-top: 1.5px dashed #555555;
    margin: 14px 0 14px;
    position: relative;
  }

  .doc-note-italic {
    font-style: italic;
    font-size: 9.8pt;
    text-align: center;
    margin: 8px 0 10px;
    color: #111111;
  }

  .doc-sign-center {
    text-align: center;
    margin: 10px auto 4px;
    width: 72mm;
  }

  .doc-sign-space {
    height: 16mm;
  }

  .doc-sign-space-lg {
    height: 22mm;
  }

  .doc-sign-rule {
    border-top: 1px solid #333333;
    padding-top: 3px;
    font-size: 10.5pt;
    font-weight: 700;
    color: #111111;
  }

  .doc-sign-name {
    font-family: "Courier New", Courier, monospace;
    font-size: 9.8pt;
    font-weight: 700;
    color: #111111;
    margin-bottom: 1px;
  }

  .doc-two-signs {
    display: flex;
    justify-content: space-between;
    gap: 24mm;
    margin-top: 16mm;
    margin-bottom: 10mm;
  }

  .doc-two-signs > div {
    flex: 1;
    text-align: center;
  }

  .doc-two-signs .doc-sign-rule {
    font-style: italic;
    font-weight: 600;
  }

  .doc-strong-divider {
    border-top: 2px solid #222222;
    margin: 16px 0 12px;
  }

  .doc-thin-divider {
    border-top: 1px solid #444444;
    margin: 12px 0 12px;
  }

  .doc-bottom-bar {
    border-top: 1.5px solid #222222;
    padding-top: 6px;
    text-align: center;
    font-family: "Arial", sans-serif;
    font-size: 8.5pt;
    color: #333333;
  }
`;

export const CertificadoPreviewModal: React.FC<CertificadoPreviewModalProps> = ({
  target,
  onClose,
  parrocos,
  configParroquia,
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [conMembrete, setConMembrete] = useState(true);
  const [fechaEmision, setFechaEmision] = useState<Dayjs>(dayjs());
  const [parrocoFirmaId, setParrocoFirmaId] = useState<number | null>(null);
  const [formatoMatrimonio, setFormatoMatrimonio] = useState<'ACTA' | 'CERTIFICADO'>('ACTA');

  const parrocoActual = useMemo(
    () => parrocos.find((p) => p.esParrocoActual) ?? parrocos[0] ?? null,
    [parrocos],
  );

  // Al abrir un certificado, preselecciona el párroco que certifica, fecha y formato
  useEffect(() => {
    if (!target) return;
    if (
      target.tipo === 'AVISO_MATRIMONIO' ||
      target.tipo === 'CERTIFICADO_SOLTERIA' ||
      target.tipo === 'CERTIFICADO_MATRIMONIO'
    ) {
      setFechaEmision(
        target.record.fechaEmision ? dayjs(target.record.fechaEmision) : dayjs(),
      );
      setParrocoFirmaId(target.record.parrocoId ?? parrocoActual?.id ?? null);
    } else {
      setFechaEmision(dayjs());
      const recParrocoId = target.record.parrocoId;
      setParrocoFirmaId(recParrocoId ?? parrocoActual?.id ?? null);
    }
    if (target.tipo === 'MATRIMONIO') {
      setFormatoMatrimonio(target.formato ?? 'ACTA');
    }
  }, [target, parrocoActual]);

  const parrocoFirma = useMemo(() => {
    if (!target) return null;
    if (parrocoFirmaId) {
      const found =
        parrocos.find((p) => p.id === parrocoFirmaId) ??
        (target.record.parroco?.id === parrocoFirmaId ? target.record.parroco : null);
      if (found) return found;
    }
    return target.record.parroco ?? parrocoActual;
  }, [parrocoFirmaId, parrocos, target, parrocoActual]);

  const parrocoOptions = useMemo(
    () => buildParrocoOptions(parrocos, [target?.record.parroco]),
    [parrocos, target],
  );

  const handleImprimir = () => {
    if (!sheetRef.current || !target) return;

    const tituloDoc = getNombreArchivo(target).replace(/\s+/g, '_');
    const htmlHoja = sheetRef.current.outerHTML;
    const logoAbsoluteUrl = `${window.location.origin}/sanpedro.bmp`;
    const htmlConRutaAbsoluta = htmlHoja.replace(
      /src="\/sanpedro\.bmp"/g,
      `src="${logoAbsoluteUrl}"`,
    );

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      document.body.removeChild(iframe);
      message.error('No se pudo preparar la vista de impresión.');
      return;
    }

    doc.open();
    doc.write(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${tituloDoc}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    ${CERTIFICADO_STYLES}
    .cert-sheet {
      width: 100%;
      min-height: 294mm;
      padding: 14mm 18mm;
      margin: 0;
      box-shadow: none !important;
    }
  </style>
</head>
<body>
  ${htmlConRutaAbsoluta}
</body>
</html>`);
    doc.close();

    const triggerPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) {
            iframe.parentNode.removeChild(iframe);
          }
        }, 1200);
      }
    };

    const img = doc.querySelector('img');
    if (img && !img.complete) {
      img.onload = () => setTimeout(triggerPrint, 80);
      img.onerror = () => setTimeout(triggerPrint, 80);
    } else {
      setTimeout(triggerPrint, 120);
    }
  };

  if (!target) return null;

  // Datos institucionales desde ConfiguracionParroquia con respaldo fiel al impreso de Sayausí
  const rawNombreParroquia =
    configParroquia?.nombreParroquia || 'Parroquia Eclesiástica San Pedro de Sayausí';
  const tituloParroquia = rawNombreParroquia.toUpperCase().includes('SAN PEDRO DE SAYAUS')
    ? 'PARROQUIA "SAN PEDRO DE SAYAUSÍ"'
    : rawNombreParroquia.toUpperCase();
  const arquidiocesis = (configParroquia?.arquidiocesis || 'ARQUIDIÓCESIS DE CUENCA').toUpperCase();
  const ubicacion = `AZUAY - ${(configParroquia?.pais || 'ECUADOR').toUpperCase()}`;
  const correo = configParroquia?.correo || 'sanpedrosayausi@gmail.com';
  const telefonosLista = [
    configParroquia?.telefono?.trim(),
    configParroquia?.movil?.trim(),
  ].filter(Boolean);
  const telefono =
    telefonosLista.length > 0 ? telefonosLista.join(' - ') : '4020064 - 0991283853';
  const lugarEmision = (configParroquia?.parroquiaCivil || 'SAYAUSÍ').toUpperCase();

  const nombreParrocoSolo = parrocoFirma
    ? `${parrocoFirma.nombres} ${parrocoFirma.apellidos}`.replace(/\s+/g, ' ').trim().toUpperCase()
    : '';

  const diaEmision = String(fechaEmision.date()).padStart(2, '0');
  const mesEmision = MESES_ES[fechaEmision.month()].toUpperCase();
  const anioEmision = String(fechaEmision.year());

  const renderEncabezadoIzquierdo = () => {
    if (!conMembrete) {
      return <div className="cert-header-placeholder" />;
    }
    const esSayausi = rawNombreParroquia.toUpperCase().includes('SAYAUS');
    return (
      <div className="doc-header-left-logo">
        <img src="/sanpedro.bmp" alt="San Pedro de Sayausí" className="cert-logo" />
        <div className="doc-header-left-text">
          <h1 className="doc-header-parish">
            {esSayausi ? 'PARROQUIA SAN PEDRO DE SAYAUSÍ' : rawNombreParroquia.toUpperCase()}
          </h1>
          {esSayausi && <div className="doc-header-sub">Padres Xaverianos</div>}
          <div className="doc-header-sub">
            {configParroquia?.arquidiocesis || 'Arquidiócesis de Cuenca'} · Azuay -{' '}
            {configParroquia?.pais || 'Ecuador'}
          </div>
          <div className="doc-header-sub">Teléfono: {telefono}</div>
        </div>
      </div>
    );
  };

  const renderCertificadoMatrimonioModerno = (datos: {
    tomo: string;
    folio: string;
    numero: string;
    esposoNombre: string;
    esposaNombre: string;
    parroquiaCelebracion: string;
    fechaMatrimonio?: string | null;
    ministroCelebrante: string;
    testigosTexto: string;
    padrinosTexto: string;
    rcLugar: string;
    rcAnio: string;
    rcTomo: string;
    rcFolio: string;
    rcNumero: string;
    lugarEmisionTexto: string;
  }) => {
    const fMat = parseFechaPartes(datos.fechaMatrimonio);
    const pieDireccion = [
      configParroquia?.direccion?.trim() || 'Sayausí',
      `Teléfono Despacho: ${telefono}`,
      `${configParroquia?.ciudad || 'Cuenca'} - ${configParroquia?.pais || 'Ecuador'}`,
    ]
      .filter(Boolean)
      .join('  ·  ');

    return (
      <>
        <div>
          {renderEncabezado()}
          <h2 className="doc-main-title" style={{ marginTop: 12, marginBottom: 18 }}>
            CERTIFICADO DE MATRIMONIO
          </h2>

          <div style={{ fontSize: '11.5pt', fontWeight: 700, marginBottom: 6 }}>Certifico:</div>

          <div className="doc-line">
            <span className="doc-line-text">
              que en el libro de matrimonios de esta parroquia Tomo
            </span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 52 }}>
              {datos.tomo}
            </span>
            <span className="doc-line-text">Folio</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 52 }}>
              {datos.folio}
            </span>
          </div>

          <div className="doc-line" style={{ marginBottom: 18 }}>
            <span className="doc-line-text">Número</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 58 }}>
              {datos.numero}
            </span>
            <span className="doc-line-text">se halla la siguiente partida:</span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text" style={{ fontWeight: 700 }}>
              Contrayentes:
            </span>
            <span className="doc-fill doc-fill-grow">{datos.esposoNombre}</span>
          </div>

          <div className="doc-line" style={{ marginBottom: 12 }}>
            <span className="doc-line-text" style={{ fontWeight: 700, paddingLeft: 12 }}>
              y
            </span>
            <span className="doc-fill doc-fill-grow">{datos.esposaNombre}</span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text" style={{ fontWeight: 700 }}>
              En la Parroquia:
            </span>
            <span className="doc-fill doc-fill-grow">{datos.parroquiaCelebracion}</span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text">El día</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 44 }}>
              {fMat.dia}
            </span>
            <span className="doc-line-text">de</span>
            <span className="doc-fill doc-fill-grow doc-fill-center">{fMat.mes}</span>
            <span className="doc-line-text">de</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 68 }}>
              {fMat.anio}
            </span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text" style={{ fontWeight: 700 }}>
              Ministro celebrante:
            </span>
            <span className="doc-fill doc-fill-grow">{datos.ministroCelebrante}</span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text" style={{ fontWeight: 700 }}>
              Testigos:
            </span>
            <span className="doc-fill doc-fill-grow">{datos.testigosTexto}</span>
          </div>

          <div className="doc-line" style={{ marginTop: 12 }}>
            <span className="doc-line-text" style={{ fontWeight: 700 }}>
              Padrinos:
            </span>
            <span className="doc-fill doc-fill-grow">{datos.padrinosTexto}</span>
          </div>

          <div className="doc-strong-divider" />

          <div className="doc-line">
            <span className="doc-line-text" style={{ fontWeight: 700 }}>
              Reg. Civil de:
            </span>
            <span className="doc-fill doc-fill-grow">{datos.rcLugar}</span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text">Año:</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 56 }}>
              {datos.rcAnio}
            </span>
            <span className="doc-line-text">Tomo:</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 56 }}>
              {datos.rcTomo}
            </span>
            <span className="doc-line-text">Folio:</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 56 }}>
              {datos.rcFolio}
            </span>
            <span className="doc-line-text">Número:</span>
            <span className="doc-fill doc-fill-grow doc-fill-center">{datos.rcNumero}</span>
          </div>

          <div className="doc-thin-divider" />

          <div style={{ fontSize: '11.2pt', marginTop: 10, marginBottom: 14 }}>
            Así consta en los registros parroquiales
          </div>

          <div className="doc-line" style={{ marginBottom: 12 }}>
            <span className="doc-line-text">{datos.lugarEmisionTexto},</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 165 }}>
              {diaEmision} DE {mesEmision}
            </span>
            <span className="doc-line-text">de</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 68 }}>
              {anioEmision}
            </span>
          </div>
        </div>

        <div>
          <div className="cert-signatures" style={{ marginTop: 8, paddingBottom: '6mm' }}>
            <div className="cert-seal-label" style={{ marginBottom: '12mm' }}>
              SELLO
            </div>
            <div className="cert-parroco-sign" style={{ marginTop: '20mm' }}>
              <div className="cert-sign-line">{nombreParrocoSolo || ' '}</div>
              <div className="cert-sign-role">Párroco</div>
            </div>
          </div>
          {conMembrete && <div className="doc-bottom-bar">{pieDireccion}</div>}
        </div>
      </>
    );
  };

  const renderAvisoMatrimonio = (r: AvisoMatrimonio) => {
    const fBau = parseFechaPartes(r.fechaBautizo);
    const fechaBauTexto = fBau.valida ? `${fBau.dia} DE ${fBau.mes} DE ${fBau.anio}` : '';
    const fMat = parseFechaPartes(r.fechaMatrimonio);
    const destino = r.parroquiaDestino || r.iglesiaBautizo || '';
    const ciudadFecha = configParroquia?.ciudad || 'Cuenca';

    return (
      <>
        <div>
          {renderEncabezadoIzquierdo()}
          <h2 className="doc-main-title" style={{ margin: '4px 0 8px', fontSize: '15pt' }}>
            AVISO DE MATRIMONIO
          </h2>

          <div className="doc-line" style={{ justifyContent: 'flex-end', marginBottom: 12 }}>
            <span className="doc-line-text">{ciudadFecha},</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 38 }}>
              {diaEmision}
            </span>
            <span className="doc-line-text">de</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 125 }}>
              {mesEmision}
            </span>
            <span className="doc-line-text">del</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 56 }}>
              {anioEmision}
            </span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text">Rvdo. Párroco de</span>
            <span className="doc-fill doc-fill-grow">{destino}</span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text">
              Cumpliendo con lo prescrito por las disposiciones canónicas, tengo a bien comunicar a
              Usted que:
            </span>
          </div>

          <div className="doc-line">
            <span className="doc-fill doc-fill-grow doc-fill-center">{r.contrayente || ''}</span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text">Hijo (a) de:</span>
            <span className="doc-fill doc-fill-grow">{r.padresTexto || ''}</span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text">bautizado (a) en su Parroquia el</span>
            <span className="doc-fill doc-fill-grow doc-fill-center">{fechaBauTexto}</span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text">y anotado en el Tomo</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 64 }}>
              {r.tomo || ''}
            </span>
            <span className="doc-line-text">Folio</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 64 }}>
              {r.folio || ''}
            </span>
            <span className="doc-line-text">Número</span>
            <span className="doc-fill doc-fill-grow doc-fill-center">{r.numero || ''}</span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text">contrajo matrimonio eclesiástico en</span>
            <span className="doc-fill doc-fill-grow">
              {r.lugarMatrimonio || configParroquia?.iglesiaPorDefecto || 'SAN PEDRO DE SAYAUSÍ'}
            </span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text">con</span>
            <span className="doc-fill doc-fill-grow">{r.conyuge || ''}</span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text">El matrimonio se realizó el día</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 38 }}>
              {fMat.dia}
            </span>
            <span className="doc-line-text">de</span>
            <span className="doc-fill doc-fill-grow doc-fill-center">{fMat.mes}</span>
            <span className="doc-line-text">de</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 60 }}>
              {fMat.anio}
            </span>
          </div>

          <div className="doc-note-italic">
            (Ruego a Usted tomar nota del particular indicado y devolvernos el talón adjunto
            debidamente firmado)
          </div>

          <div style={{ textAlign: 'center', fontWeight: 700, fontSize: '11pt', marginTop: 4 }}>
            Afmo. en Cristo
          </div>

          <div className="doc-sign-center">
            <div className="doc-sign-space" />
            {nombreParrocoSolo && <div className="doc-sign-name">{nombreParrocoSolo}</div>}
            <div className="doc-sign-rule">Párroco</div>
          </div>
        </div>

        {/* Talón inferior desprendible */}
        <div>
          <div className="doc-cut-line" />

          <div className="doc-line">
            <span className="doc-line-text">Rvdo. Padre Párroco:</span>
            <span className="doc-fill doc-fill-grow">{r.talonParrocoDestino || ''}</span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text">
              Le comunico que fue anotado este Matrimonio en el libro de Bautizos de esta Parroquia:
            </span>
          </div>

          <div className="doc-line">
            <span className="doc-fill doc-fill-grow">{r.talonParroquia || ''}</span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text">Página</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 74 }}>
              {r.talonPagina || ''}
            </span>
            <span className="doc-line-text">Número</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 74 }}>
              {r.talonNumero || ''}
            </span>
            <span className="doc-line-text">Tomo</span>
            <span className="doc-fill doc-fill-grow doc-fill-center">{r.talonTomo || ''}</span>
          </div>

          <div className="doc-line">
            <span className="doc-line-text">Nombre:</span>
            <span className="doc-fill doc-fill-grow">{r.talonNombre || ''}</span>
          </div>

          <div className="doc-sign-center" style={{ marginTop: 4 }}>
            <div className="doc-sign-space" />
            <div className="doc-sign-rule">Párroco</div>
          </div>
        </div>
      </>
    );
  };

  const renderCertificadoSolteria = (r: CertificadoSolteria) => {
    const tratSol = r.tratamientoSolicitante || 'Sr.';
    const tratT1 = r.tratamientoTestigo1 || 'Sr.';
    const tratT2 = r.tratamientoTestigo2 || 'Sr.';
    const tratPar = r.tratamientoPareja || 'Srta.';
    const esFemeninoSol = tratSol.toLowerCase().includes('srta') || tratSol.toLowerCase().includes('sra');
    const esFemeninoPar = tratPar.toLowerCase().includes('srta') || tratPar.toLowerCase().includes('sra');
    const artDelSol = esFemeninoSol ? 'de la' : 'del';
    const artElSol = esFemeninoSol ? 'la' : 'el';
    const artConPar = esFemeninoPar ? 'la' : 'el';

    return (
      <>
        <div>
          {renderEncabezadoIzquierdo()}
          <h2 className="doc-main-title" style={{ marginTop: 6, marginBottom: 14 }}>
            CERTIFICADO DE SOLTERÍA
          </h2>

          <p className="doc-paragraph">
            El infrascrito Párroco certifica que ha realizado la información testifical necesaria
            para comprobar la libertad y soltería {artDelSol} {tratSol}{' '}
            <span className="doc-fill" style={{ minWidth: 260 }}>
              {r.solicitante}
            </span>
          </p>

          <p className="doc-paragraph" style={{ marginBottom: 8 }}>
            De la declaración que, bajo juramento y advertidos de la gravedad de perjurio, han
            rendido los testigos:
          </p>

          <div className="doc-line">
            <span className="doc-line-text">{tratT1}</span>
            <span className="doc-fill doc-fill-grow">{r.testigo1}</span>
          </div>

          <div className="doc-line" style={{ marginBottom: 6 }}>
            <span className="doc-line-text">{tratT2}</span>
            <span className="doc-fill doc-fill-grow">{r.testigo2}</span>
          </div>

          <p className="doc-paragraph" style={{ marginBottom: 12 }}>
            católicos, y en capacidad legal, se deduce:
          </p>

          <div className="doc-num-item">
            <span className="doc-num-prefix">1.-</span>
            <div className="doc-num-content">
              Que {artElSol} {tratSol}{' '}
              <span className="doc-fill" style={{ minWidth: 290 }}>
                {r.solicitante}
              </span>{' '}
              tiene su domicilio en esta Parroquia de{' '}
              <span className="doc-fill" style={{ minWidth: 220 }}>
                {r.parroquiaDomicilio || 'SAN PEDRO DE SAYAUSÍ'}
              </span>{' '}
              desde hace{' '}
              <span className="doc-fill doc-fill-center" style={{ minWidth: 85 }}>
                {r.aniosDomicilio || ''}
              </span>{' '}
              años.
            </div>
          </div>

          <div className="doc-num-item">
            <span className="doc-num-prefix">2.-</span>
            <div className="doc-num-content">
              Que es católico (a){' '}
              <span className="doc-civil-inline">
                <span className="doc-fill">{r.estadoCivil || 'SOLTERO'}</span>
                <span className="doc-civil-caption">SOLTERO (A) &nbsp;&nbsp; O &nbsp;&nbsp; VIUDO (A)</span>
              </span>{' '}
              y libre de todo compromiso.
            </div>
          </div>

          <div className="doc-num-item">
            <span className="doc-num-prefix">3.-</span>
            <div className="doc-num-content">
              Que libre y espontáneamente pretende contraer matrimonio eclesiástico con {artConPar}{' '}
              {tratPar}{' '}
              <span className="doc-fill" style={{ minWidth: 280 }}>
                {r.parejaNombre}
              </span>{' '}
              de la Parroquia de{' '}
              <span className="doc-fill" style={{ minWidth: 240 }}>
                {r.parejaParroquia || ''}
              </span>
            </div>
          </div>

          <div className="doc-num-item">
            <span className="doc-num-prefix">4.-</span>
            <div className="doc-num-content">
              Que los contrayentes{' '}
              <span className="doc-fill doc-fill-center" style={{ minWidth: 95 }}>
                {r.impedimentoTexto || 'NO'}
              </span>{' '}
              tienen parentesco ni otro impedimento legal.
            </div>
          </div>

          <p className="doc-paragraph" style={{ marginTop: 12 }}>
            Leída que les fue la presente declaración, se ratifican en lo expuesto y firman conmigo
            en unidad de acto.
          </p>
        </div>

        <div>
          <div className="doc-two-signs">
            <div>
              <div className="doc-sign-name">{r.testigo1}</div>
              <div className="doc-sign-rule">Primer Testigo</div>
            </div>
            <div>
              <div className="doc-sign-name">{r.testigo2}</div>
              <div className="doc-sign-rule">Segundo Testigo</div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              marginBottom: 14,
            }}
          >
            <div className="cert-seal-label" style={{ marginBottom: '6mm', marginLeft: '10mm' }}>
              SELLO
            </div>
            <div className="doc-sign-center" style={{ margin: '0 auto' }}>
              <div className="doc-sign-space" />
              {nombreParrocoSolo && <div className="doc-sign-name">{nombreParrocoSolo}</div>}
              <div className="doc-sign-rule">Párroco</div>
            </div>
            <div style={{ width: '24mm' }} />
          </div>

          <div className="doc-line" style={{ justifyContent: 'center', marginTop: 10 }}>
            <span className="doc-line-text">{configParroquia?.parroquiaCivil || 'Sayausí'},</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 40 }}>
              {diaEmision}
            </span>
            <span className="doc-line-text">de</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 165 }}>
              {mesEmision}
            </span>
            <span className="doc-line-text">del</span>
            <span className="doc-fill doc-fill-center" style={{ minWidth: 64 }}>
              {anioEmision}
            </span>
            <span className="doc-line-text">.</span>
          </div>
        </div>
      </>
    );
  };

  const renderEncabezado = () => {
    if (!conMembrete) {
      return <div className="cert-header-placeholder" />;
    }
    return (
      <div className="cert-header">
        <div className="cert-header-text">
          <h1 className="cert-parish-name">{tituloParroquia}</h1>
          <div className="cert-diocese">
            {arquidiocesis} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; {ubicacion}
          </div>
          <p className="cert-contact">
            Email:{correo} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Telef: {telefono}
          </p>
        </div>
        <img src="/sanpedro.bmp" alt="San Pedro de Sayausí" className="cert-logo" />
      </div>
    );
  };

  const renderObservaciones = (texto?: string | null) => {
    const limpio = texto?.trim() || '';
    return (
      <div className="cert-obs-block">
        <div className="cert-obs-row">
          <span className="cert-label">Observaciones:</span>
          <div className="cert-obs-value">{limpio}</div>
        </div>
        {!limpio && <div className="cert-blank-rule" />}
      </div>
    );
  };

  const renderPie = () => (
    <div className="cert-footer">
      <div className="cert-date-row">
        <div className="cert-date-inner">
          <span className="cert-label">{lugarEmision} ,</span>
          <span className="cert-date-val">{diaEmision}</span>
          <span className="cert-label">de</span>
          <span className="cert-date-val">{mesEmision}</span>
          <span className="cert-label">del</span>
          <span className="cert-date-val">{anioEmision}</span>
        </div>
      </div>

      <div className="cert-signatures">
        <div className="cert-seal-label">SELLO</div>
        <div className="cert-parroco-sign">
          <div className="cert-sign-line">{nombreParrocoSolo || ' '}</div>
          <div className="cert-sign-role">PARROCO</div>
        </div>
      </div>
    </div>
  );

  const renderCuerpoCertificado = () => {
    // -----------------------------------------------------------------------
    // 1. FE DE BAUTISMO (BAUTISMO.FRX — formato físico oficial)
    // -----------------------------------------------------------------------
    if (target.tipo === 'BAUTIZO') {
      const r = target.record;
      const fBau = parseFechaPartes(r.fechaBautizo);
      const fNac = parseFechaPartes(r.persona.fechaNacimiento);
      const padrinos = formatListaParticipantes(r.padrinos);
      const filasPadrinos = padrinos.length >= 2 ? padrinos : [padrinos[0] || '', ''];

      return (
        <>
          <div className="cert-top-grid">
            <div className="cert-margin-box">
              <div className="cert-margin-row">
                <span className="cert-margin-label">Libro:</span>
                <span className="cert-margin-value">{r.libro || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Página:</span>
                <span className="cert-margin-value">{r.folio || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Acta:</span>
                <span className="cert-margin-value">{r.numeroActa || ''}</span>
              </div>

              <div className="cert-margin-divider" />
              <div className="cert-margin-group-title">REGISTRO CIVIL</div>
              {r.rcParroquia && <div className="cert-margin-parroquia">{r.rcParroquia}</div>}
              <div className="cert-margin-row">
                <span className="cert-margin-label">Año:</span>
                <span className="cert-margin-value">{r.rcAnio || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Tomo:</span>
                <span className="cert-margin-value">{r.rcTomo || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Página:</span>
                <span className="cert-margin-value">{r.rcFolio || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Acta:</span>
                <span className="cert-margin-value">{r.rcActa || ''}</span>
              </div>
            </div>

            <div className="cert-intro-col">
              <h2 className="cert-doc-title">FE DE BAUTISMO</h2>
              <div className="cert-suscrito">
                <span>El suscrito Rvdo. P.</span>
                <span className="cert-val cert-val-grow">{nombreParrocoSolo}</span>
              </div>
              <div className="cert-certifica">CERTIFICA:</div>
              <p className="cert-intro-sentence">
                Que, según la partida señalada al margen correspondiente a la sección
                <br />
                &ldquo;Bautismos&rdquo; de este Archivo Eclesiástico:
              </p>
            </div>
          </div>

          <div className="cert-body">
            <div className="cert-person-line">{nombrePersona(r.persona)}</div>

            <div className="cert-line">
              <span className="cert-label">Fue Bautizado(a) en</span>
              <span className="cert-val cert-val-grow cert-val-center">
                {r.lugarBautizo || ''}
              </span>
              <span className="cert-label">el día</span>
              <span className="cert-val cert-val-day">{fBau.dia}</span>
              <span className="cert-label">de</span>
              <span className="cert-val cert-val-month">{fBau.mes}</span>
              <span className="cert-label">de(l)</span>
              <span className="cert-val cert-val-year">{fBau.anio}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label-fixed">En la Iglesia</span>
              <span className="cert-val cert-val-grow cert-val-center">{r.iglesia || ''}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label-fixed">Por el Reverendo</span>
              <span className="cert-val cert-val-grow cert-val-center">
                {nombreCelebrante(r.ministro, r.ministroExterno)}
              </span>
            </div>

            <div className="cert-line">
              <span className="cert-label">Nació en</span>
              <span className="cert-val cert-val-grow cert-val-center">
                {r.persona.lugarNacimiento || ''}
              </span>
              <span className="cert-label">el día</span>
              <span className="cert-val cert-val-day">{fNac.dia}</span>
              <span className="cert-label">de</span>
              <span className="cert-val cert-val-month">{fNac.mes}</span>
              <span className="cert-label">de(l)</span>
              <span className="cert-val cert-val-year">{fNac.anio}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label-fixed">Es hijo/a de</span>
              <span className="cert-val cert-val-grow">{nombrePersona(r.persona.padre)}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label-fixed">y de</span>
              <span className="cert-val cert-val-grow">{nombrePersona(r.persona.madre)}</span>
            </div>

            <div className="cert-padrinos-block">
              <span className="cert-label-fixed" style={{ paddingTop: 2 }}>
                Fueron sus padrinos:
              </span>
              <div className="cert-padrinos-list">
                {filasPadrinos.map((pad, idx) => (
                  <span key={idx} className="cert-val">
                    {pad}
                  </span>
                ))}
              </div>
            </div>

            {renderObservaciones(r.notaMarginal)}
          </div>
        </>
      );
    }

    // -----------------------------------------------------------------------
    // 2. CERTIFICADO DE COMUNIÓN (COMUNION.FRX)
    // -----------------------------------------------------------------------
    if (target.tipo === 'COMUNION') {
      const r = target.record;
      const fCom = parseFechaPartes(r.fechaComunion);
      const fNac = parseFechaPartes(r.persona.fechaNacimiento);
      const padrinos = formatListaParticipantes(r.padrinos);
      const filasPadrinos = padrinos.length >= 2 ? padrinos : [padrinos[0] || '', ''];
      const obsBautizoAuto =
        !r.notaMarginal && r.persona.bautizo
          ? `BAUTIZADO EN ${r.persona.bautizo.iglesia} (LIBRO ${r.persona.bautizo.libro}, FOLIO ${r.persona.bautizo.folio}, ACTA ${r.persona.bautizo.numeroActa}).`
          : null;

      return (
        <>
          <div className="cert-top-grid">
            <div className="cert-margin-box">
              <div className="cert-margin-row">
                <span className="cert-margin-label">Libro:</span>
                <span className="cert-margin-value">{r.libro || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Página:</span>
                <span className="cert-margin-value">{r.pagina || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Acta:</span>
                <span className="cert-margin-value">{r.numeroActa || ''}</span>
              </div>
            </div>

            <div className="cert-intro-col">
              <h2 className="cert-doc-title">CERTIFICADO DE COMUNIÓN</h2>
              <div className="cert-suscrito">
                <span>El suscrito Rvdo. P.</span>
                <span className="cert-val cert-val-grow">{nombreParrocoSolo}</span>
              </div>
              <div className="cert-certifica">CERTIFICA:</div>
              <p className="cert-intro-sentence">
                Que, según los registros señalados al margen correspondientes a la sección
                <br />
                de la &ldquo;Comunión&rdquo; de este Archivo Eclesiástico, pertenecen a:
              </p>
            </div>
          </div>

          <div className="cert-body">
            <div className="cert-person-line">{nombrePersona(r.persona)}</div>

            <div className="cert-line">
              <span className="cert-label">Recibió la comunión en la Iglesia</span>
              <span className="cert-val cert-val-grow cert-val-center">{r.iglesia || ''}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label">en</span>
              <span className="cert-val cert-val-grow cert-val-center">
                {r.lugarComunion || ''}
              </span>
              <span className="cert-label">el día</span>
              <span className="cert-val cert-val-day">{fCom.dia}</span>
              <span className="cert-label">de</span>
              <span className="cert-val cert-val-month">{fCom.mes}</span>
              <span className="cert-label">de(l)</span>
              <span className="cert-val cert-val-year">{fCom.anio}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label-fixed">Por el Reverendo</span>
              <span className="cert-val cert-val-grow cert-val-center">
                {nombreCelebrante(r.ministro, r.ministroExterno)}
              </span>
            </div>

            <div className="cert-line">
              <span className="cert-label-fixed">Su Catequista fue</span>
              <span className="cert-val cert-val-grow cert-val-center">{r.catequesis || ''}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label">Nació en</span>
              <span className="cert-val cert-val-grow cert-val-center">
                {r.persona.lugarNacimiento || ''}
              </span>
              <span className="cert-label">el día</span>
              <span className="cert-val cert-val-day">{fNac.dia}</span>
              <span className="cert-label">de</span>
              <span className="cert-val cert-val-month">{fNac.mes}</span>
              <span className="cert-label">de(l)</span>
              <span className="cert-val cert-val-year">{fNac.anio}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label-fixed">Es hijo/a de</span>
              <span className="cert-val cert-val-grow">{nombrePersona(r.persona.padre)}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label-fixed">y de</span>
              <span className="cert-val cert-val-grow">{nombrePersona(r.persona.madre)}</span>
            </div>

            <div className="cert-padrinos-block">
              <span className="cert-label-fixed" style={{ paddingTop: 2 }}>
                Fueron sus padrinos:
              </span>
              <div className="cert-padrinos-list">
                {filasPadrinos.map((pad, idx) => (
                  <span key={idx} className="cert-val">
                    {pad}
                  </span>
                ))}
              </div>
            </div>

            {renderObservaciones(r.notaMarginal?.trim() || obsBautizoAuto)}
          </div>
        </>
      );
    }

    // -----------------------------------------------------------------------
    // 3. CERTIFICADO DE CONFIRMACIÓN (CONFIRMA.FRX)
    // -----------------------------------------------------------------------
    if (target.tipo === 'CONFIRMACION') {
      const r = target.record;
      const fCon = parseFechaPartes(r.fechaConfirmacion);
      const fBau = parseFechaPartes(r.fechaBautizoRef || r.persona.bautizo?.fechaBautizo);
      const fNac = parseFechaPartes(r.persona.fechaNacimiento);
      const padrinos = formatListaParticipantes(r.padrinos);
      const iglBau = r.iglesiaBautizo || r.persona.bautizo?.iglesia || '';
      const lugBau = r.lugarBautizo || r.persona.bautizo?.lugarBautizo || '';
      const obispoTexto = r.ministro
        ? formatParrocoNombre(r.ministro).toUpperCase()
        : r.obispoMinistro?.trim().toUpperCase() || '';

      return (
        <>
          <div className="cert-top-grid">
            <div className="cert-margin-box">
              <div className="cert-margin-row">
                <span className="cert-margin-label">Libro:</span>
                <span className="cert-margin-value">{r.libro || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Página:</span>
                <span className="cert-margin-value">{r.pagina || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Acta:</span>
                <span className="cert-margin-value">{r.numeroActa || ''}</span>
              </div>
            </div>

            <div className="cert-intro-col">
              <h2 className="cert-doc-title" style={{ fontSize: '17.5pt' }}>
                CERTIFICADO DE CONFIRMACIÓN
              </h2>
              <div className="cert-suscrito">
                <span>El suscrito Rvdo. P.</span>
                <span className="cert-val cert-val-grow">{nombreParrocoSolo}</span>
              </div>
              <div className="cert-certifica">CERTIFICA:</div>
              <p className="cert-intro-sentence">
                Que, según los registros señalados al margen correspondientes a la sección
                <br />
                de la &ldquo;Confirmación&rdquo; de este Archivo Eclesiástico, pertenecen a:
              </p>
            </div>
          </div>

          <div className="cert-body">
            <div className="cert-person-line">{nombrePersona(r.persona)}</div>

            <div className="cert-line">
              <span className="cert-label">Recibió la confirmación en la Iglesia</span>
              <span className="cert-val cert-val-grow cert-val-center">{r.iglesia || ''}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label">en</span>
              <span className="cert-val cert-val-grow cert-val-center">
                {r.lugarConfirmacion || ''}
              </span>
              <span className="cert-label">el día</span>
              <span className="cert-val cert-val-day">{fCon.dia}</span>
              <span className="cert-label">de</span>
              <span className="cert-val cert-val-month">{fCon.mes}</span>
              <span className="cert-label">de(l)</span>
              <span className="cert-val cert-val-year">{fCon.anio}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label-fixed">Por el Sr. Obispo</span>
              <span className="cert-val cert-val-grow cert-val-center">{obispoTexto}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label">Se Bautizó en la Iglesia</span>
              <span className="cert-val cert-val-grow cert-val-center">{iglBau}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label">en</span>
              <span className="cert-val cert-val-grow cert-val-center">{lugBau}</span>
              <span className="cert-label">el día</span>
              <span className="cert-val cert-val-day">{fBau.dia}</span>
              <span className="cert-label">de</span>
              <span className="cert-val cert-val-month">{fBau.mes}</span>
              <span className="cert-label">de(l)</span>
              <span className="cert-val cert-val-year">{fBau.anio}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label">Nació en</span>
              <span className="cert-val cert-val-grow cert-val-center">
                {r.persona.lugarNacimiento || ''}
              </span>
              <span className="cert-label">el día</span>
              <span className="cert-val cert-val-day">{fNac.dia}</span>
              <span className="cert-label">de</span>
              <span className="cert-val cert-val-month">{fNac.mes}</span>
              <span className="cert-label">de(l)</span>
              <span className="cert-val cert-val-year">{fNac.anio}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label-fixed">Es hijo/a de</span>
              <span className="cert-val cert-val-grow">{nombrePersona(r.persona.padre)}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label-fixed">y de</span>
              <span className="cert-val cert-val-grow">{nombrePersona(r.persona.madre)}</span>
            </div>

            <div className="cert-padrinos-block">
              <span className="cert-label-fixed" style={{ paddingTop: 2 }}>
                Fue su padrino o madrina:
              </span>
              <div className="cert-padrinos-list">
                {padrinos.map((pad, idx) => (
                  <span key={idx} className="cert-val">
                    {pad}
                  </span>
                ))}
              </div>
            </div>

            {renderObservaciones(r.notaMarginal)}
          </div>
        </>
      );
    }

    // -----------------------------------------------------------------------
    // 4. ACTA DE MATRIMONIO ECLESIÁSTICO (ACTMAT.FRX)
    // -----------------------------------------------------------------------
    if (target.tipo === 'MATRIMONIO') {
      const r = target.record;
      const fMat = parseFechaPartes(r.fechaMatrimonio);
      const testigos = formatListaParticipantes(r.participantes);
      const filasTestigos = testigos.length >= 2 ? testigos : [testigos[0] || '', ''];

      return (
        <>
          <div className="cert-top-grid">
            <div className="cert-margin-box">
              <div className="cert-margin-row">
                <span className="cert-margin-label">Libro:</span>
                <span className="cert-margin-value">{r.libro || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Página:</span>
                <span className="cert-margin-value">{r.folio || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Número:</span>
                <span className="cert-margin-value">{r.numeroActa || ''}</span>
              </div>

              <div className="cert-margin-divider" />
              <div className="cert-margin-group-title">REGISTRO CIVIL</div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Año:</span>
                <span className="cert-margin-value">{r.rcAnio || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Tomo:</span>
                <span className="cert-margin-value">{r.rcTomo || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Página:</span>
                <span className="cert-margin-value">{r.rcFolio || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Acta:</span>
                <span className="cert-margin-value">{r.rcActa || ''}</span>
              </div>
              <div className="cert-margin-row">
                <span className="cert-margin-label">Parroquia:</span>
                <span className="cert-margin-value">{r.rcParroquia || ''}</span>
              </div>
            </div>

            <div className="cert-intro-col">
              <h2 className="cert-doc-title" style={{ fontSize: '16.5pt' }}>
                ACTA DE MATRIMONIO ECLESIÁSTICO
              </h2>
              <div className="cert-suscrito-center">
                El suscrito Párroco, de
                <br />
                La Parroquia Eclesiástica &ldquo;San Pedro de Sayausí&rdquo;
              </div>
              <div className="cert-suscrito" style={{ justifyContent: 'center' }}>
                <span>Pbro.</span>
                <span className="cert-val" style={{ minWidth: 210, textAlign: 'center' }}>
                  {nombreParrocoSolo}
                </span>
              </div>
              <div className="cert-certifica">CERTIFICA:</div>
              <p className="cert-intro-sentence">
                Que, según consta en la partida señalada al margen, en la sección
                <br />
                &ldquo;Matrimonio&rdquo; de este Archivo Eclesiástico, pertenecen a:
              </p>
            </div>
          </div>

          <div className="cert-body">
            <div className="cert-line" style={{ marginTop: 10 }}>
              <span className="cert-label-fixed">El Señor</span>
              <span className="cert-val cert-val-grow">{nombrePersona(r.esposo)}</span>
            </div>

            <div className="cert-line">
              <span className="cert-label-fixed">y la Señorita</span>
              <span className="cert-val cert-val-grow">{nombrePersona(r.esposa)}</span>
            </div>

            <div className="cert-line" style={{ marginTop: 12 }}>
              <span className="cert-label">contrajeron Matrimonio Eclesiástico el día</span>
              <span className="cert-val cert-val-day">{fMat.dia}</span>
              <span className="cert-label">del mes de</span>
              <span className="cert-val cert-val-month">{fMat.mes}</span>
              <span className="cert-label">del año</span>
              <span className="cert-val cert-val-year">{fMat.anio}</span>
            </div>

            <div className="cert-line" style={{ marginTop: 12 }}>
              <span className="cert-label">Presenció y Bendijo el Matrimonio el Pbro.</span>
              <span className="cert-val cert-val-grow cert-val-center">
                {nombreCelebrante(r.ministro, r.ministroExterno)}
              </span>
            </div>

            <div className="cert-padrinos-block" style={{ marginTop: 12 }}>
              <span className="cert-label-fixed" style={{ paddingTop: 2 }}>
                Fueron testigos:
              </span>
              <div className="cert-padrinos-list">
                {filasTestigos.map((t, idx) => (
                  <span key={idx} className="cert-val">
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {renderObservaciones(r.notaMarginal)}
          </div>
        </>
      );
    }

    // -----------------------------------------------------------------------
    // 5. ACTA DE DEFUNCIÓN (DEFUNC.FRX)
    // -----------------------------------------------------------------------
    if (target.tipo !== 'DEFUNCION') return null;
    const r = target.record;
    const fCel = parseFechaPartes(r.fechaCelebracion);
    const fNac = parseFechaPartes(r.persona.fechaNacimiento);
    const fFal = parseFechaPartes(r.fechaFallecimiento);
    const detallesExtra = [
      r.edad !== null && r.edad !== undefined ? `EDAD: ${r.edad} AÑOS` : null,
      r.causaMuerte ? `CAUSA: ${r.causaMuerte}` : null,
      r.cementerio ? `SEPULTURA: ${r.cementerio}` : null,
    ].filter(Boolean);

    return (
      <>
        <div className="cert-top-grid">
          <div className="cert-margin-box">
            <div className="cert-margin-row">
              <span className="cert-margin-label">Libro:</span>
              <span className="cert-margin-value">{r.libro || ''}</span>
            </div>
            <div className="cert-margin-row">
              <span className="cert-margin-label">Página:</span>
              <span className="cert-margin-value">{r.folio || ''}</span>
            </div>
            <div className="cert-margin-row">
              <span className="cert-margin-label">Acta:</span>
              <span className="cert-margin-value">{r.numeroActa || ''}</span>
            </div>

            <div className="cert-margin-divider" />
            <div className="cert-margin-group-title">REGISTRO CIVIL</div>
            {r.rcParroquia && <div className="cert-margin-parroquia">{r.rcParroquia}</div>}
            <div className="cert-margin-row">
              <span className="cert-margin-label">Año:</span>
              <span className="cert-margin-value">{r.rcAnio || ''}</span>
            </div>
            <div className="cert-margin-row">
              <span className="cert-margin-label">Tomo:</span>
              <span className="cert-margin-value">{r.rcTomo || ''}</span>
            </div>
            <div className="cert-margin-row">
              <span className="cert-margin-label">Página:</span>
              <span className="cert-margin-value">{r.rcFolio || ''}</span>
            </div>
            <div className="cert-margin-row">
              <span className="cert-margin-label">Acta:</span>
              <span className="cert-margin-value">{r.rcActa || ''}</span>
            </div>
          </div>

          <div className="cert-intro-col">
            <h2 className="cert-doc-title">ACTA DE DEFUNCIÓN</h2>
            <div className="cert-suscrito">
              <span>El suscrito Rvdo. P.</span>
              <span className="cert-val cert-val-grow">{nombreParrocoSolo}</span>
            </div>
            <div className="cert-certifica">CERTIFICA:</div>
            <p className="cert-intro-sentence">
              Que, según la partida señalada al margen correspondiente a la sección
              <br />
              &ldquo;Difuntos&rdquo; de este Archivo Eclesiástico:
            </p>
          </div>
        </div>

        <div className="cert-body">
          <div className="cert-line" style={{ marginTop: 8 }}>
            <span className="cert-label-fixed">Se celebró en la Iglesia</span>
            <span className="cert-val cert-val-grow cert-val-center">{r.iglesia || ''}</span>
          </div>

          <div className="cert-line">
            <span className="cert-label">en</span>
            <span className="cert-val cert-val-grow cert-val-center">
              {r.lugarCelebracion || ''}
            </span>
            <span className="cert-label">el día</span>
            <span className="cert-val cert-val-day">{fCel.dia}</span>
            <span className="cert-label">de</span>
            <span className="cert-val cert-val-month">{fCel.mes}</span>
            <span className="cert-label">de(l)</span>
            <span className="cert-val cert-val-year">{fCel.anio}</span>
          </div>

          <div className="cert-line" style={{ marginTop: 10 }}>
            <span className="cert-label">La misa de cuerpo presente de</span>
            <span className="cert-val cert-val-grow">{nombrePersona(r.persona)}</span>
          </div>

          <div className="cert-line">
            <span className="cert-label">Realizada por el Reverendo</span>
            <span className="cert-val cert-val-grow cert-val-center">
              {nombreCelebrante(r.ministro, r.ministroExterno)}
            </span>
          </div>

          <div className="cert-line" style={{ marginTop: 10 }}>
            <span className="cert-label">Nació en</span>
            <span className="cert-val cert-val-grow cert-val-center">
              {r.persona.lugarNacimiento || ''}
            </span>
            <span className="cert-label">el día</span>
            <span className="cert-val cert-val-day">{fNac.dia}</span>
            <span className="cert-label">de</span>
            <span className="cert-val cert-val-month">{fNac.mes}</span>
            <span className="cert-label">de(l)</span>
            <span className="cert-val cert-val-year">{fNac.anio}</span>
          </div>

          <div className="cert-line">
            <span className="cert-label">Falleció en</span>
            <span className="cert-val cert-val-grow cert-val-center">
              {r.lugarFallecimiento || ''}
            </span>
            <span className="cert-label">el día</span>
            <span className="cert-val cert-val-day">{fFal.dia}</span>
            <span className="cert-label">de</span>
            <span className="cert-val cert-val-month">{fFal.mes}</span>
            <span className="cert-label">de(l)</span>
            <span className="cert-val cert-val-year">{fFal.anio}</span>
          </div>

          {detallesExtra.length > 0 && (
            <div className="cert-line">
              <span className="cert-label">Datos adicionales:</span>
              <span className="cert-val cert-val-grow">{detallesExtra.join(' · ')}</span>
            </div>
          )}

          {renderObservaciones(r.notaMarginal)}
        </div>
      </>
    );
  };

  return (
    <Modal
      open={Boolean(target)}
      onCancel={onClose}
      footer={null}
      width={940}
      centered
      destroyOnClose
      title={
        <Space>
          <FilePdfOutlined style={{ color: '#1e3a5f' }} />
          <span>{getTituloModal(target.tipo)}</span>
        </Space>
      }
      styles={{ body: { padding: 0 } }}
    >
      <style>{CERTIFICADO_STYLES}</style>

      {/* Barra de controles de impresión (no se imprime) */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '12px 20px',
          background: '#f8fafc',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <Space wrap size={12}>
          <Space size={6}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Párroco que firma:
            </Text>
            <Select
              size="small"
              style={{ width: 230 }}
              showSearch
              optionFilterProp="label"
              placeholder="Seleccione párroco"
              value={parrocoFirmaId ?? undefined}
              onChange={(val) => setParrocoFirmaId(val ?? null)}
              options={parrocoOptions}
            />
          </Space>

          <Space size={6}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Fecha emisión:
            </Text>
            <DatePicker
              size="small"
              allowClear={false}
              format="DD/MM/YYYY"
              value={fechaEmision}
              onChange={(val) => val && setFechaEmision(val)}
              style={{ width: 125 }}
            />
          </Space>

          {target.tipo === 'MATRIMONIO' && (
            <Space size={6}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Formato:
              </Text>
              <Segmented
                size="small"
                value={formatoMatrimonio}
                onChange={(val) => setFormatoMatrimonio(val as 'ACTA' | 'CERTIFICADO')}
                options={[
                  { label: 'Acta Oficial', value: 'ACTA' },
                  { label: 'Certificado', value: 'CERTIFICADO' },
                ]}
              />
            </Space>
          )}

          <Space size={6}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Membrete:
            </Text>
            <Switch
              size="small"
              checked={conMembrete}
              onChange={setConMembrete}
              checkedChildren="Sí"
              unCheckedChildren="Preimpreso"
            />
          </Space>
        </Space>

        <Space>
          <Button onClick={onClose}>Cerrar</Button>
          <Button type="primary" icon={<PrinterOutlined />} onClick={handleImprimir}>
            Imprimir / Guardar PDF
          </Button>
        </Space>
      </div>

      {/* Área de vista previa en hoja A4 con scroll */}
      <div
        style={{
          background: '#cbd5e1',
          padding: '20px 16px',
          maxHeight: '76vh',
          overflow: 'auto',
        }}
      >
        <div
          ref={sheetRef}
          className="cert-sheet"
          style={{ boxShadow: '0 8px 30px rgba(15, 23, 42, 0.22)' }}
        >
          {target.tipo === 'AVISO_MATRIMONIO' ? (
            renderAvisoMatrimonio(target.record)
          ) : target.tipo === 'CERTIFICADO_SOLTERIA' ? (
            renderCertificadoSolteria(target.record)
          ) : target.tipo === 'CERTIFICADO_MATRIMONIO' ? (
            renderCertificadoMatrimonioModerno({
              tomo: target.record.tomo,
              folio: target.record.folio,
              numero: target.record.numero,
              esposoNombre: target.record.esposoNombre,
              esposaNombre: target.record.esposaNombre,
              parroquiaCelebracion:
                target.record.parroquiaCelebracion ||
                configParroquia?.iglesiaPorDefecto ||
                'SAN PEDRO DE SAYAUSÍ',
              fechaMatrimonio: target.record.fechaMatrimonio,
              ministroCelebrante: target.record.ministroCelebrante || '',
              testigosTexto: target.record.testigosTexto || '',
              padrinosTexto: target.record.padrinosTexto || '',
              rcLugar: target.record.rcLugar || '',
              rcAnio: target.record.rcAnio || '',
              rcTomo: target.record.rcTomo || '',
              rcFolio: target.record.rcFolio || '',
              rcNumero: target.record.rcNumero || '',
              lugarEmisionTexto:
                target.record.lugarEmision || configParroquia?.ciudad || 'Cuenca',
            })
          ) : target.tipo === 'MATRIMONIO' && formatoMatrimonio === 'CERTIFICADO' ? (
            renderCertificadoMatrimonioModerno({
              tomo: target.record.libro,
              folio: target.record.folio,
              numero: target.record.numeroActa,
              esposoNombre: nombrePersona(target.record.esposo),
              esposaNombre: nombrePersona(target.record.esposa),
              parroquiaCelebracion:
                (configParroquia?.iglesiaPorDefecto || 'SAN PEDRO DE SAYAUSÍ').toUpperCase(),
              fechaMatrimonio: target.record.fechaMatrimonio,
              ministroCelebrante: nombreCelebrante(
                target.record.ministro,
                target.record.ministroExterno,
              ),
              testigosTexto: formatListaParticipantes(
                target.record.participantes.filter((p) => p.rol === 'TESTIGO'),
              )
                .filter(Boolean)
                .join(' Y '),
              padrinosTexto: formatListaParticipantes(
                target.record.participantes.filter((p) => p.rol !== 'TESTIGO'),
              )
                .filter(Boolean)
                .join(' Y '),
              rcLugar: target.record.rcParroquia || '',
              rcAnio: target.record.rcAnio || '',
              rcTomo: target.record.rcTomo || '',
              rcFolio: target.record.rcFolio || '',
              rcNumero: target.record.rcActa || '',
              lugarEmisionTexto: configParroquia?.ciudad || 'Cuenca',
            })
          ) : (
            <>
              <div>
                {renderEncabezado()}
                {renderCuerpoCertificado()}
              </div>
              {renderPie()}
            </>
          )}
        </div>
      </div>
    </Modal>
  );
};
