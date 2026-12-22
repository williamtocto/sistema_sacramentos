import React, { useEffect, useRef, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Collapse,
  DatePicker,
  Divider,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  BellOutlined,
  DeleteOutlined,
  EditOutlined,
  FileDoneOutlined,
  FileTextOutlined,
  HeartOutlined,
  PlusOutlined,
  PrinterOutlined,
  ReloadOutlined,
  SearchOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  configuracionApi,
  documentosApi,
  getApiErrorMessage,
  matrimoniosApi,
  parrocosApi,
} from '../api/client';
import type {
  AvisoMatrimonio,
  CertificadoMatrimonioEmitido,
  CertificadoSolteria,
  ConfiguracionParroquia,
  Matrimonio,
  Parroco,
} from '../types/sacramentos';
import { FichaDetalleModal } from '../components/FichaDetalleModal';
import {
  CertificadoPreviewModal,
  type CertificadoTarget,
} from '../components/CertificadoPreviewModal';
import { buildParrocoOptions } from '../components/MinistroCelebranteField';

const { Title, Text } = Typography;

export default function DocumentosPage() {
  const [activeTab, setActiveTab] = useState<string>('avisos');

  // Catálogos compartidos
  const [parrocos, setParrocos] = useState<Parroco[]>([]);
  const [configParroquia, setConfigParroquia] = useState<ConfiguracionParroquia | null>(null);
  const [actasMatrimonio, setActasMatrimonio] = useState<Matrimonio[]>([]);

  // Vista previa / impresión compartida
  const [printTarget, setPrintTarget] = useState<CertificadoTarget | null>(null);

  // =========================================================================
  // ESTADO 1: AVISO DE MATRIMONIO
  // =========================================================================
  const [avisoForm] = Form.useForm();
  const [avisos, setAvisos] = useState<AvisoMatrimonio[]>([]);
  const [loadingAvisos, setLoadingAvisos] = useState(false);
  const [savingAviso, setSavingAviso] = useState(false);
  const [searchAviso, setSearchAviso] = useState('');
  const [modalAvisoOpen, setModalAvisoOpen] = useState(false);
  const [editingAviso, setEditingAviso] = useState<AvisoMatrimonio | null>(null);
  const [detailAviso, setDetailAviso] = useState<AvisoMatrimonio | null>(null);
  const avisoPrintAfterSave = useRef(false);
  const avisoReqId = useRef(0);
  const avisoFirst = useRef(true);

  // =========================================================================
  // ESTADO 2: CERTIFICADO DE SOLTERÍA
  // =========================================================================
  const [solteriaForm] = Form.useForm();
  const [solterias, setSolterias] = useState<CertificadoSolteria[]>([]);
  const [loadingSolterias, setLoadingSolterias] = useState(false);
  const [savingSolteria, setSavingSolteria] = useState(false);
  const [searchSolteria, setSearchSolteria] = useState('');
  const [modalSolteriaOpen, setModalSolteriaOpen] = useState(false);
  const [editingSolteria, setEditingSolteria] = useState<CertificadoSolteria | null>(null);
  const [detailSolteria, setDetailSolteria] = useState<CertificadoSolteria | null>(null);
  const solteriaPrintAfterSave = useRef(false);
  const solteriaReqId = useRef(0);
  const solteriaFirst = useRef(true);

  // =========================================================================
  // ESTADO 3: CERTIFICADO DE MATRIMONIO
  // =========================================================================
  const [certMatForm] = Form.useForm();
  const [certsMat, setCertsMat] = useState<CertificadoMatrimonioEmitido[]>([]);
  const [loadingCertsMat, setLoadingCertsMat] = useState(false);
  const [savingCertMat, setSavingCertMat] = useState(false);
  const [searchCertMat, setSearchCertMat] = useState('');
  const [modalCertMatOpen, setModalCertMatOpen] = useState(false);
  const [editingCertMat, setEditingCertMat] = useState<CertificadoMatrimonioEmitido | null>(null);
  const [detailCertMat, setDetailCertMat] = useState<CertificadoMatrimonioEmitido | null>(null);
  const certMatPrintAfterSave = useRef(false);
  const certMatReqId = useRef(0);
  const certMatFirst = useRef(true);

  const parrocoActual = parrocos.find((p) => p.esParrocoActual) ?? parrocos[0] ?? null;

  // Carga inicial de catálogos
  useEffect(() => {
    Promise.all([
      parrocosApi.list({ soloActivos: true }),
      configuracionApi.getParroquia(),
      matrimoniosApi.list(),
    ])
      .then(([p, c, m]) => {
        setParrocos(p);
        setConfigParroquia(c);
        setActasMatrimonio(m);
      })
      .catch(() => undefined);
  }, []);

  // =========================================================================
  // BÚSQUEDAS INSTANTÁNEAS
  // =========================================================================

  const cargarAvisos = async (q = searchAviso) => {
    const id = ++avisoReqId.current;
    setLoadingAvisos(true);
    try {
      const data = await matrimoniosApi.listAvisos(q.trim() || undefined);
      if (id === avisoReqId.current) setAvisos(data);
    } catch (err) {
      if (id === avisoReqId.current) message.error(getApiErrorMessage(err));
    } finally {
      if (id === avisoReqId.current) setLoadingAvisos(false);
    }
  };

  useEffect(() => {
    if (avisoFirst.current) {
      avisoFirst.current = false;
      cargarAvisos(searchAviso);
      return;
    }
    const t = setTimeout(() => cargarAvisos(searchAviso), 220);
    return () => clearTimeout(t);
  }, [searchAviso]);

  const cargarSolterias = async (q = searchSolteria) => {
    const id = ++solteriaReqId.current;
    setLoadingSolterias(true);
    try {
      const data = await documentosApi.listSolterias(q.trim() || undefined);
      if (id === solteriaReqId.current) setSolterias(data);
    } catch (err) {
      if (id === solteriaReqId.current) message.error(getApiErrorMessage(err));
    } finally {
      if (id === solteriaReqId.current) setLoadingSolterias(false);
    }
  };

  useEffect(() => {
    if (solteriaFirst.current) {
      solteriaFirst.current = false;
      cargarSolterias(searchSolteria);
      return;
    }
    const t = setTimeout(() => cargarSolterias(searchSolteria), 220);
    return () => clearTimeout(t);
  }, [searchSolteria]);

  const cargarCertsMat = async (q = searchCertMat) => {
    const id = ++certMatReqId.current;
    setLoadingCertsMat(true);
    try {
      const data = await documentosApi.listCertificadosMatrimonio(q.trim() || undefined);
      if (id === certMatReqId.current) setCertsMat(data);
    } catch (err) {
      if (id === certMatReqId.current) message.error(getApiErrorMessage(err));
    } finally {
      if (id === certMatReqId.current) setLoadingCertsMat(false);
    }
  };

  useEffect(() => {
    if (certMatFirst.current) {
      certMatFirst.current = false;
      cargarCertsMat(searchCertMat);
      return;
    }
    const t = setTimeout(() => cargarCertsMat(searchCertMat), 220);
    return () => clearTimeout(t);
  }, [searchCertMat]);

  // =========================================================================
  // HANDLERS: AVISO DE MATRIMONIO
  // =========================================================================

  const abrirNuevoAviso = () => {
    setEditingAviso(null);
    avisoForm.resetFields();
    avisoForm.setFieldsValue({
      fechaEmision: dayjs(),
      parrocoId: parrocoActual?.id,
      lugarMatrimonio: (configParroquia?.iglesiaPorDefecto || 'SAN PEDRO DE SAYAUSÍ').toUpperCase(),
    });
    setModalAvisoOpen(true);
  };

  const abrirEditarAviso = (r: AvisoMatrimonio) => {
    setEditingAviso(r);
    avisoForm.setFieldsValue({
      matrimonioId: r.matrimonioId,
      parroquiaDestino: r.parroquiaDestino || r.iglesiaBautizo,
      fechaEmision: r.fechaEmision ? dayjs(r.fechaEmision) : dayjs(),
      parrocoId: r.parrocoId ?? parrocoActual?.id,
      contrayente: r.contrayente,
      conyuge: r.conyuge,
      padresTexto: r.padresTexto,
      iglesiaBautizo: r.iglesiaBautizo,
      lugarBautizo: r.lugarBautizo,
      fechaBautizo: r.fechaBautizo ? dayjs(r.fechaBautizo) : null,
      tomo: r.tomo,
      folio: r.folio,
      numero: r.numero,
      lugarMatrimonio: r.lugarMatrimonio,
      fechaMatrimonio: r.fechaMatrimonio ? dayjs(r.fechaMatrimonio) : null,
      talonParrocoDestino: r.talonParrocoDestino,
      talonParroquia: r.talonParroquia,
      talonPagina: r.talonPagina,
      talonNumero: r.talonNumero,
      talonTomo: r.talonTomo,
      talonNombre: r.talonNombre,
      observaciones: r.observaciones,
    });
    setModalAvisoOpen(true);
  };

  const precargarAvisoDesdeActa = (matId: number, lado: 'ESPOSO' | 'ESPOSA' = 'ESPOSO') => {
    const acta = actasMatrimonio.find((a) => a.id === matId);
    if (!acta) return;
    const contrayente = lado === 'ESPOSO' ? acta.esposo : acta.esposa;
    const conyuge = lado === 'ESPOSO' ? acta.esposa : acta.esposo;
    const padres = [
      contrayente.padre ? `${contrayente.padre.apellidos} ${contrayente.padre.nombres}` : null,
      contrayente.madre ? `${contrayente.madre.apellidos} ${contrayente.madre.nombres}` : null,
    ]
      .filter(Boolean)
      .join(' Y ');

    avisoForm.setFieldsValue({
      matrimonioId: acta.id,
      contrayente: `${contrayente.apellidos} ${contrayente.nombres}`.toUpperCase(),
      conyuge: `${conyuge.apellidos} ${conyuge.nombres}`.toUpperCase(),
      padresTexto: padres || undefined,
      fechaBautizo: contrayente.bautizo?.fechaBautizo
        ? dayjs(contrayente.bautizo.fechaBautizo)
        : undefined,
      tomo: contrayente.bautizo?.libro || undefined,
      folio: contrayente.bautizo?.folio || undefined,
      numero: contrayente.bautizo?.numeroActa || undefined,
      lugarMatrimonio: (configParroquia?.iglesiaPorDefecto || 'SAN PEDRO DE SAYAUSÍ').toUpperCase(),
      fechaMatrimonio: acta.fechaMatrimonio ? dayjs(acta.fechaMatrimonio) : undefined,
    });
    message.info('Datos cargados desde el Acta de Matrimonio.');
  };

  const handleGuardarAviso = async (values: Record<string, any>) => {
    setSavingAviso(true);
    try {
      const payload = {
        matrimonioId: values.matrimonioId ?? null,
        parroquiaDestino: values.parroquiaDestino || null,
        fechaEmision: values.fechaEmision ? values.fechaEmision.format('YYYY-MM-DD') : null,
        parrocoId: values.parrocoId ?? null,
        contrayente: values.contrayente,
        conyuge: values.conyuge,
        padresTexto: values.padresTexto || null,
        iglesiaBautizo: values.iglesiaBautizo || values.parroquiaDestino || null,
        lugarBautizo: values.lugarBautizo || null,
        fechaBautizo: values.fechaBautizo ? values.fechaBautizo.format('YYYY-MM-DD') : null,
        tomo: values.tomo || null,
        folio: values.folio || null,
        numero: values.numero || null,
        lugarMatrimonio: values.lugarMatrimonio || null,
        fechaMatrimonio: values.fechaMatrimonio
          ? values.fechaMatrimonio.format('YYYY-MM-DD')
          : null,
        talonParrocoDestino: values.talonParrocoDestino || null,
        talonParroquia: values.talonParroquia || null,
        talonPagina: values.talonPagina || null,
        talonNumero: values.talonNumero || null,
        talonTomo: values.talonTomo || null,
        talonNombre: values.talonNombre || null,
        observaciones: values.observaciones || null,
      };

      const saved = editingAviso
        ? await matrimoniosApi.updateAviso(editingAviso.id, payload)
        : await matrimoniosApi.createAviso(payload);

      message.success(
        editingAviso ? 'Aviso de Matrimonio actualizado.' : 'Aviso de Matrimonio guardado.',
      );
      setModalAvisoOpen(false);
      cargarAvisos();

      if (avisoPrintAfterSave.current) {
        avisoPrintAfterSave.current = false;
        setPrintTarget({ tipo: 'AVISO_MATRIMONIO', record: saved });
      }
    } catch (err) {
      avisoPrintAfterSave.current = false;
      message.error(getApiErrorMessage(err));
    } finally {
      setSavingAviso(false);
    }
  };

  const handleEliminarAviso = async (id: number) => {
    try {
      await matrimoniosApi.removeAviso(id);
      message.success('Aviso eliminado.');
      cargarAvisos();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    }
  };

  // =========================================================================
  // HANDLERS: CERTIFICADO DE SOLTERÍA
  // =========================================================================

  const abrirNuevaSolteria = () => {
    setEditingSolteria(null);
    solteriaForm.resetFields();
    solteriaForm.setFieldsValue({
      tratamientoSolicitante: 'Sr.',
      tratamientoTestigo1: 'Sr.',
      tratamientoTestigo2: 'Sr.',
      parroquiaDomicilio: (
        configParroquia?.iglesiaPorDefecto || 'SAN PEDRO DE SAYAUSÍ'
      ).toUpperCase(),
      estadoCivil: 'SOLTERO',
      tratamientoPareja: 'Srta.',
      impedimentoTexto: 'NO',
      fechaEmision: dayjs(),
      parrocoId: parrocoActual?.id,
    });
    setModalSolteriaOpen(true);
  };

  const abrirEditarSolteria = (r: CertificadoSolteria) => {
    setEditingSolteria(r);
    solteriaForm.setFieldsValue({
      tratamientoSolicitante: r.tratamientoSolicitante,
      solicitante: r.solicitante,
      tratamientoTestigo1: r.tratamientoTestigo1,
      testigo1: r.testigo1,
      tratamientoTestigo2: r.tratamientoTestigo2,
      testigo2: r.testigo2,
      parroquiaDomicilio: r.parroquiaDomicilio,
      aniosDomicilio: r.aniosDomicilio,
      estadoCivil: r.estadoCivil,
      tratamientoPareja: r.tratamientoPareja,
      parejaNombre: r.parejaNombre,
      parejaParroquia: r.parejaParroquia,
      impedimentoTexto: r.impedimentoTexto,
      fechaEmision: r.fechaEmision ? dayjs(r.fechaEmision) : dayjs(),
      parrocoId: r.parrocoId ?? parrocoActual?.id,
      observaciones: r.observaciones,
    });
    setModalSolteriaOpen(true);
  };

  const handleGuardarSolteria = async (values: Record<string, any>) => {
    setSavingSolteria(true);
    try {
      const payload = {
        tratamientoSolicitante: values.tratamientoSolicitante || 'Sr.',
        solicitante: values.solicitante,
        tratamientoTestigo1: values.tratamientoTestigo1 || 'Sr.',
        testigo1: values.testigo1,
        tratamientoTestigo2: values.tratamientoTestigo2 || 'Sr.',
        testigo2: values.testigo2,
        parroquiaDomicilio: values.parroquiaDomicilio || 'SAN PEDRO DE SAYAUSÍ',
        aniosDomicilio: values.aniosDomicilio || null,
        estadoCivil: values.estadoCivil || 'SOLTERO',
        tratamientoPareja: values.tratamientoPareja || 'Srta.',
        parejaNombre: values.parejaNombre,
        parejaParroquia: values.parejaParroquia || null,
        impedimentoTexto: values.impedimentoTexto || 'NO',
        fechaEmision: values.fechaEmision
          ? values.fechaEmision.format('YYYY-MM-DD')
          : dayjs().format('YYYY-MM-DD'),
        parrocoId: values.parrocoId ?? null,
        observaciones: values.observaciones || null,
      };

      const saved = editingSolteria
        ? await documentosApi.updateSolteria(editingSolteria.id, payload)
        : await documentosApi.createSolteria(payload);

      message.success(
        editingSolteria
          ? 'Certificado de Soltería actualizado.'
          : 'Certificado de Soltería guardado.',
      );
      setModalSolteriaOpen(false);
      cargarSolterias();

      if (solteriaPrintAfterSave.current) {
        solteriaPrintAfterSave.current = false;
        setPrintTarget({ tipo: 'CERTIFICADO_SOLTERIA', record: saved });
      }
    } catch (err) {
      solteriaPrintAfterSave.current = false;
      message.error(getApiErrorMessage(err));
    } finally {
      setSavingSolteria(false);
    }
  };

  const handleEliminarSolteria = async (id: number) => {
    try {
      await documentosApi.removeSolteria(id);
      message.success('Certificado de Soltería eliminado.');
      cargarSolterias();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    }
  };

  // =========================================================================
  // HANDLERS: CERTIFICADO DE MATRIMONIO
  // =========================================================================

  const abrirNuevoCertMat = () => {
    setEditingCertMat(null);
    certMatForm.resetFields();
    certMatForm.setFieldsValue({
      parroquiaCelebracion: (
        configParroquia?.iglesiaPorDefecto || 'SAN PEDRO DE SAYAUSÍ'
      ).toUpperCase(),
      lugarEmision: configParroquia?.ciudad || 'Cuenca',
      fechaEmision: dayjs(),
      parrocoId: parrocoActual?.id,
    });
    setModalCertMatOpen(true);
  };

  const abrirEditarCertMat = (r: CertificadoMatrimonioEmitido) => {
    setEditingCertMat(r);
    certMatForm.setFieldsValue({
      matrimonioId: r.matrimonioId,
      tomo: r.tomo,
      folio: r.folio,
      numero: r.numero,
      esposoNombre: r.esposoNombre,
      esposaNombre: r.esposaNombre,
      parroquiaCelebracion: r.parroquiaCelebracion,
      fechaMatrimonio: r.fechaMatrimonio ? dayjs(r.fechaMatrimonio) : null,
      ministroCelebrante: r.ministroCelebrante,
      testigosTexto: r.testigosTexto,
      padrinosTexto: r.padrinosTexto,
      rcLugar: r.rcLugar,
      rcAnio: r.rcAnio,
      rcTomo: r.rcTomo,
      rcFolio: r.rcFolio,
      rcNumero: r.rcNumero,
      lugarEmision: r.lugarEmision || configParroquia?.ciudad || 'Cuenca',
      fechaEmision: r.fechaEmision ? dayjs(r.fechaEmision) : dayjs(),
      parrocoId: r.parrocoId ?? parrocoActual?.id,
      observaciones: r.observaciones,
    });
    setModalCertMatOpen(true);
  };

  const precargarCertMatDesdeActa = (matId: number) => {
    const acta = actasMatrimonio.find((a) => a.id === matId);
    if (!acta) return;
    const testigos = acta.participantes
      .filter((p) => p.rol === 'TESTIGO')
      .map((p) => `${p.persona.apellidos} ${p.persona.nombres}`.toUpperCase())
      .join(' Y ');
    const padrinos = acta.participantes
      .filter((p) => p.rol !== 'TESTIGO')
      .map((p) => `${p.persona.apellidos} ${p.persona.nombres}`.toUpperCase())
      .join(' Y ');
    const ministro = acta.ministro
      ? `${acta.ministro.titulo} ${acta.ministro.nombres} ${acta.ministro.apellidos}`.toUpperCase()
      : acta.ministroExterno || '';

    certMatForm.setFieldsValue({
      matrimonioId: acta.id,
      tomo: acta.libro,
      folio: acta.folio,
      numero: acta.numeroActa,
      esposoNombre: `${acta.esposo.apellidos} ${acta.esposo.nombres}`.toUpperCase(),
      esposaNombre: `${acta.esposa.apellidos} ${acta.esposa.nombres}`.toUpperCase(),
      parroquiaCelebracion: (
        configParroquia?.iglesiaPorDefecto || 'SAN PEDRO DE SAYAUSÍ'
      ).toUpperCase(),
      fechaMatrimonio: acta.fechaMatrimonio ? dayjs(acta.fechaMatrimonio) : null,
      ministroCelebrante: ministro,
      testigosTexto: testigos,
      padrinosTexto: padrinos,
      rcLugar: acta.rcParroquia || '',
      rcAnio: acta.rcAnio || '',
      rcTomo: acta.rcTomo || '',
      rcFolio: acta.rcFolio || '',
      rcNumero: acta.rcActa || '',
    });
    message.info('Datos cargados desde el Acta de Matrimonio.');
  };

  const handleGuardarCertMat = async (values: Record<string, any>) => {
    setSavingCertMat(true);
    try {
      const payload = {
        matrimonioId: values.matrimonioId ?? null,
        tomo: values.tomo,
        folio: values.folio,
        numero: values.numero,
        esposoNombre: values.esposoNombre,
        esposaNombre: values.esposaNombre,
        parroquiaCelebracion: values.parroquiaCelebracion || 'SAN PEDRO DE SAYAUSÍ',
        fechaMatrimonio: values.fechaMatrimonio.format('YYYY-MM-DD'),
        ministroCelebrante: values.ministroCelebrante || null,
        testigosTexto: values.testigosTexto || null,
        padrinosTexto: values.padrinosTexto || null,
        rcLugar: values.rcLugar || null,
        rcAnio: values.rcAnio || null,
        rcTomo: values.rcTomo || null,
        rcFolio: values.rcFolio || null,
        rcNumero: values.rcNumero || null,
        lugarEmision: values.lugarEmision || configParroquia?.ciudad || 'Cuenca',
        fechaEmision: values.fechaEmision
          ? values.fechaEmision.format('YYYY-MM-DD')
          : dayjs().format('YYYY-MM-DD'),
        parrocoId: values.parrocoId ?? null,
        observaciones: values.observaciones || null,
      };

      const saved = editingCertMat
        ? await documentosApi.updateCertificadoMatrimonio(editingCertMat.id, payload)
        : await documentosApi.createCertificadoMatrimonio(payload);

      message.success(
        editingCertMat
          ? 'Certificado de Matrimonio actualizado.'
          : 'Certificado de Matrimonio guardado.',
      );
      setModalCertMatOpen(false);
      cargarCertsMat();

      if (certMatPrintAfterSave.current) {
        certMatPrintAfterSave.current = false;
        setPrintTarget({ tipo: 'CERTIFICADO_MATRIMONIO', record: saved });
      }
    } catch (err) {
      certMatPrintAfterSave.current = false;
      message.error(getApiErrorMessage(err));
    } finally {
      setSavingCertMat(false);
    }
  };

  const handleEliminarCertMat = async (id: number) => {
    try {
      await documentosApi.removeCertificadoMatrimonio(id);
      message.success('Certificado eliminado.');
      cargarCertsMat();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    }
  };

  // =========================================================================
  // COLUMNAS DE TABLAS
  // =========================================================================

  const columnsAvisos: ColumnsType<AvisoMatrimonio> = [
    {
      title: 'Contrayente',
      dataIndex: 'contrayente',
      key: 'contrayente',
      width: 220,
      render: (val: string) => <Text strong>{val}</Text>,
    },
    {
      title: 'Cónyuge',
      dataIndex: 'conyuge',
      key: 'conyuge',
      width: 220,
    },
    {
      title: 'Parroquia Destino (Bautizo)',
      key: 'destino',
      render: (_, r) => (
        <Space direction="vertical" size={0} style={{ fontSize: 12 }}>
          <span>{r.parroquiaDestino || r.iglesiaBautizo || '—'}</span>
          {(r.tomo || r.folio || r.numero) && (
            <Text type="secondary">
              Tomo {r.tomo || '-'} · Folio {r.folio || '-'} · Nº {r.numero || '-'}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Fecha Matrimonio',
      dataIndex: 'fechaMatrimonio',
      key: 'fechaMatrimonio',
      width: 130,
      render: (val: string | null) => (val ? dayjs(val).format('DD/MM/YYYY') : '—'),
    },
    {
      title: 'Acciones',
      key: 'acciones',
      width: 130,
      fixed: 'right',
      render: (_, r) => (
        <Space size="small" onClick={(e) => e.stopPropagation()}>
          <Tooltip title="Vista Previa / Imprimir Aviso">
            <Button
              size="small"
              type="primary"
              ghost
              icon={<PrinterOutlined />}
              onClick={() => setPrintTarget({ tipo: 'AVISO_MATRIMONIO', record: r })}
            />
          </Tooltip>
          <Tooltip title="Editar">
            <Button size="small" icon={<EditOutlined />} onClick={() => abrirEditarAviso(r)} />
          </Tooltip>
          <Popconfirm
            title="¿Eliminar este aviso de matrimonio?"
            onConfirm={() => handleEliminarAviso(r.id)}
            okText="Eliminar"
            cancelText="Cancelar"
          >
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const columnsSolterias: ColumnsType<CertificadoSolteria> = [
    {
      title: 'Solicitante',
      key: 'solicitante',
      width: 240,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>
            {r.tratamientoSolicitante} {r.solicitante}
          </Text>
          <Tag color={r.estadoCivil.includes('VIUD') ? 'purple' : 'blue'} style={{ width: 'fit-content' }}>
            {r.estadoCivil}
          </Tag>
        </Space>
      ),
    },
    {
      title: 'Futura Pareja / Parroquia',
      key: 'pareja',
      width: 240,
      render: (_, r) => (
        <Space direction="vertical" size={0} style={{ fontSize: 12 }}>
          <Text>
            {r.tratamientoPareja} {r.parejaNombre}
          </Text>
          <Text type="secondary">{r.parejaParroquia || 'Sin parroquia'}</Text>
        </Space>
      ),
    },
    {
      title: 'Testigos',
      key: 'testigos',
      render: (_, r) => (
        <Space direction="vertical" size={0} style={{ fontSize: 12 }}>
          <span>1. {r.testigo1}</span>
          <span>2. {r.testigo2}</span>
        </Space>
      ),
    },
    {
      title: 'Emisión',
      dataIndex: 'fechaEmision',
      key: 'fechaEmision',
      width: 115,
      render: (val: string) => dayjs(val).format('DD/MM/YYYY'),
    },
    {
      title: 'Acciones',
      key: 'acciones',
      width: 130,
      fixed: 'right',
      render: (_, r) => (
        <Space size="small" onClick={(e) => e.stopPropagation()}>
          <Tooltip title="Vista Previa / Imprimir Soltería">
            <Button
              size="small"
              type="primary"
              ghost
              icon={<PrinterOutlined />}
              onClick={() => setPrintTarget({ tipo: 'CERTIFICADO_SOLTERIA', record: r })}
            />
          </Tooltip>
          <Tooltip title="Editar">
            <Button size="small" icon={<EditOutlined />} onClick={() => abrirEditarSolteria(r)} />
          </Tooltip>
          <Popconfirm
            title="¿Eliminar este certificado de soltería?"
            onConfirm={() => handleEliminarSolteria(r.id)}
            okText="Eliminar"
            cancelText="Cancelar"
          >
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const columnsCertsMat: ColumnsType<CertificadoMatrimonioEmitido> = [
    {
      title: 'Tomo / Folio / Nº',
      key: 'ref',
      width: 150,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>Tomo {r.tomo}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Folio {r.folio} · Nº {r.numero}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Contrayentes',
      key: 'contrayentes',
      width: 280,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>{r.esposoNombre}</Text>
          <Text type="secondary">y {r.esposaNombre}</Text>
        </Space>
      ),
    },
    {
      title: 'Parroquia / Ministro',
      key: 'parroquia',
      render: (_, r) => (
        <Space direction="vertical" size={0} style={{ fontSize: 12 }}>
          <span>{r.parroquiaCelebracion}</span>
          <Text type="secondary">{r.ministroCelebrante || '—'}</Text>
        </Space>
      ),
    },
    {
      title: 'Fecha Matrimonio',
      dataIndex: 'fechaMatrimonio',
      key: 'fechaMatrimonio',
      width: 130,
      render: (val: string) => dayjs(val).format('DD/MM/YYYY'),
    },
    {
      title: 'Acciones',
      key: 'acciones',
      width: 130,
      fixed: 'right',
      render: (_, r) => (
        <Space size="small" onClick={(e) => e.stopPropagation()}>
          <Tooltip title="Vista Previa / Imprimir Certificado">
            <Button
              size="small"
              type="primary"
              ghost
              icon={<PrinterOutlined />}
              onClick={() => setPrintTarget({ tipo: 'CERTIFICADO_MATRIMONIO', record: r })}
            />
          </Tooltip>
          <Tooltip title="Editar">
            <Button size="small" icon={<EditOutlined />} onClick={() => abrirEditarCertMat(r)} />
          </Tooltip>
          <Popconfirm
            title="¿Eliminar este certificado de matrimonio?"
            onConfirm={() => handleEliminarCertMat(r.id)}
            okText="Eliminar"
            cancelText="Cancelar"
          >
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const parrocoOptions = buildParrocoOptions(parrocos);
  const actaOptions = actasMatrimonio.map((a) => ({
    value: a.id,
    label: `Libro ${a.libro} F.${a.folio} Nº${a.numeroActa} — ${a.esposo.apellidos} ${a.esposo.nombres} & ${a.esposa.apellidos} ${a.esposa.nombres}`,
  }));

  return (
    <div>
      <div className="page-header-bar">
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Documentos y Certificados Parroquiales
          </Title>
          <Text type="secondary">
            Emisión, historial e impresión en formato A4 de Avisos de Matrimonio, Certificados de
            Soltería y Certificados de Matrimonio
          </Text>
        </div>

        {activeTab === 'avisos' && (
          <Button type="primary" icon={<PlusOutlined />} size="large" onClick={abrirNuevoAviso}>
            Nuevo Aviso de Matrimonio
          </Button>
        )}
        {activeTab === 'solterias' && (
          <Button type="primary" icon={<PlusOutlined />} size="large" onClick={abrirNuevaSolteria}>
            Nuevo Certificado de Soltería
          </Button>
        )}
        {activeTab === 'cert_matrimonio' && (
          <Button type="primary" icon={<PlusOutlined />} size="large" onClick={abrirNuevoCertMat}>
            Nuevo Certificado de Matrimonio
          </Button>
        )}
      </div>

      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'avisos',
              label: (
                <span>
                  <BellOutlined /> Aviso de Matrimonio ({avisos.length})
                </span>
              ),
              children: (
                <>
                  <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
                    <Col xs={24} md={18}>
                      <Input
                        allowClear
                        prefix={<SearchOutlined />}
                        placeholder="Buscar por contrayente, cónyuge, parroquia destino, tomo o número..."
                        value={searchAviso}
                        onChange={(e) => setSearchAviso(e.target.value)}
                      />
                    </Col>
                    <Col xs={24} md={6} style={{ textAlign: 'right' }}>
                      <Button
                        icon={<ReloadOutlined />}
                        onClick={() => {
                          setSearchAviso('');
                          cargarAvisos('');
                        }}
                      >
                        Limpiar
                      </Button>
                    </Col>
                  </Row>

                  <Table<AvisoMatrimonio>
                    rowKey="id"
                    loading={loadingAvisos}
                    columns={columnsAvisos}
                    dataSource={avisos}
                    scroll={{ x: 960 }}
                    rowClassName={() => 'clickable-table-row'}
                    onRow={(r) => ({ onClick: () => setDetailAviso(r) })}
                    pagination={{ pageSize: 10, showTotal: (t) => `${t} avisos registrados` }}
                  />
                </>
              ),
            },
            {
              key: 'solterias',
              label: (
                <span>
                  <UserSwitchOutlined /> Certificado de Soltería ({solterias.length})
                </span>
              ),
              children: (
                <>
                  <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
                    <Col xs={24} md={18}>
                      <Input
                        allowClear
                        prefix={<SearchOutlined />}
                        placeholder="Buscar por solicitante, pareja, testigos o parroquia..."
                        value={searchSolteria}
                        onChange={(e) => setSearchSolteria(e.target.value)}
                      />
                    </Col>
                    <Col xs={24} md={6} style={{ textAlign: 'right' }}>
                      <Button
                        icon={<ReloadOutlined />}
                        onClick={() => {
                          setSearchSolteria('');
                          cargarSolterias('');
                        }}
                      >
                        Limpiar
                      </Button>
                    </Col>
                  </Row>

                  <Table<CertificadoSolteria>
                    rowKey="id"
                    loading={loadingSolterias}
                    columns={columnsSolterias}
                    dataSource={solterias}
                    scroll={{ x: 960 }}
                    rowClassName={() => 'clickable-table-row'}
                    onRow={(r) => ({ onClick: () => setDetailSolteria(r) })}
                    pagination={{ pageSize: 10, showTotal: (t) => `${t} certificados de soltería` }}
                  />
                </>
              ),
            },
            {
              key: 'cert_matrimonio',
              label: (
                <span>
                  <FileDoneOutlined /> Certificado de Matrimonio ({certsMat.length})
                </span>
              ),
              children: (
                <>
                  <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
                    <Col xs={24} md={18}>
                      <Input
                        allowClear
                        prefix={<SearchOutlined />}
                        placeholder="Buscar por esposo, esposa, tomo, folio, número o ministro..."
                        value={searchCertMat}
                        onChange={(e) => setSearchCertMat(e.target.value)}
                      />
                    </Col>
                    <Col xs={24} md={6} style={{ textAlign: 'right' }}>
                      <Button
                        icon={<ReloadOutlined />}
                        onClick={() => {
                          setSearchCertMat('');
                          cargarCertsMat('');
                        }}
                      >
                        Limpiar
                      </Button>
                    </Col>
                  </Row>

                  <Table<CertificadoMatrimonioEmitido>
                    rowKey="id"
                    loading={loadingCertsMat}
                    columns={columnsCertsMat}
                    dataSource={certsMat}
                    scroll={{ x: 960 }}
                    rowClassName={() => 'clickable-table-row'}
                    onRow={(r) => ({ onClick: () => setDetailCertMat(r) })}
                    pagination={{
                      pageSize: 10,
                      showTotal: (t) => `${t} certificados de matrimonio`,
                    }}
                  />
                </>
              ),
            },
          ]}
        />
      </Card>

      {/* ===================================================================== */}
      {/* MODAL 1: FORMULARIO AVISO DE MATRIMONIO                               */}
      {/* ===================================================================== */}
      <Modal
        title={editingAviso ? 'Editar Aviso de Matrimonio' : 'Nuevo Aviso de Matrimonio'}
        open={modalAvisoOpen}
        onCancel={() => setModalAvisoOpen(false)}
        width={780}
        destroyOnClose
        footer={[
          <Button key="cancel" onClick={() => setModalAvisoOpen(false)}>
            Cancelar
          </Button>,
          <Button
            key="save"
            loading={savingAviso}
            onClick={() => {
              avisoPrintAfterSave.current = false;
              avisoForm.submit();
            }}
          >
            {editingAviso ? 'Actualizar' : 'Guardar'}
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            loading={savingAviso}
            onClick={() => {
              avisoPrintAfterSave.current = true;
              avisoForm.submit();
            }}
          >
            Guardar e Imprimir
          </Button>,
        ]}
      >
        <Form form={avisoForm} layout="vertical" onFinish={handleGuardarAviso}>
          {actasMatrimonio.length > 0 && (
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '10px 12px',
                marginBottom: 14,
              }}
            >
              <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 6 }}>
                Opcional — Precargar datos desde un Acta de Matrimonio registrada:
              </Text>
              <Row gutter={8}>
                <Col xs={24} sm={16}>
                  <Select
                    allowClear
                    showSearch
                    optionFilterProp="label"
                    placeholder="Buscar acta de matrimonio..."
                    options={actaOptions}
                    onChange={(val) => val && precargarAvisoDesdeActa(val, 'ESPOSO')}
                    style={{ width: '100%' }}
                  />
                </Col>
                <Col xs={24} sm={8}>
                  <Form.Item name="matrimonioId" hidden>
                    <Input />
                  </Form.Item>
                  <Space size={4}>
                    <Button
                      size="small"
                      onClick={() => {
                        const mid = avisoForm.getFieldValue('matrimonioId');
                        if (mid) precargarAvisoDesdeActa(mid, 'ESPOSO');
                      }}
                    >
                      Usar Esposo
                    </Button>
                    <Button
                      size="small"
                      onClick={() => {
                        const mid = avisoForm.getFieldValue('matrimonioId');
                        if (mid) precargarAvisoDesdeActa(mid, 'ESPOSA');
                      }}
                    >
                      Usar Esposa
                    </Button>
                  </Space>
                </Col>
              </Row>
            </div>
          )}

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="parroquiaDestino"
                label="Rvdo. Párroco de (Parroquia destinataria / de Bautizo)"
              >
                <Input placeholder="Ej. CORAZÓN DE JESÚS / SAN SEBASTIÁN" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item name="fechaEmision" label="Fecha de Emisión">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item name="parrocoId" label="Párroco que Firma">
                <Select allowClear showSearch optionFilterProp="label" options={parrocoOptions} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="contrayente"
                label="Contrayente (bautizado/a)"
                rules={[{ required: true, message: 'Ingrese el nombre del contrayente.' }]}
              >
                <Input placeholder="Apellidos y nombres" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="padresTexto" label="Hijo(a) de (Padres)">
                <Input placeholder="Ej. JUAN PÉREZ Y MARÍA GÓMEZ" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={8}>
              <Form.Item name="fechaBautizo" label="Bautizado(a) el">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col xs={8} sm={5}>
              <Form.Item name="tomo" label="Tomo">
                <Input placeholder="Ej. 12" />
              </Form.Item>
            </Col>
            <Col xs={8} sm={5}>
              <Form.Item name="folio" label="Folio">
                <Input placeholder="Ej. 217" />
              </Form.Item>
            </Col>
            <Col xs={8} sm={6}>
              <Form.Item name="numero" label="Número">
                <Input placeholder="Ej. 652" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={10}>
              <Form.Item name="lugarMatrimonio" label="Contrajo matrimonio eclesiástico en">
                <Input placeholder="Ej. SAN PEDRO DE SAYAUSÍ" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="conyuge"
                label="Con (Cónyuge)"
                rules={[{ required: true, message: 'Ingrese el nombre del cónyuge.' }]}
              >
                <Input placeholder="Apellidos y nombres" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={6}>
              <Form.Item name="fechaMatrimonio" label="Fecha del Matrimonio">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>

          <Collapse
            size="small"
            style={{ marginBottom: 12 }}
            items={[
              {
                key: 'talon',
                label: 'Talón inferior desprendible (opcional — dejar vacío para llenar a mano)',
                children: (
                  <>
                    <Row gutter={12}>
                      <Col xs={24} sm={12}>
                        <Form.Item name="talonParrocoDestino" label="Rvdo. Padre Párroco">
                          <Input placeholder="Opcional" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12}>
                        <Form.Item name="talonParroquia" label="Parroquia que anota">
                          <Input placeholder="Opcional" />
                        </Form.Item>
                      </Col>
                    </Row>
                    <Row gutter={12}>
                      <Col xs={8} sm={6}>
                        <Form.Item name="talonPagina" label="Página">
                          <Input />
                        </Form.Item>
                      </Col>
                      <Col xs={8} sm={6}>
                        <Form.Item name="talonNumero" label="Número">
                          <Input />
                        </Form.Item>
                      </Col>
                      <Col xs={8} sm={6}>
                        <Form.Item name="talonTomo" label="Tomo">
                          <Input />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={6}>
                        <Form.Item name="talonNombre" label="Nombre">
                          <Input />
                        </Form.Item>
                      </Col>
                    </Row>
                  </>
                ),
              },
            ]}
          />

          <Form.Item name="observaciones" label="Observaciones internas">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      {/* ===================================================================== */}
      {/* MODAL 2: FORMULARIO CERTIFICADO DE SOLTERÍA                           */}
      {/* ===================================================================== */}
      <Modal
        title={
          editingSolteria ? 'Editar Certificado de Soltería' : 'Nuevo Certificado de Soltería'
        }
        open={modalSolteriaOpen}
        onCancel={() => setModalSolteriaOpen(false)}
        width={780}
        destroyOnClose
        footer={[
          <Button key="cancel" onClick={() => setModalSolteriaOpen(false)}>
            Cancelar
          </Button>,
          <Button
            key="save"
            loading={savingSolteria}
            onClick={() => {
              solteriaPrintAfterSave.current = false;
              solteriaForm.submit();
            }}
          >
            {editingSolteria ? 'Actualizar' : 'Guardar'}
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            loading={savingSolteria}
            onClick={() => {
              solteriaPrintAfterSave.current = true;
              solteriaForm.submit();
            }}
          >
            Guardar e Imprimir
          </Button>,
        ]}
      >
        <Form form={solteriaForm} layout="vertical" onFinish={handleGuardarSolteria}>
          <Row gutter={12}>
            <Col xs={8} sm={5}>
              <Form.Item name="tratamientoSolicitante" label="Tratamiento">
                <Select
                  options={[
                    { value: 'Sr.', label: 'Sr.' },
                    { value: 'Srta.', label: 'Srta.' },
                    { value: 'Sra.', label: 'Sra.' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={16} sm={19}>
              <Form.Item
                name="solicitante"
                label="Nombre del Solicitante"
                rules={[{ required: true, message: 'Ingrese el nombre del solicitante.' }]}
              >
                <Input placeholder="Apellidos y nombres completos" />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left" plain style={{ margin: '6px 0 12px' }}>
            Testigos de la declaración
          </Divider>

          <Row gutter={12}>
            <Col xs={8} sm={4}>
              <Form.Item name="tratamientoTestigo1" label="Trat.">
                <Select
                  options={[
                    { value: 'Sr.', label: 'Sr.' },
                    { value: 'Sra.', label: 'Sra.' },
                    { value: 'Srta.', label: 'Srta.' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={16} sm={8}>
              <Form.Item
                name="testigo1"
                label="Primer Testigo"
                rules={[{ required: true, message: 'Ingrese el primer testigo.' }]}
              >
                <Input placeholder="Nombre completo" />
              </Form.Item>
            </Col>
            <Col xs={8} sm={4}>
              <Form.Item name="tratamientoTestigo2" label="Trat.">
                <Select
                  options={[
                    { value: 'Sr.', label: 'Sr.' },
                    { value: 'Sra.', label: 'Sra.' },
                    { value: 'Srta.', label: 'Srta.' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={16} sm={8}>
              <Form.Item
                name="testigo2"
                label="Segundo Testigo"
                rules={[{ required: true, message: 'Ingrese el segundo testigo.' }]}
              >
                <Input placeholder="Nombre completo" />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left" plain style={{ margin: '6px 0 12px' }}>
            Declaración (Numerales 1 al 4)
          </Divider>

          <Row gutter={12}>
            <Col xs={24} sm={10}>
              <Form.Item name="parroquiaDomicilio" label="1. Domicilio en esta Parroquia de">
                <Input placeholder="SAN PEDRO DE SAYAUSÍ" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item name="aniosDomicilio" label="Desde hace (años)">
                <Input placeholder="Ej. 20" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={8}>
              <Form.Item name="estadoCivil" label="2. Estado (Soltero/a o Viudo/a)">
                <Select
                  options={[
                    { value: 'SOLTERO', label: 'SOLTERO' },
                    { value: 'SOLTERA', label: 'SOLTERA' },
                    { value: 'VIUDO', label: 'VIUDO' },
                    { value: 'VIUDA', label: 'VIUDA' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={8} sm={4}>
              <Form.Item name="tratamientoPareja" label="3. Trat.">
                <Select
                  options={[
                    { value: 'Srta.', label: 'Srta.' },
                    { value: 'Sr.', label: 'Sr.' },
                    { value: 'Sra.', label: 'Sra.' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={16} sm={11}>
              <Form.Item
                name="parejaNombre"
                label="Pretende contraer matrimonio con"
                rules={[{ required: true, message: 'Ingrese el nombre de la futura pareja.' }]}
              >
                <Input placeholder="Nombre completo de la pareja" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={9}>
              <Form.Item name="parejaParroquia" label="De la Parroquia de">
                <Input placeholder="Ej. SAN PEDRO DE SAYAUSÍ" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={12} sm={6}>
              <Form.Item name="impedimentoTexto" label="4. Parentesco/Impedimento">
                <Input placeholder="NO" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={8}>
              <Form.Item name="fechaEmision" label="Fecha de Emisión">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={10}>
              <Form.Item name="parrocoId" label="Párroco que Firma">
                <Select allowClear showSearch optionFilterProp="label" options={parrocoOptions} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="observaciones" label="Observaciones internas">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      {/* ===================================================================== */}
      {/* MODAL 3: FORMULARIO CERTIFICADO DE MATRIMONIO                         */}
      {/* ===================================================================== */}
      <Modal
        title={
          editingCertMat ? 'Editar Certificado de Matrimonio' : 'Nuevo Certificado de Matrimonio'
        }
        open={modalCertMatOpen}
        onCancel={() => setModalCertMatOpen(false)}
        width={780}
        destroyOnClose
        footer={[
          <Button key="cancel" onClick={() => setModalCertMatOpen(false)}>
            Cancelar
          </Button>,
          <Button
            key="save"
            loading={savingCertMat}
            onClick={() => {
              certMatPrintAfterSave.current = false;
              certMatForm.submit();
            }}
          >
            {editingCertMat ? 'Actualizar' : 'Guardar'}
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            loading={savingCertMat}
            onClick={() => {
              certMatPrintAfterSave.current = true;
              certMatForm.submit();
            }}
          >
            Guardar e Imprimir
          </Button>,
        ]}
      >
        <Form form={certMatForm} layout="vertical" onFinish={handleGuardarCertMat}>
          {actasMatrimonio.length > 0 && (
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '10px 12px',
                marginBottom: 14,
              }}
            >
              <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 6 }}>
                Opcional — Precargar desde un Acta de Matrimonio registrada:
              </Text>
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="Seleccione un acta para copiar todos sus datos..."
                options={actaOptions}
                onChange={(val) => val && precargarCertMatDesdeActa(val)}
                style={{ width: '100%' }}
              />
              <Form.Item name="matrimonioId" hidden>
                <Input />
              </Form.Item>
            </div>
          )}

          <Row gutter={12}>
            <Col xs={8} sm={5}>
              <Form.Item name="tomo" label="Tomo" rules={[{ required: true, message: 'Requerido' }]}>
                <Input placeholder="Ej. 8" />
              </Form.Item>
            </Col>
            <Col xs={8} sm={5}>
              <Form.Item
                name="folio"
                label="Folio"
                rules={[{ required: true, message: 'Requerido' }]}
              >
                <Input placeholder="Ej. 250" />
              </Form.Item>
            </Col>
            <Col xs={8} sm={5}>
              <Form.Item
                name="numero"
                label="Número"
                rules={[{ required: true, message: 'Requerido' }]}
              >
                <Input placeholder="Ej. 14" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={9}>
              <Form.Item
                name="fechaMatrimonio"
                label="Fecha del Matrimonio"
                rules={[{ required: true, message: 'Seleccione la fecha' }]}
              >
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="esposoNombre"
                label="Contrayente (Esposo)"
                rules={[{ required: true, message: 'Ingrese el nombre del esposo.' }]}
              >
                <Input placeholder="Nombres y apellidos completos" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="esposaNombre"
                label="Contrayente (Esposa)"
                rules={[{ required: true, message: 'Ingrese el nombre de la esposa.' }]}
              >
                <Input placeholder="Nombres y apellidos completos" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="parroquiaCelebracion" label="En la Parroquia">
                <Input placeholder="SAN PEDRO DE SAYAUSÍ" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="ministroCelebrante" label="Ministro Celebrante">
                <Input placeholder="Ej. P. MARCELO CEVALLOS" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="testigosTexto" label="Testigos">
                <Input placeholder="Ej. MARÍA CEDILLO Y MARCIA CHACHO" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="padrinosTexto" label="Padrinos">
                <Input placeholder="Ej. LUIS ALVEAR Y LEONOR HUEVECELA" />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left" plain style={{ margin: '6px 0 12px' }}>
            Registro Civil (Opcional)
          </Divider>

          <Row gutter={12}>
            <Col xs={24} sm={8}>
              <Form.Item name="rcLugar" label="Reg. Civil de">
                <Input placeholder="Ej. CUENCA" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={4}>
              <Form.Item name="rcAnio" label="Año">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={12} sm={4}>
              <Form.Item name="rcTomo" label="Tomo">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={12} sm={4}>
              <Form.Item name="rcFolio" label="Folio">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={12} sm={4}>
              <Form.Item name="rcNumero" label="Número">
                <Input />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={12} sm={7}>
              <Form.Item name="lugarEmision" label="Ciudad de Emisión">
                <Input placeholder="Cuenca" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={7}>
              <Form.Item name="fechaEmision" label="Fecha de Emisión">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={10}>
              <Form.Item name="parrocoId" label="Párroco que Firma">
                <Select allowClear showSearch optionFilterProp="label" options={parrocoOptions} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* ===================================================================== */}
      {/* FICHAS DE DETALLE                                                     */}
      {/* ===================================================================== */}
      <FichaDetalleModal
        open={Boolean(detailAviso)}
        onClose={() => setDetailAviso(null)}
        onEdit={
          detailAviso
            ? () => {
                const rec = detailAviso;
                setDetailAviso(null);
                abrirEditarAviso(rec);
              }
            : undefined
        }
        onPrint={
          detailAviso
            ? () => {
                const rec = detailAviso;
                setDetailAviso(null);
                setPrintTarget({ tipo: 'AVISO_MATRIMONIO', record: rec });
              }
            : undefined
        }
        printLabel="Imprimir Aviso"
        onDelete={
          detailAviso
            ? async () => {
                const id = detailAviso.id;
                setDetailAviso(null);
                await handleEliminarAviso(id);
              }
            : undefined
        }
        badgeText="AVISO DE MATRIMONIO"
        badgeColor="orange"
        title={detailAviso ? detailAviso.contrayente : ''}
        subtitle={detailAviso ? `Cónyuge: ${detailAviso.conyuge}` : undefined}
        sections={
          detailAviso
            ? [
                {
                  title: 'Datos del Aviso',
                  icon: <BellOutlined />,
                  fields: [
                    {
                      label: 'Rvdo. Párroco de',
                      value: detailAviso.parroquiaDestino || detailAviso.iglesiaBautizo,
                      span: 24,
                    },
                    { label: 'Contrayente', value: detailAviso.contrayente },
                    { label: 'Cónyuge', value: detailAviso.conyuge },
                    { label: 'Hijo(a) de', value: detailAviso.padresTexto, span: 24 },
                    {
                      label: 'Fecha de Bautizo',
                      value: detailAviso.fechaBautizo
                        ? dayjs(detailAviso.fechaBautizo).format('DD/MM/YYYY')
                        : null,
                    },
                    {
                      label: 'Referencia Bautizo',
                      value: `Tomo ${detailAviso.tomo || '-'} · Folio ${detailAviso.folio || '-'} · Nº ${detailAviso.numero || '-'}`,
                    },
                    { label: 'Lugar de Matrimonio', value: detailAviso.lugarMatrimonio },
                    {
                      label: 'Fecha de Matrimonio',
                      value: detailAviso.fechaMatrimonio
                        ? dayjs(detailAviso.fechaMatrimonio).format('DD/MM/YYYY')
                        : null,
                    },
                  ],
                },
              ]
            : []
        }
      />

      <FichaDetalleModal
        open={Boolean(detailSolteria)}
        onClose={() => setDetailSolteria(null)}
        onEdit={
          detailSolteria
            ? () => {
                const rec = detailSolteria;
                setDetailSolteria(null);
                abrirEditarSolteria(rec);
              }
            : undefined
        }
        onPrint={
          detailSolteria
            ? () => {
                const rec = detailSolteria;
                setDetailSolteria(null);
                setPrintTarget({ tipo: 'CERTIFICADO_SOLTERIA', record: rec });
              }
            : undefined
        }
        printLabel="Imprimir Soltería"
        onDelete={
          detailSolteria
            ? async () => {
                const id = detailSolteria.id;
                setDetailSolteria(null);
                await handleEliminarSolteria(id);
              }
            : undefined
        }
        badgeText="CERTIFICADO DE SOLTERÍA"
        badgeColor="blue"
        title={
          detailSolteria
            ? `${detailSolteria.tratamientoSolicitante} ${detailSolteria.solicitante}`
            : ''
        }
        subtitle={
          detailSolteria
            ? `Estado: ${detailSolteria.estadoCivil} · Emisión: ${dayjs(detailSolteria.fechaEmision).format('DD/MM/YYYY')}`
            : undefined
        }
        sections={
          detailSolteria
            ? [
                {
                  title: 'Información Testifical',
                  icon: <FileTextOutlined />,
                  fields: [
                    {
                      label: 'Primer Testigo',
                      value: `${detailSolteria.tratamientoTestigo1} ${detailSolteria.testigo1}`,
                    },
                    {
                      label: 'Segundo Testigo',
                      value: `${detailSolteria.tratamientoTestigo2} ${detailSolteria.testigo2}`,
                    },
                    { label: 'Parroquia de Domicilio', value: detailSolteria.parroquiaDomicilio },
                    { label: 'Años de Domicilio', value: detailSolteria.aniosDomicilio },
                    {
                      label: 'Futura Pareja',
                      value: `${detailSolteria.tratamientoPareja} ${detailSolteria.parejaNombre}`,
                    },
                    { label: 'Parroquia de la Pareja', value: detailSolteria.parejaParroquia },
                    { label: 'Impedimento / Parentesco', value: detailSolteria.impedimentoTexto },
                  ],
                },
              ]
            : []
        }
      />

      <FichaDetalleModal
        open={Boolean(detailCertMat)}
        onClose={() => setDetailCertMat(null)}
        onEdit={
          detailCertMat
            ? () => {
                const rec = detailCertMat;
                setDetailCertMat(null);
                abrirEditarCertMat(rec);
              }
            : undefined
        }
        onPrint={
          detailCertMat
            ? () => {
                const rec = detailCertMat;
                setDetailCertMat(null);
                setPrintTarget({ tipo: 'CERTIFICADO_MATRIMONIO', record: rec });
              }
            : undefined
        }
        printLabel="Imprimir Certificado"
        onDelete={
          detailCertMat
            ? async () => {
                const id = detailCertMat.id;
                setDetailCertMat(null);
                await handleEliminarCertMat(id);
              }
            : undefined
        }
        badgeText="CERTIFICADO DE MATRIMONIO"
        badgeColor="magenta"
        title={
          detailCertMat
            ? `${detailCertMat.esposoNombre} & ${detailCertMat.esposaNombre}`
            : ''
        }
        subtitle={
          detailCertMat
            ? `Tomo ${detailCertMat.tomo} · Folio ${detailCertMat.folio} · Nº ${detailCertMat.numero}`
            : undefined
        }
        sections={
          detailCertMat
            ? [
                {
                  title: 'Datos del Matrimonio',
                  icon: <HeartOutlined />,
                  fields: [
                    { label: 'Parroquia', value: detailCertMat.parroquiaCelebracion },
                    {
                      label: 'Fecha de Matrimonio',
                      value: dayjs(detailCertMat.fechaMatrimonio).format('DD/MM/YYYY'),
                    },
                    { label: 'Ministro Celebrante', value: detailCertMat.ministroCelebrante, span: 24 },
                    { label: 'Testigos', value: detailCertMat.testigosTexto, span: 24 },
                    { label: 'Padrinos', value: detailCertMat.padrinosTexto, span: 24 },
                    {
                      label: 'Registro Civil',
                      value:
                        detailCertMat.rcLugar || detailCertMat.rcAnio
                          ? `${detailCertMat.rcLugar || ''} · Año ${detailCertMat.rcAnio || '-'} · Tomo ${detailCertMat.rcTomo || '-'} · Folio ${detailCertMat.rcFolio || '-'} · Nº ${detailCertMat.rcNumero || '-'}`
                          : null,
                      span: 24,
                    },
                  ],
                },
              ]
            : []
        }
      />

      <CertificadoPreviewModal
        target={printTarget}
        onClose={() => setPrintTarget(null)}
        parrocos={parrocos}
        configParroquia={configParroquia}
      />
    </div>
  );
}
